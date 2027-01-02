import { SlideMediaVideo } from "@thebuilder/deckard-core/components"
import type { ImageProps } from "next/image"
import Image from "next/image"
import type { CSSProperties } from "react"
import { HiddenSlideTitle } from "@/app/slides/blocks/typography"

export interface ImageShowcaseConfig {
  alt?: string
  blurDataURL?: string
  caption?: React.ReactNode
  credit?: React.ReactNode
  fit?: "cover" | "contain"
  placeholder?: ImageProps["placeholder"]
  priority?: boolean
  sizes?: string
  src: ImageProps["src"]
  unoptimized?: boolean
}

export type MediaPanel = ImageShowcaseConfig

interface FullscreenImageMedia {
  alt?: string
  blurDataURL?: string
  fit?: "cover" | "contain"
  kind: "image"
  placeholder?: ImageProps["placeholder"]
  priority?: boolean
  sizes?: string
  src: ImageProps["src"]
  unoptimized?: boolean
}

interface FullscreenVideoMedia {
  autoplay?: boolean
  controls?: boolean
  fit?: "cover" | "contain"
  kind: "video"
  loop?: boolean
  muted?: boolean
  poster?: ImageProps["src"]
  src: string
}

export type FullscreenMediaConfig = FullscreenImageMedia | FullscreenVideoMedia
export type FullscreenMediaVariant = "framed" | "background"
export type FullscreenMediaOverlay = "none" | "subtle" | "medium" | "strong"

function resolveSourceBlurDataURL(src: ImageProps["src"]): string | undefined {
  if (typeof src === "string") {
    return undefined
  }

  if ("blurDataURL" in src && typeof src.blurDataURL === "string") {
    return src.blurDataURL
  }

  if (
    "default" in src &&
    src.default &&
    typeof src.default === "object" &&
    "blurDataURL" in src.default &&
    typeof src.default.blurDataURL === "string"
  ) {
    return src.default.blurDataURL
  }

  return undefined
}

function resolvePosterSrc(
  poster: FullscreenVideoMedia["poster"]
): string | undefined {
  if (!poster) {
    return undefined
  }

  if (typeof poster === "string") {
    return poster
  }

  if ("src" in poster) {
    return poster.src
  }

  return poster.default.src
}

function resolvePlaceholder(
  media: FullscreenMediaConfig,
  blurDataURL: string | undefined
): ImageProps["placeholder"] {
  if (media.kind !== "image") {
    return undefined
  }

  if (media.placeholder === "blur" && !blurDataURL) {
    return undefined
  }

  return media.placeholder
}

/* Nothing on a slide is below the fold, so images load eagerly. next/image warns
 * when priority and loading are both set, so priority wins. */
function eagerLoading(priority: boolean | undefined) {
  return priority ? undefined : ("eager" as const)
}

export function FullscreenMediaSlide({
  media,
  variant = "background",
  overlay = "medium",
  children,
}: {
  media: FullscreenMediaConfig
  variant?: FullscreenMediaVariant
  overlay?: FullscreenMediaOverlay
  children?: React.ReactNode
}) {
  const resolvedBlurDataURL =
    media.kind === "image"
      ? (media.blurDataURL ?? resolveSourceBlurDataURL(media.src))
      : undefined
  const resolvedPlaceholder = resolvePlaceholder(media, resolvedBlurDataURL)

  return (
    <section data-slide-media-full={variant}>
      {media.kind === "image" ? (
        <Image
          alt={media.alt ?? ""}
          blurDataURL={resolvedBlurDataURL}
          data-slide-media-fit={media.fit}
          fill
          loading={eagerLoading(media.priority)}
          placeholder={resolvedPlaceholder}
          priority={media.priority}
          sizes={media.sizes ?? "100vw"}
          src={media.src}
          unoptimized={media.unoptimized}
        />
      ) : (
        <SlideMediaVideo
          autoplay={media.autoplay}
          controls={media.controls}
          data-slide-media-fit={media.fit}
          loop={media.loop}
          muted={media.muted}
          playsInline
          poster={resolvePosterSrc(media.poster)}
          src={media.src}
        />
      )}

      {children ? (
        <div data-slide-media-overlay={overlay}>
          <div>{children}</div>
        </div>
      ) : null}
    </section>
  )
}

