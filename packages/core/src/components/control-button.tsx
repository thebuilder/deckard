"use client"

import type { ComponentProps, ComponentType } from "react"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { cn } from "../lib/utils"
import { Button } from "../ui/button"
import type { ControlTooltipProps } from "./control-tooltip"

type Tooltip = ComponentType<ControlTooltipProps>

// Kept at module scope because the controls remount on every slide navigation.
let loadedTooltip: Tooltip | null = null

// A tap never opens a tooltip, so a phone does not fetch them.
const hoverQuery = "(any-hover: hover)"

interface ControlButtonProps extends Omit<ComponentProps<"button">, "type"> {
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
  shortcut,
  variant = "outline",
  ...props
}: ControlButtonProps) {
  const anchor = useRef<HTMLButtonElement>(null)
  const hadFocus = useRef(false)
  const [ControlTooltip, setControlTooltip] = useState(() => loadedTooltip)

  useEffect(() => {
    if (ControlTooltip || !window.matchMedia(hoverQuery).matches) {
      return
    }

    let isMounted = true

    import("./control-tooltip").then(
      (module) => {
        loadedTooltip = module.default

        if (isMounted) {
          hadFocus.current = document.activeElement === anchor.current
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

  // React replaces the button when the tooltip wraps it.
  useLayoutEffect(() => {
    if (ControlTooltip && hadFocus.current) {
      hadFocus.current = false
      anchor.current?.focus({ preventScroll: true })
    }
  }, [ControlTooltip])

  const button = (
    <Button
      aria-label={label}
      className={cn(
        "backdrop-blur-sm",
        variant === "outline" &&
          "border-border/70 bg-background/80 text-muted-foreground hover:bg-accent/70 hover:text-foreground",
        className
      )}
      ref={anchor}
      size="icon-sm"
      variant={variant}
      {...props}
    />
  )

  return ControlTooltip ? (
    <ControlTooltip label={label} shortcut={shortcut}>
      {button}
    </ControlTooltip>
  ) : (
    button
  )
}
