import type { SlideStepEffect } from "@thebuilder/deckard-core"
import { SlideStep } from "@thebuilder/deckard-core/components"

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
    <div className="grid gap-3" data-slide-reveal="" data-slide-surface="">
      {items.map((item, index) => (
        <SlideStep effect={effect} key={item.title} step={index}>
          <div
            className={
              item.accent
                ? "border-primary rounded-[var(--slide-radius)] border bg-[var(--slide-accent-soft)] p-5"
                : "rounded-[var(--slide-radius)] border border-[var(--slide-surface-border)] bg-[var(--slide-surface-muted)] p-5"
            }
            data-slide-reveal-item=""
            data-slide-reveal-item-accent={item.accent ? "" : undefined}
          >
            <h3
              className="leading-[1.15] font-semibold tracking-tight text-[length:var(--slide-subheading-size)]"
              data-slide-reveal-title=""
            >
              {item.title}
            </h3>
            <p
              className="text-muted-foreground mt-2 leading-[1.45] text-[length:var(--slide-support-size)]"
              data-slide-reveal-description=""
            >
              {item.description}
            </p>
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
      data-slide-list=""
      data-slide-list-ordered={ordered ? "" : undefined}
      data-slide-surface=""
    >
      {items.map((item, index) => (
        <li
          className="grid grid-cols-[auto_minmax(0,1fr)] gap-8 border-b border-[var(--slide-surface-border)] py-6 last:border-b-0"
          data-slide-list-item=""
          // biome-ignore lint/suspicious/noArrayIndexKey: authored bullet nodes have no stable identity and the list never reorders
          key={index}
        >
          <span
            aria-hidden="true"
            className={
              ordered
                ? "text-primary min-w-[2ch] leading-[1.4] font-semibold text-[length:var(--slide-body-size)] tabular-nums"
                : "text-primary leading-[1.4] text-[length:var(--slide-body-size)] before:mt-[0.55em] before:block before:size-3 before:rounded-full before:bg-current"
            }
            data-slide-list-marker=""
          >
            {ordered ? index + 1 : null}
          </span>
          {/* ch, not px: the measure has to follow the type when a focus slide
              swaps the body size up. */}
          <p
            className="text-foreground max-w-[62ch] leading-[1.4] text-pretty text-[length:var(--slide-body-size)]"
            data-slide-list-text=""
          >
            {item}
          </p>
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
    <ol
      className="grid content-start border-t-2 border-[var(--slide-surface-border)]"
      data-slide-contents=""
      data-slide-surface=""
    >
      {items.map((item) => (
        <li
          className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-8 border-b border-[var(--slide-surface-border)] py-5 last:border-b-0"
          data-slide-contents-item=""
          key={item.title}
        >
          <span
            className="text-foreground leading-[1.25] text-pretty text-[length:var(--slide-body-size)]"
            data-slide-contents-title=""
          >
            {item.title}
          </span>
          <span
            className="text-muted-foreground text-right font-[family-name:var(--slide-font-mono)] text-[length:var(--slide-support-size)] tabular-nums"
            data-slide-contents-folio=""
          >
            {item.folio}
          </span>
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
      className="grid h-full content-center items-start gap-[var(--slide-content-gap)]"
      data-slide-columns=""
      data-slide-surface=""
      style={{
        gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`,
      }}
    >
      {items.map((item) => (
        <div
          className="flex flex-col gap-4 border-t-2 border-[var(--slide-surface-border)] pt-8"
          data-slide-column=""
          key={item.title}
        >
          <h3
            className="leading-[1.15] font-semibold tracking-tight text-balance text-[length:var(--slide-subheading-size)]"
            data-slide-column-title=""
          >
            {item.title}
          </h3>
          <p
            className="text-muted-foreground leading-[1.45] text-pretty text-[length:var(--slide-support-size)]"
            data-slide-column-text=""
          >
            {item.text}
          </p>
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
      className="grid grid-cols-3 gap-[var(--slide-item-gap)]"
      data-slide-grid=""
    >
      {items.map((item) => (
        <div
          className="flex flex-col gap-4 rounded-[var(--slide-radius)] border border-[var(--slide-surface-border)] bg-[var(--slide-surface-muted)] p-9"
          data-slide-card=""
          data-slide-surface=""
          key={item.title}
        >
          <h3
            className="leading-[1.15] font-semibold tracking-tight text-balance text-[length:var(--slide-subheading-size)]"
            data-slide-card-title=""
          >
            {item.title}
          </h3>
          <p
            className="text-muted-foreground leading-[1.45] text-pretty text-[length:var(--slide-body-size)]"
            data-slide-card-body=""
          >
            {item.description}
          </p>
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
  const isSingleRow = items.length <= columns

  return (
    <div
      className={
        isSingleRow
          ? "grid gap-[var(--slide-item-gap)]"
          : "grid h-full auto-rows-fr gap-[var(--slide-item-gap)]"
      }
      data-slide-grid=""
      data-slide-surface=""
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <div
          className={
            item.accent
              ? "border-primary flex flex-col gap-4 rounded-[var(--slide-radius)] border bg-[var(--slide-accent-soft)] p-9"
              : "flex flex-col gap-4 rounded-[var(--slide-radius)] border border-[var(--slide-surface-border)] bg-[var(--slide-surface-muted)] p-9"
          }
          data-slide-card=""
          data-slide-card-accent={item.accent ? "" : undefined}
          key={item.title}
        >
          <h3
            className="leading-[1.15] font-semibold tracking-tight text-balance text-[length:var(--slide-subheading-size)]"
            data-slide-card-title=""
          >
            {item.title}
          </h3>
          <p
            className={
              isSingleRow
                ? "text-muted-foreground leading-[1.45] text-pretty text-[length:var(--slide-body-size)]"
                : "text-muted-foreground leading-[1.45] text-pretty text-[length:var(--slide-support-size)]"
            }
            data-slide-card-body=""
          >
            {item.description}
          </p>
        </div>
      ))}
    </div>
  )
}
