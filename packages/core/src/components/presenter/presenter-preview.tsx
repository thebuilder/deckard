"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { DeckCanvasConfig } from "../../deck/types"
import type {
  PresenterPreviewReadyMessage,
  PresenterPreviewState,
  PresenterPreviewStepMessage,
  PresenterSlideState,
} from "../../types/presenter"
import {
  PRESENTER_PREVIEW_READY_MESSAGE,
  PRESENTER_PREVIEW_STEP_MESSAGE,
} from "../../types/presenter"
import { SlideErrorBoundary } from "../slide/slide-error-boundary"
import { SlideViewport } from "../slide/slide-viewport"

// The preview iframe renders a slide route at canvas size, so the deck canvas is the only place these numbers come from.
function toPreviewCanvas(canvas: DeckCanvasConfig): DeckCanvasConfig {
  return { ...canvas, margin: 0 }
}

function PreviewLayer({
  canvas,
  layer,
  src,
  isActive,
  title,
  onLoad,
  onMount,
}: {
  canvas: DeckCanvasConfig
  layer: 0 | 1
  src: string
  isActive: boolean
  title: string
  onLoad: (layer: 0 | 1) => void
  onMount: (layer: 0 | 1, frame: HTMLIFrameElement | null) => void
}) {
  const handleLoad = useCallback(() => {
    onLoad(layer)
  }, [layer, onLoad])

  const handleMount = useCallback(
    (frame: HTMLIFrameElement | null) => {
      onMount(layer, frame)
    },
    [layer, onMount]
  )

  return (
    // A preview is a still. Inert keeps a click from moving focus into the
    // frame, where the console's keys would stop reaching the deck. Autoplay
    // is off for the frame and everything nested in it, so a slide that starts
    // its own sound, such as Web Audio in an embedded page, stays silent here
    // instead of playing alongside the deck and on after the deck moves on.
    // biome-ignore lint/security/useIframeSandbox: the frame is the deck's own route, and a same-origin sandbox that allows scripts can remove itself
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: onLoad is a resource lifecycle event, not a user interaction
    <iframe
      allow="autoplay 'none'"
      data-active={isActive ? "" : undefined}
      inert
      onLoad={handleLoad}
      ref={handleMount}
      src={src}
      style={{
        height: canvas.height,
        width: canvas.width,
      }}
      title={title}
    />
  )
}

function previewSrc(slidesPath: string, id: string, step: number) {
  return `${slidesPath}/${id}?presenterPreview=1&step=${step}`
}

function postStep(frame: Window | null | undefined, step: number) {
  frame?.postMessage(
    {
      step,
      type: PRESENTER_PREVIEW_STEP_MESSAGE,
    } satisfies PresenterPreviewStepMessage,
    window.location.origin
  )
}