function MediaFigure({ panel }: { panel: MediaPanel }) {
  const resolvedBlurDataURL =
    panel.blurDataURL ?? resolveSourceBlurDataURL(panel.src)
  const resolvedPlaceholder =
    panel.placeholder === "blur" && !resolvedBlurDataURL
      ? undefined
      : panel.placeholder

  return (
    <figure data-slide-media-item="">
      <div data-slide-media-frame="">
        <Image
          alt={panel.alt ?? ""}
          blurDataURL={resolvedBlurDataURL}
          data-slide-media-fit={panel.fit}
          fill
          loading={eagerLoading(panel.priority)}
          placeholder={resolvedPlaceholder}
          priority={panel.priority}
          sizes={panel.sizes ?? "50vw"}
          src={panel.src}
          unoptimized={panel.unoptimized}
        />
      </div>
      {panel.caption ? (
        <figcaption data-slide-media-caption="">{panel.caption}</figcaption>
      ) : null}
      {panel.credit ? <p data-slide-media-credit="">{panel.credit}</p> : null}
    </figure>
  )
}

/* Two framed images side by side, each with its own caption. Use MediaGallery for
 * three or more. */
export function MediaPair({
  items,
}: {
  items: readonly [MediaPanel, MediaPanel]
}) {
  return (
    <section
      data-slide-media="grid"
      data-slide-surface=""
      style={{ "--slide-columns": 2 } as CSSProperties}
    >
      <HiddenSlideTitle />
      {items.map((panel, index) => (
        <MediaFigure
          // biome-ignore lint/suspicious/noArrayIndexKey: a next/image source is a module object with no identity of its own, and the row never reorders
          key={index}
          panel={panel}
        />
      ))}
    </section>
  )
}

/* Captioned frames on a grid, two across by default. */
export function MediaGallery({
  columns = 2,
  items,
}: {
  columns?: 2 | 3
  items: readonly MediaPanel[]
}) {
  return (
    <section
      data-slide-media="grid"
      data-slide-surface=""
      style={{ "--slide-columns": columns } as CSSProperties}
    >
      <HiddenSlideTitle />
      {items.map((panel, index) => (
        <MediaFigure
          // biome-ignore lint/suspicious/noArrayIndexKey: a next/image source is a module object with no identity of its own, and the row never reorders
          key={index}
          panel={panel}
        />
      ))}
    </section>
  )
}

/* Copy left, media right, caption under the media. Use it with the default
 * layout: fullscreen removes the gutters this composition sits in. */
export function ImageShowcaseSlide({
  image,
  children,
}: {
  image: ImageShowcaseConfig
  children?: React.ReactNode
}) {
  const {
    src,
    alt,
    fit,
    placeholder,
    blurDataURL,
    sizes,
    priority,
    caption,
    credit,
    unoptimized,
  } = image
  const resolvedBlurDataURL = blurDataURL ?? resolveSourceBlurDataURL(src)
  const resolvedPlaceholder =
    placeholder === "blur" && !resolvedBlurDataURL ? undefined : placeholder

  return (
    <section data-slide-media="showcase">
      <div data-slide-media-copy="">{children}</div>

      <figure data-slide-media-figure="">
        <div data-slide-media-frame="">
          <Image
            alt={alt ?? ""}
            blurDataURL={resolvedBlurDataURL}
            data-slide-media-fit={fit}
            fill
            loading={eagerLoading(priority)}
            placeholder={resolvedPlaceholder}
            priority={priority}
            /* The media column is a little over half the canvas, and without a
             * hint next/image asks the optimizer for the 3840 variant. */
            sizes={sizes ?? "55vw"}
            src={src}
            unoptimized={unoptimized}
          />
        </div>
        {caption ? (
          <figcaption data-slide-media-caption="">{caption}</figcaption>
        ) : null}
        {credit ? <p data-slide-media-credit="">{credit}</p> : null}
      </figure>
    </section>
  )
}
