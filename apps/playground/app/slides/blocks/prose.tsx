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
    <figure data-slide-quote="">
      <HiddenSlideTitle />
      <blockquote data-slide-quote-text="">{quote}</blockquote>

      <figcaption data-slide-quote-attribution="">
        {portrait ? (
          <Image
            alt={portrait.alt ?? ""}
            data-slide-quote-portrait=""
            height={88}
            src={portrait.src}
            width={88}
          />
        ) : null}
        <div>
          <p data-slide-quote-name="">{attribution}</p>
          {source ? <p data-slide-quote-source="">{source}</p> : null}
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
    <section data-slide-prose="">
      <h1 data-slide-title="">{title}</h1>
      <div data-slide-prose-columns="">
        <div data-slide-prose-body="">
          {paragraphs.map((paragraph) => (
            <p data-slide-prose-paragraph="" key={paragraph}>
              {paragraph}
            </p>
          ))}
        </div>
        {support ? (
          <div data-slide-rail="">
            {support.map((line) => (
              <p data-slide-rail-detail="" key={line}>
                {line}
              </p>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  )
}