// The slide document is loaded once per slide and stepped from here. Putting the
// step in the src instead would refetch two whole slides on every step press.
function PreviewFrame({
  canvas,
  previewId,
  slidesPath,
  step,
  emptyLabel,
  titlePrefix = "Preview",
}: {
  canvas: DeckCanvasConfig
  previewId: string | null
  slidesPath: string
  step: number
  emptyLabel?: string
  titlePrefix?: string
}) {
  const [activeLayer, setActiveLayer] = useState<0 | 1>(0)
  const [layerIds, setLayerIds] = useState<[string | null, string | null]>([
    previewId,
    null,
  ])
  const [layerSrcs, setLayerSrcs] = useState<[string | null, string | null]>([
    previewId ? previewSrc(slidesPath, previewId, step) : null,
    null,
  ])
  // The iframe key is layer plus src, so a layer that already holds the wanted
  // document fires no second onLoad, and is revealed from here instead.
  const loadedIdsRef = useRef<[string | null, string | null]>([null, null])
  const framesRef = useRef<
    [HTMLIFrameElement | null, HTMLIFrameElement | null]
  >([null, null])
  const stepRef = useRef(step)

  stepRef.current = step

  const handleMount = useCallback(
    (layer: 0 | 1, frame: HTMLIFrameElement | null) => {
      framesRef.current[layer] = frame
    },
    []
  )

  useEffect(() => {
    if (!previewId) {
      loadedIdsRef.current = [null, null]
      setLayerIds((previous) =>
        previous[0] === null && previous[1] === null ? previous : [null, null]
      )
      setLayerSrcs((previous) =>
        previous[0] === null && previous[1] === null ? previous : [null, null]
      )
      return
    }

    if (layerIds[activeLayer] === previewId) {
      return
    }

    const hiddenLayer = activeLayer === 0 ? 1 : 0

    if (layerIds[hiddenLayer] === previewId) {
      if (loadedIdsRef.current[hiddenLayer] === previewId) {
        setActiveLayer(hiddenLayer)
      }

      return
    }

    const nextIds: [string | null, string | null] = [...layerIds]
    const nextSrcs: [string | null, string | null] = [...layerSrcs]
    nextIds[hiddenLayer] = previewId
    nextSrcs[hiddenLayer] = previewSrc(slidesPath, previewId, stepRef.current)
    loadedIdsRef.current[hiddenLayer] = null
    setLayerIds(nextIds)
    setLayerSrcs(nextSrcs)
  }, [activeLayer, layerIds, layerSrcs, previewId, slidesPath])

  useEffect(() => {
    if (!previewId) {
      return
    }

    for (const layer of [0, 1] as const) {
      if (
        layerIds[layer] !== previewId ||
        loadedIdsRef.current[layer] !== previewId
      ) {
        continue
      }

      postStep(framesRef.current[layer]?.contentWindow, step)
    }
  }, [layerIds, previewId, step])

  // A step sent to a frame that is still loading is lost, so each frame says
  // when it is listening.
  useEffect(() => {
    function onMessage(event: MessageEvent<PresenterPreviewReadyMessage>) {
      if (
        event.origin !== window.location.origin ||
        event.data?.type !== PRESENTER_PREVIEW_READY_MESSAGE
      ) {
        return
      }

      for (const layer of [0, 1] as const) {
        const frame = framesRef.current[layer]?.contentWindow

        if (frame === event.source && layerIds[layer] === previewId) {
          postStep(frame, stepRef.current)
        }
      }
    }

    window.addEventListener("message", onMessage)
    return () => window.removeEventListener("message", onMessage)
  }, [layerIds, previewId])

  const handleLoad = useCallback(
    (layer: 0 | 1) => {
      loadedIdsRef.current[layer] = layerIds[layer]

      if (layerIds[layer] !== previewId || !previewId) {
        return
      }

      setActiveLayer(layer)
    },
    [layerIds, previewId]
  )

  if (!previewId) {
    return <div data-presenter-empty="">{emptyLabel}</div>
  }

  return (
    <SlideViewport canvas={toPreviewCanvas(canvas)}>
      {([0, 1] as const).map((layer) => {
        const src = layerSrcs[layer]

        if (!src) {
          return null
        }

        return (
          <PreviewLayer
            canvas={canvas}
            isActive={activeLayer === layer}
            key={`${layer}-${src}`}
            layer={layer}
            onLoad={handleLoad}
            onMount={handleMount}
            src={src}
            title={`${titlePrefix} ${layer + 1}`}
          />
        )
      })}
    </SlideViewport>
  )
}

export function CurrentSlidePreview({
  canvas,
  slidesPath,
  state,
}: {
  canvas: DeckCanvasConfig
  slidesPath: string
  state: PresenterSlideState | null
}) {
  return (
    <SlideErrorBoundary slideId={state?.slide.id ?? "current"}>
      <PreviewFrame
        canvas={canvas}
        previewId={state?.slide.id ?? null}
        slidesPath={slidesPath}
        step={state?.currentStep ?? 0}
        titlePrefix="Current slide preview"
      />
    </SlideErrorBoundary>
  )
}

// The preview is null on the last step of the last slide, and undefined until a
// deck connects.
export function NextStepPreview({
  canvas,
  preview,
  slidesPath,
}: {
  canvas: DeckCanvasConfig
  preview: PresenterPreviewState | null | undefined
  slidesPath: string
}) {
  return (
    <SlideErrorBoundary slideId={preview?.id ?? "next"}>
      <PreviewFrame
        canvas={canvas}
        emptyLabel={preview === null ? "End of deck" : undefined}
        previewId={preview?.id ?? null}
        slidesPath={slidesPath}
        step={preview?.step ?? 0}
        titlePrefix="Next step preview"
      />
    </SlideErrorBoundary>
  )
}
