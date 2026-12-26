import type { ImageProps } from "next/image"
import Image from "next/image"
import { HiddenSlideTitle } from "@/app/slides/blocks/typography"

/* A pull quote at heading size with the attribution on a rule under it. Write
 * the quote without quotation marks: a theme that sets them adds its own through
 * data-slide-quote-text. */
export function QuoteSlide({
  attribution,
  portrait,
  quote,
  source,
}: {
  attribution: string
  portrait?: { alt?: string; src: ImageProps["src"] }
  quote: React.ReactNode
  source?: React.ReactNode
}) {
  return (
    <figure
      className="flex h-full flex-col justify-center gap-12"
      data-slide-quote=""
    >
      <HiddenSlideTitle />
      <blockquote
        className="max-w-[1560px] leading-[1.18] font-medium text-balance text-[length:var(--slide-heading-size)]"
        data-slide-quote-text=""
      >
        {quote}
      </blockquote>

      <figcaption
        className="flex items-center gap-7 border-t-2 border-[var(--slide-surface-border)] pt-8"
        data-slide-quote-attribution=""
      >
        {portrait ? (
          <Image
            alt={portrait.alt ?? ""}
            className="size-[5.5rem] shrink-0 rounded-[var(--slide-radius)] object-cover"
            data-slide-quote-portrait=""
            height={88}
            src={portrait.src}
            width={88}
          />
        ) : null}
        <div>
          <p
            className="text-foreground font-semibold text-[length:var(--slide-support-size)]"
            data-slide-quote-name=""
          >
            {attribution}
          </p>
          {source ? (
            <p
              className="text-muted-foreground mt-1 text-[length:var(--slide-support-size)]"
              data-slide-quote-source=""
            >
              {source}
            </p>
          ) : null}
        </div>
      </figcaption>
    </figure>
  )
}

/* Running copy under a title, up to a readable measure. `support` puts short
 * notes in a --slide-rail-size column beside it. */
export function ProseSlide({
  paragraphs,
  support,
  title,
}: {
  paragraphs: readonly string[]
  support?: readonly string[]
  title: React.ReactNode
}) {
  return (
    <section
      className="flex h-full flex-col justify-center gap-[var(--slide-content-gap)] py-[var(--slide-item-gap)]"
      data-slide-prose=""
    >
      <h1
        className="max-w-[1500px] leading-[1.06] font-semibold tracking-tight text-balance text-[length:var(--slide-heading-size)]"
        data-slide-title=""
      >
        {title}
      </h1>
      <div className="grid grid-cols-[minmax(0,1fr)_var(--slide-rail-size)] gap-[calc(var(--slide-content-gap)*2)]">
        <div className="space-y-6" data-slide-prose-body="">
          {paragraphs.map((paragraph) => (
            <p
              className="text-foreground max-w-[1100px] leading-[1.45] text-pretty text-[length:var(--slide-body-size)]"
              data-slide-prose-paragraph=""
              key={paragraph}
            >
              {paragraph}
            </p>
          ))}
        </div>
        {support ? (
          <div className="min-w-0 space-y-6" data-slide-rail="">
            {support.map((line) => (
              <p
                className="text-muted-foreground leading-[1.4] text-pretty text-[length:var(--slide-support-size)]"
                data-slide-rail-detail=""
                key={line}
              >
                {line}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
