"use client"

import { useSlideTitle } from "@thebuilder/deckard-core/components"

/*
 * The slide's title for a screen reader, on the layouts that show the room no
 * heading. Every slide keeps one h1 either way.
 */
export function HiddenSlideTitle() {
  const title = useSlideTitle()

  return title ? <h1 data-slide-hidden-title="">{title}</h1> : null
}

export function SlideHeading({
  title,
  description,
}: {
  title: React.ReactNode
  description?: React.ReactNode
}) {
  return (
    <div data-slide-heading="">
      {title ? <h1 data-slide-title="">{title}</h1> : null}
      {description ? <p data-slide-lead="">{description}</p> : null}
    </div>
  )
}
