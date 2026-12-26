import type { SlideMeta } from "@thebuilder/deckard-core"
import { BulletList } from "@/app/slides/blocks/collections"
import { OpenContentSlide } from "@/app/slides/blocks/templates"

export const meta: SlideMeta = {
  slug: "ordering",
  title: "Ordering",
}

export const notes = `Point at the filenames while you talk: 2-ordering, 10-interactive, 20-discovery.

The discovery slide starts with 20 and still comes first, because it sets order: 1.

If someone asks: you can also pass your own comparator.`

export default function OrderingSlide() {
  return (
    <OpenContentSlide title="How slide files are ordered">
      <BulletList
        items={[
          <>
            <code>sort: "path"</code> sorts by filename, and{" "}
            <code>2-ordering</code> comes before <code>10-interactive</code>
          </>,
          <>
            <code>sort: "order"</code> reads <code>meta.order</code> first, so{" "}
            <code>20-discovery</code> comes before both
          </>,
          <>
            A module with no <code>meta.order</code> falls back to filename
            order
          </>,
          <>
            The group stays where the array spreads it, whatever{" "}
            <code>meta.order</code> says
          </>,
        ]}
      />
    </OpenContentSlide>
  )
}
