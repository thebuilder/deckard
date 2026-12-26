import type { PresenterChannelMessage } from "../types/presenter"

/** Names this tab on the presenter channel, for as long as the page is loaded. */
export const deckId = Math.random().toString(36).slice(2)

/** False when the presenter window is driving another tab. */
export function isForThisDeck(message: PresenterChannelMessage | undefined) {
  return (
    message !== undefined &&
    (!("to" in message) || message.to === undefined || message.to === deckId)
  )
}
