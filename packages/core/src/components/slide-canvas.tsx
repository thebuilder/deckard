import type { CSSProperties, ReactNode } from "react"
import { accentTokens } from "../deck/customize-theme"
import { forcedColorMode, resolveBackground } from "../deck/theme"
import type { DeckCanvasConfig, SlideTheme } from "../deck/types"
import { cn } from "../lib/utils"
import type {
  SlideBackgroundMode,
  SlideLayoutMode,
  SlideMotionMode,
} from "../types/slides"
import { SlideBackground } from "./slide-background"
import { SlideOverflowGuard } from "./slide-overflow-guard"

interface SlideCanvasProps {
  background: SlideBackgroundMode
  canvas: DeckCanvasConfig
  children: ReactNode
  chromeInset?: { bottom: string; top: string }
  footer?: ReactNode
  frameClassName?: string
  header?: ReactNode
  layout?: SlideLayoutMode
  motion?: SlideMotionMode
  theme: SlideTheme
}

const noChromeInset = { bottom: "0px", top: "0px" }

export function SlideCanvas({
  background,
  canvas,
  children,
  chromeInset = noChromeInset,
  footer,
  frameClassName,
  header,
  layout = "default",
  motion = "auto",
  theme,
}: SlideCanvasProps) {
  const canvasStyle = {
    ...accentTokens(theme),
    "--canvas-height": `${canvas.height}px`,
    "--canvas-width": `${canvas.width}px`,
    "--slide-chrome-bottom": chromeInset.bottom,
    "--slide-chrome-top": chromeInset.top,
    height: canvas.height,
    width: canvas.width,
  } as CSSProperties
  const resolved = resolveBackground(theme, background)

  return (
    <div
      className={cn(
        "bg-background text-foreground relative overflow-hidden",
        theme.className
      )}
      data-canvas-height={canvas.height}
      data-canvas-width={canvas.width}
      data-slide-accent={theme.accent ? "custom" : undefined}
      data-slide-art={theme.art ?? "full"}
      data-slide-background={resolved.variant}
      data-slide-canvas=""
      data-slide-color-mode={forcedColorMode(theme)}
      data-slide-layout={layout}
      data-slide-role={resolved.role}
      data-slide-theme={theme.id}
      style={canvasStyle}
    >
      <SlideBackground
        field={resolved.field}
        frozen={motion === "frozen"}
        variant={resolved.variant}
      />
      {header}
      <main
        className={cn(
          "absolute inset-0 z-10 flex items-stretch",
          frameClassName
        )}
        data-slide-frame=""
      >
        {children}
      </main>
      {footer}
      {process.env.NODE_ENV === "production" ? null : <SlideOverflowGuard />}
    </div>
  )
}
