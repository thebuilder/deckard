"use client"

import {
  Tooltip,
  TooltipContent,
  TooltipShortcut,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip"
import type { ReactElement } from "react"

export interface ControlTooltipProps {
  /** The button the tooltip belongs to. */
  children: ReactElement
  /** Keeps it closed. */
  isQuiet: boolean
  label: string
  /** Shown beside the label. The tooltip does not listen for it. */
  shortcut?: string
}

export default function ControlTooltip({
  children,
  isQuiet,
  label,
  shortcut,
}: ControlTooltipProps) {
  return (
    <Tooltip disabled={isQuiet} shortcut={shortcut} type="label">
      <TooltipTrigger render={children} />
      <TooltipContent data-deck-tooltip="" side="top" sideOffset={8}>
        {label}
        {shortcut ? <TooltipShortcut /> : null}
      </TooltipContent>
    </Tooltip>
  )
}
