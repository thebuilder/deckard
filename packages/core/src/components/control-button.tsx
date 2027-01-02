"use client"

import type { ComponentProps, ComponentType, MouseEvent } from "react"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"
import { cn } from "../lib/utils"
import { Button } from "../ui/button"
import type { ControlTooltipProps } from "./control-tooltip"

type Tooltip = ComponentType<ControlTooltipProps>

// Kept at module scope because the controls remount on every slide navigation.
let loadedTooltip: Tooltip | null = null

// The button pressed last, until the pointer or the focus leaves it. A press that
// moves the deck mounts the button again under the same pointer, and its tooltip
// would open over every slide.
let pressedLabel: string | null = null

// A tap never opens a tooltip, so a phone does not fetch them.
const hoverQuery = "(any-hover: hover)"

interface ControlButtonProps
  extends Omit<
    ComponentProps<"button">,
    "onBlur" | "onPointerLeave" | "ref" | "type"
  > {
  /** What the button does. Its accessible name, and the tooltip's text. */
  label: string
  /** The keys that do the same, such as `mod+k`, for the tooltip to show. */
  shortcut?: string
  variant?: ComponentProps<typeof Button>["variant"]
}

/** An icon button of the deck controls. Its tooltip loads after the slide. */
export function ControlButton({
  className,
  label,
  onClick,
  shortcut,
  variant = "outline",
  ...props
}: ControlButtonProps) {
  const anchor = useRef<HTMLButtonElement>(null)
  const hadFocus = useRef(false)
  const [ControlTooltip, setControlTooltip] = useState(() => loadedTooltip)
  const [isQuiet, setIsQuiet] = useState(() => pressedLabel === label)

  useEffect(() => {
    if (ControlTooltip || !window.matchMedia(hoverQuery).matches) {
      return
    }

    let isMounted = true

    import("./control-tooltip").then(
      (module) => {
        loadedTooltip = module.default

        if (isMounted) {
          setControlTooltip(() => module.default)
        }
      },
      () => {
        // The button works without its tooltip.
      }
    )

    return () => {
      isMounted = false
    }
  }, [ControlTooltip])

  // React replaces the button when the tooltip wraps it, and detaches the old
  // one while it is still in the document.
  const attach = useCallback((node: HTMLButtonElement | null) => {
    if (!node) {
      hadFocus.current = document.activeElement === anchor.current
    }

    anchor.current = node
  }, [])

  useLayoutEffect(() => {
    if (ControlTooltip && hadFocus.current) {
      hadFocus.current = false
      anchor.current?.focus({ preventScroll: true })
    }
  }, [ControlTooltip])

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      pressedLabel = label
      onClick?.(event)
    },
    [label, onClick]
  )

  const handleLeave = useCallback(() => {
    pressedLabel = null
    setIsQuiet(false)
  }, [])

  // The browser sends no leave event to a button that appeared under a pointer
  // that was already there.
  useEffect(() => {
    if (!isQuiet) {
      return
    }

    function handleMove(event: PointerEvent) {
      if (!anchor.current?.contains(event.target as Node)) {
        handleLeave()
      }
    }

    document.addEventListener("pointermove", handleMove)

    return () => document.removeEventListener("pointermove", handleMove)
  }, [handleLeave, isQuiet])

  const button = (
    <Button
      aria-label={label}
      className={cn(
        "backdrop-blur-sm",
        variant === "outline" &&
          "border-border/70 bg-background/80 text-muted-foreground hover:bg-accent/70 hover:text-foreground",
        className
      )}
      ref={attach}
      size="icon-sm"
      variant={variant}
      {...props}
      onBlur={handleLeave}
      onClick={handleClick}
      onPointerLeave={handleLeave}
    />
  )

  return ControlTooltip ? (
    <ControlTooltip isQuiet={isQuiet} label={label} shortcut={shortcut}>
      {button}
    </ControlTooltip>
  ) : (
    button
  )
}
