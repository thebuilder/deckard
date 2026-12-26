import { afterEach, describe, expect, it, vi } from "vitest"
import { defineDeck } from "../deck/define-deck"
import {
  createDeckSitemap,
  createOverviewPage,
  createPresenterPage,
  createSlideRoute,
} from "./routes"

const deck = defineDeck({
  description: "A route test deck",
  footer: { mode: "visible" },
  header: { brand: "Test", href: "/", mode: "auto" },
  routes: { presenter: false, slides: "/example" },
  slides: [{ body: null, slug: "opening", title: "Opening" }],
  title: "Test deck",
})

describe("createSlideRoute", () => {
  it("forwards the deck routes to the slide shell", async () => {
    const { Page } = createSlideRoute(deck)
    const element = await Page({ params: Promise.resolve({ id: "opening" }) })

    expect(element.props.deck.presenterHref).toBeUndefined()
    expect(element.props.slide.href).toBe("/example/opening")
  })

  it("forwards the slide route to presenter previews", () => {
    const { Page } = createPresenterPage(deck)

    expect(Page().props.slidesPath).toBe("/example")
  })
})

describe("createOverviewPage", () => {
  it("hands every slide to the grid, and stays out of search results", () => {
    const { Page, metadata } = createOverviewPage(deck)
    const { slides } = Page().props

    expect(slides).toHaveLength(1)
    expect(slides[0]).toMatchObject({ href: "/example/opening", number: 1 })
    expect(metadata.robots.index).toBe(false)
  })
})

describe("site URL", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("resolves slide metadata against the same origin as the sitemap", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://deck.example.com")

    const { generateMetadata } = createSlideRoute(deck)
    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "opening" }),
    })

    expect(metadata.metadataBase?.toString()).toBe("https://deck.example.com/")
    expect(createDeckSitemap(deck)()[1].url).toBe(
      "https://deck.example.com/example/opening"
    )
  })

  it("falls back to localhost for both", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", undefined)

    const { generateMetadata } = createSlideRoute(deck)
    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "opening" }),
    })

    expect(metadata.metadataBase?.toString()).toBe("http://localhost:3000/")
  })
})
