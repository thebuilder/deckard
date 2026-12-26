"use client"

import { useSlideTitle } from "@thebuilder/deckard-core/components"

/*
 * The slide's title for a screen reader, on the layouts that show the room no
 * heading. Every slide keeps one h1 either way.
 */
export function HiddenSlideTitle() {
  const title = useSlideTitle()

  return title ? <h1 className="sr-only">{title}</h1> : null
}

/* The measures are canvas pixels, so a title breaks on the same line whatever
 * face the theme sets it in. */
export function SlideHeading({
  title,
  description,
}: {
  title: React.ReactNode
  description?: React.ReactNode
}) {
  return (
    <div className="space-y-5">
      {title ? (
        <h1
          className="max-w-[1500px] leading-[1.06] font-semibold tracking-tight text-balance text-[length:var(--slide-heading-size)]"
          data-slide-title=""
        >
          {title}
        </h1>
      ) : null}
      {description ? (
        <p
          className="text-muted-foreground max-w-[1100px] leading-[1.35] text-pretty text-[length:var(--slide-lead-size)]"
          data-slide-lead=""
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
