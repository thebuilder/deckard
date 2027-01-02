import type { CSSProperties } from "react"

export interface Stat {
  caption: React.ReactNode
  /* A proportion from 0 to 1, drawn as a bar under the figure. */
  meter?: number
  unit?: string
  value: string
}

/* Two to four figures. Use DataTable for more. */
export type StatGridItems =
  | readonly [Stat, Stat]
  | readonly [Stat, Stat, Stat]
  | readonly [Stat, Stat, Stat, Stat]

function meterWidth(meter: number) {
  return `${Math.round(Math.min(Math.max(meter, 0), 1) * 100)}%`
}

export function StatGrid({ items }: { items: StatGridItems }) {
  return (
    <dl
      data-slide-surface=""
      data-stat-grid=""
      style={{ "--slide-columns": items.length } as CSSProperties}
    >
      {items.map((item, index) => (
        <div
          data-stat-item=""
          // biome-ignore lint/suspicious/noArrayIndexKey: figures repeat, so the value is not an identity, and the list never reorders
          key={index}
        >
          <dt data-stat-caption="">{item.caption}</dt>
          <dd data-stat-value="">
            {item.value}
            {item.unit ? <span data-stat-unit="">{item.unit}</span> : null}
            {typeof item.meter === "number" ? (
              <div data-stat-meter="">
                <span style={{ width: meterWidth(item.meter) }} />
              </div>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}
