import { useCallback, useEffect, useRef, useState } from "react"
import type {
  PresenterChannelMessage,
  PresenterSlideState,
} from "../../types/presenter"
import { PRESENTER_CHANNEL_NAME } from "../../types/presenter"

// The console asks for the deck's state every second, because a closed tab says
// nothing. A move to the next slide or a reload can miss a request or two.
const requestMs = 1000
const maxUnanswered = 3

type NavigationMessage = Extract<
  PresenterChannelMessage,
  | { type: "navigate-previous" }
  | { type: "navigate-next" }
  | { type: "navigate-to-slide" }
>

/**
 * The deck this window follows, and the way to move it. `onConnect` runs each
 * time a deck reports its state, and has to keep its identity.
 */
export function useDeckConnection(onConnect: () => void) {
  const [state, setState] = useState<PresenterSlideState | null>(null)
  const [isConnected, setIsConnected] = useState(false)
  const channelRef = useRef<BroadcastChannel | null>(null)
  // The deck tab this window follows: the last one that moved.
  const followedRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      return
    }

    const channel = new BroadcastChannel(PRESENTER_CHANNEL_NAME)
    channelRef.current = channel
    let unanswered = 0

    function requestState() {
      if (unanswered >= maxUnanswered) {
        setIsConnected(false)
      }

      unanswered += 1
      channel.postMessage({
        type: "request-state",
      } satisfies PresenterChannelMessage)
    }

    function handleMessage(event: MessageEvent<PresenterChannelMessage>) {
      if (event.data?.type !== "slide-state") {
        return
      }

      // Every open tab answers. Another one takes over when it moves, or when
      // the one followed has stopped answering.
      if (
        event.data.isAnswer &&
        followedRef.current !== undefined &&
        event.data.from !== followedRef.current &&
        unanswered <= maxUnanswered
      ) {
        return
      }

      followedRef.current = event.data.from
      unanswered = 0
      setIsConnected(true)
      setState(event.data.payload)
      onConnect()
    }

    channel.addEventListener("message", handleMessage)
    requestState()
    const interval = window.setInterval(requestState, requestMs)

    return () => {
      clearInterval(interval)
      channel.removeEventListener("message", handleMessage)
      channel.close()
      channelRef.current = null
    }
  }, [onConnect])

  const send = useCallback((message: NavigationMessage) => {
    channelRef.current?.postMessage({ ...message, to: followedRef.current })
  }, [])

  const goPrevious = useCallback(() => {
    send({ type: "navigate-previous" })
  }, [send])

  const goNext = useCallback(() => {
    send({ type: "navigate-next" })
  }, [send])

  const goToSlide = useCallback(
    (href: string) => {
      send({ href, type: "navigate-to-slide" })
    },
    [send]
  )

  return { goNext, goPrevious, goToSlide, isConnected, state }
}
