import type { SlideStepEffect } from "@thebuilder/deckard-core"
import { SlideStep } from "@thebuilder/deckard-core/components"
import type { CSSProperties } from "react"

export interface RevealEntry {
  accent?: boolean
  description: React.ReactNode
  title: string
}

export function RevealList({
  effect,
  items,
}: {
  effect?: SlideStepEffect
  items: readonly RevealEntry[]
}) {
  return (
    <div data-slide-reveal="" data-slide-surface="">
      {items.map((item, index) => (
        <SlideStep effect={effect} key={item.title} step={index}>
          <div
            data-slide-reveal-item=""
            data-slide-reveal-item-accent={item.accent ? "" : undefined}
          >
            <h3 data-slide-reveal-title="">{item.title}</h3>
            <p data-slide-reveal-description="">{item.description}</p>
          </div>
        </SlideStep>
      ))}
    </div>
  )
}

/* A list of points. Set `ordered` when the order matters, such as the steps of a
 * procedure, and the marker is a number. */
export function BulletList({
  items,
  ordered = false,
}: {
  items: readonly React.ReactNode[]
  ordered?: boolean
}) {
  const List = ordered ? "ol" : "ul"

  return (
    <List
      data-slide-list={ordered ? "ordered" : "unordered"}
      data-slide-surface=""
    >
      {items.map((item, index) => (
        <li
          data-slide-list-item=""
          // biome-ignore lint/suspicious/noArrayIndexKey: authored bullet nodes have no stable identity and the list never reorders
          key={index}
        >
          <span aria-hidden="true" data-slide-list-marker="">
            {ordered ? index + 1 : null}
          </span>
          <p data-slide-list-text="">{item}</p>
        </li>
      ))}
    </List>
  )
}

export interface ContentsEntry {
  folio?: string
  title: string
}

/* A table of contents: a section name and the slide it starts on. */
export function ContentsList({ items }: { items: readonly ContentsEntry[] }) {
  return (
    <ol data-slide-contents="" data-slide-surface="">
      {items.map((item) => (
        <li data-slide-contents-item="" key={item.title}>
          <span data-slide-contents-title="">{item.title}</span>
          <span data-slide-contents-folio="">{item.folio}</span>
        </li>
      ))}
    </ol>
  )
}

export interface ColumnEntry {
  text: string
  title: string
}

/* Parallel points as ruled columns with no card around them. */
export function ColumnGrid({ items }: { items: readonly ColumnEntry[] }) {
  return (
    <div
      data-slide-columns=""
      data-slide-surface=""
      style={{ "--slide-columns": items.length } as CSSProperties}
    >
      {items.map((item) => (
        <div data-slide-column="" key={item.title}>
          <h3 data-slide-column-title="">{item.title}</h3>
          <p data-slide-column-text="">{item.text}</p>
        </div>
      ))}
    </div>
  )
}

/* Three cards across, as tall as the longest one needs. */
export function FeatureGrid({
  items,
}: {
  items: ReadonlyArray<{ title: string; description: string }>
}) {
  return (
    <div
      data-slide-grid="row"
      data-slide-grid-columns={3}
      style={{ "--slide-columns": 3 } as CSSProperties}
    >
      {items.map((item) => (
        <div data-slide-card="" data-slide-surface="" key={item.title}>
          <h3 data-slide-card-title="">{item.title}</h3>
          <p data-slide-card-body="">{item.description}</p>
        </div>
      ))}
    </div>
  )
}

export interface GridCard {
  /* Tints the card with --slide-accent-soft. Mark one card per grid. */
  accent?: boolean
  description: string
  title: string
}

/* Cards on two or three columns. One row is as tall as its longest card and sets
 * its copy at body size. More rows share the height of the slide equally. */
export function CardGrid({
  columns = 2,
  items,
}: {
  columns?: 2 | 3
  items: readonly GridCard[]
}) {
  return (
    <div
      data-slide-grid={items.length > columns ? "rows" : "row"}
      data-slide-grid-columns={columns}
      data-slide-surface=""
      style={{ "--slide-columns": columns } as CSSProperties}
    >
      {items.map((item) => (
        <div
          data-slide-card=""
          data-slide-card-accent={item.accent ? "" : undefined}
          key={item.title}
        >
          <h3 data-slide-card-title="">{item.title}</h3>
          <p data-slide-card-body="">{item.description}</p>
        </div>
      ))}
    </div>
  )
}
