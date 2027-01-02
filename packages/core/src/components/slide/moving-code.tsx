"use client"

import type { ReactNode } from "react"
import { useId, useLayoutEffect, useMemo } from "react"
import { matchLines } from "../../lib/match-lines"
import { magicCodeClasses } from "../../lib/slide-transition"
import { useIsPresenterPreview } from "./slide-context"
import { CarriedElement } from "./slide-transition"

export interface CodeLine {
  /** The highlighted markup, without the indent. */
  html: string
  indent: string
  /** What the line says, without the indent, so it is found again indented differently. */
  text: string
}

interface NamedLines {
  /** Turns over with every slide that shows the block. */
  isWide: boolean
  names: string[]
  texts: string[]
}

/** The lines each block on screen shows, by the block's `id`. */
const onScreen = new Map<string, NamedLines>()

/**
 * The two layers of a code block that move apart: the surface, which stretches
 * from one size to the other, and the text over it, which does not.
 */
export function MovingCode({
  children,
  id,
  surface,
}: {
  children: ReactNode
  id: string
  surface: ReactNode
}) {
  return (
    <>
      <CarriedElement name={`deckard-code-${id}-surface`}>
        {surface}
      </CarriedElement>
      <CarriedElement classes={magicCodeClasses} name={`deckard-code-${id}`}>
        {children}
      </CarriedElement>
    </>
  )
}

/**
 * Lines that travel to the same lines on the next slide. React pairs elements by
 * name and renders the next slide while this one is still up, so the new block
 * compares itself with the one on screen and takes over the names of the lines
 * they share.
 */
export function MovingCodeLines({
  id,
  lines,
}: {
  id: string
  lines: CodeLine[]
}) {
  const isPreview = useIsPresenterPreview()
  const own = useId()

  const named = useMemo<NamedLines>(() => {
    const texts = lines.map((line) => line.text)
    const before = isPreview ? undefined : onScreen.get(id)
    const matches = before && matchLines(before.texts, texts)

    return {
      isWide: before ? !before.isWide : false,
      names: texts.map(
        (_, index) =>
          before?.names[matches?.[index] ?? -1] ??
          `deckard-code-${id}-${own}-${index}`
      ),
      texts,
    }
  }, [id, isPreview, lines, own])

  useLayoutEffect(() => {
    if (isPreview) {
      return
    }

    onScreen.set(id, named)

    return () => {
      if (onScreen.get(id) === named) {
        onScreen.delete(id)
      }
    }
  }, [id, isPreview, named])

  return lines.map(({ html, indent, text }, index) => (
    <span className="line" key={named.names[index]}>
      {indent}
      {text ? (
        <CarriedElement name={named.names[index]}>
          <span
            // biome-ignore lint/security/noDangerouslySetInnerHtml: shiki renders highlighted markup from deck-authored source on the server
            dangerouslySetInnerHTML={{ __html: html }}
            data-slide-code-line=""
            // Chromium moves a box that keeps its size on another thread than
            // one that changes size, and the lines would run ahead of the
            // surface. A pixel of difference keeps them together.
            style={{ paddingInlineEnd: named.isWide ? 1 : 0 }}
          />
        </CarriedElement>
      ) : null}
    </span>
  ))
}
