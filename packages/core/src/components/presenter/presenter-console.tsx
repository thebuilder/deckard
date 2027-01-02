"use client"

import dynamic from "next/dynamic"

/**
 * The presenter window, in a chunk of its own: every route shares one module, so
 * a slide would otherwise load it too.
 */
export const PresenterConsole = dynamic(async () => {
  const { PresenterConsole: View } = await import("./presenter-console-view")

  return View
})
