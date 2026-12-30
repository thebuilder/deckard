import { readFile } from "node:fs/promises"
import path from "node:path"
import process from "node:process"
import { CodeBlock } from "@thebuilder/deckard-core/code-block"
import {
  BulletList,
  CardGrid,
  ColumnGrid,
  ContentsList,
  FeatureGrid,
  RevealList,
} from "@/app/slides/blocks/collections"
import {
  FullscreenMediaSlide,
  ImageShowcaseSlide,
  MediaGallery,
  MediaPair,
} from "@/app/slides/blocks/media"
import { ProseSlide, QuoteSlide } from "@/app/slides/blocks/prose"
import { DataTable, LogList, Timeline } from "@/app/slides/blocks/tables"
import {
  BreakerSlide,
  CodeSplitSlide,
  ContentSlideCard,
  FocusSlide,
  HeroCenteredSlide,
  HeroSlide,
  HeroSplitSlide,
  MinimalBreakerSlide,
  OpenContentSlide,
  StatementSlide,
} from "@/app/slides/blocks/templates"
import { SlideHeading } from "@/app/slides/blocks/typography"
import deckViewImage from "@/assets/deck-view.png"
import presenterWindowImage from "@/assets/presenter-window.png"
import themeWallImage from "@/assets/theme-wall.jpg"
import { canvas } from "@/deck/canvas"
import type { Screen } from "@/deck/slides/canvas-scale-widget"
import { CanvasScaleCalculator } from "@/deck/slides/canvas-scale-widget"
import { transitionSlides } from "@/deck/transition-slides"
import "server-only"

import type { SlideDefinition } from "@thebuilder/deckard-core"
import { discoverSlides } from "@thebuilder/deckard-core/discovery"

// Eager: every module is in the bundle either way. The glob only saves the imports.
const discoveredSlides = discoverSlides(
  import.meta.glob("./slides/**/*.slide.tsx", { eager: true }),
  { sort: "order" }
)

async function readPackageVersions() {
  const manifest = JSON.parse(
    await readFile(path.join(process.cwd(), "package.json"), "utf8")
  ) as Record<"dependencies" | "devDependencies", Record<string, string>>
  const versions = { ...manifest.dependencies, ...manifest.devDependencies }

  return ["next", "react", "tailwindcss", "typescript"].map((name) => ({
    cells: [name, versions[name].replace("^", "")],
  }))
}

async function ServerDataSlide() {
  const rows = await readPackageVersions()

  return (
    <OpenContentSlide
      description="The body is an async Server Component. It read these versions from package.json during the build."
      title="A slide can load its own data"
    >
      <DataTable
        columns={[{ label: "Package" }, { label: "Version", numeric: true }]}
        rows={rows}
      />
    </OpenContentSlide>
  )
}

// The parts of the talk, by the slide each one opens on.
const sections = [
  { slug: "anatomy", title: "What a slide is made of" },
  { slug: "blocks", title: "Blocks" },
  { slug: "canvas", title: "The canvas, and media on it" },
  { slug: "authoring", title: "Writing the deck" },
  { slug: "themes", title: "Themes" },
  { slug: "shipping", title: "Checking a deck before you present it" },
]

function ContentsSlide() {
  return (
    <OpenContentSlide title="Contents">
      <ContentsList
        items={sections.map(({ slug, title }) => ({
          folio: String(slides.findIndex((slide) => slide.slug === slug) + 1),
          title,
        }))}
      />
    </OpenContentSlide>
  )
}

const screens: Screen[] = [
  { height: 900, id: "laptop", label: "Laptop 1440x900", width: 1440 },
  { height: 1080, id: "projector", label: "Projector 1920x1080", width: 1920 },
  { height: 1440, id: "ultrawide", label: "Ultrawide 3440x1440", width: 3440 },
  { height: 768, id: "tablet", label: "Tablet 1024x768", width: 1024 },
  { height: 844, id: "phone", label: "Phone 390x844", width: 390 },
]

export const slides: SlideDefinition[] = [
  {
    slug: "intro",
    title: "Deckard",
    notes:
      "This deck is built with Deckard. Every layout in it is a component in app/slides/blocks, and the talk is a TypeScript array.",
    body: (
      <HeroSlide
        title="Write your slides in React"
        description="Deckard runs your talk as a Next.js app. Press the right arrow key, or swipe, to start."
      />
    ),
    background: "hero",
  },
  {
    slug: "contents",
    title: "Contents",
    notes:
      "The number on the right is the slide each part starts on, for anyone who wants to skip ahead with Cmd/Ctrl + K.",
    body: <ContentsSlide />,
  },
  {
    slug: "premise",
    title: "The premise",
    notes:
      "Say it once, then move on to the anatomy slide, which shows the files.",
    body: (
      <StatementSlide statement="Layouts live in components. The talk lives in one TypeScript file." />
    ),
    background: "accent",
  },
  {
    slug: "anatomy",
    title: "Anatomy",
    notes:
      "Point at each column and say what you would edit there. The themes package is @thebuilder/deckard-themes in full.",
    body: (
      <OpenContentSlide
        title="A slide is metadata plus a body"
        description="The slide entry, the block it renders, and the theme."
      >
        <ColumnGrid
          items={[
            {
              text: "The slide's title, notes, steps, and frame. Reorder the array to reorder the talk.",
              title: "deck/slides.tsx",
            },
            {
              text: "The layouts a body can use. They are files in your app, and your own markup works too.",
              title: "app/slides/blocks",
            },
            {
              text: "Type, color, spacing, and backgrounds, in one stylesheet per theme.",
              title: "deckard-themes",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "capabilities",
    title: "The runtime",
    body: (
      <OpenContentSlide title="Included in every deck">
        <FeatureGrid
          items={[
            {
              description:
                "Move with the arrow keys, a clicker, or a swipe. Press P for the presenter window.",
              title: "Presenting",
            },
            {
              description:
                "Reveal points one at a time. Hidden content keeps its space, so the slide does not shift.",
              title: "Step reveals",
            },
            {
              description:
                "deckard export pdf writes one page per slide from the same routes the browser shows.",
              title: "Export",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "presenter",
    title: "Presenter view",
    notes: `Press P here, drag the window to the second screen, and use the arrow keys so the room sees the two stay in sync.

With a single screen, describe it instead.`,
    body: (
      <OpenContentSlide title="Your notes and the next slide, in a second window">
        <BulletList
          items={[
            <>
              Press <code>P</code> to open it. Both windows stay on the same
              slide and step, whichever one you use.
            </>,
            "Notes sit beside a timer and a clock. Set the text size from the window.",
            "The next slide is rendered live, with its video paused.",
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "blocks",
    title: "Blocks",
    body: <MinimalBreakerSlide title="Blocks" />,
    background: "breaker",
  },
  {
    slug: "navigation",
    title: "Navigation",
    notes: "Demonstrate each one as you read it.",
    body: (
      <OpenContentSlide title="Moving through a deck">
        <BulletList
          items={[
            <>
              <code>Arrow Left</code> and <code>Arrow Right</code> go back and
              forward one step, then one slide
            </>,
            <>
              <code>Page Up</code> and <code>Page Down</code> do the same, so a
              presentation clicker works
            </>,
            <>
              <code>O</code> shows every slide in a grid, and{" "}
              <code>Cmd/Ctrl + K</code> finds one by its title
            </>,
            <>
              A click outside a control goes forward, and a swipe goes either
              way on a touch screen
            </>,
          ]}
        />
      </OpenContentSlide>
    ),
  },
  ...transitionSlides,
  {
    slug: "one-surface",
    title: "One surface",
    notes:
      "Bordered cards inside a bordered panel are hard to read from the back of a room. The accent card is the layout most slides want.",
    body: (
      <OpenContentSlide
        title="One surface per slide"
        description="Choose the layout by whether the body already draws a frame."
      >
        <CardGrid
          columns={2}
          items={[
            {
              description:
                "Puts a panel around a body with no frame of its own, such as a paragraph.",
              title: "ContentSlideCard",
            },
            {
              description:
                "Leaves the slide open around a body that draws its own rules, such as a list, a table, or figures.",
              title: "OpenContentSlide",
              accent: true,
            },
            {
              description:
                "Shows no heading and gives one block the whole frame: code, one image, three figures.",
              title: "FocusSlide",
            },
            {
              description:
                "In development, names the layout to use when a framed block sits inside a panel.",
              title: "Console warning",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "content-card",
    title: "A framed explanation",
    body: (
      <ContentSlideCard description="ContentSlideCard puts a heading above a panel.">
        <p>
          Use it for a definition, a short paragraph, or a list with no rules of
          its own. This text sits in the panel at the theme's body size.
        </p>
      </ContentSlideCard>
    ),
  },
  {
    slug: "canvas",
    title: "The canvas",
    body: (
      <BreakerSlide
        title="The canvas"
        description="Each slide sets its own layout, header, footer, and background."
      />
    ),
    background: "breaker",
  },
  {
    slug: "fixed-canvas",
    title: "Fixed canvas",
    notes: `Slow down here, because the rest of the talk depends on it.

You give up responsive layout inside a slide. In return, line breaks are the same on every screen.

If someone asks about phones: a phone shows this slide scaled down. The next slide demonstrates it.`,
    body: (
      <OpenContentSlide
        title={`Every slide is ${canvas.width} by ${canvas.height}`}
        description="The deck scales that rectangle to fit the window and centers it."
      >
        <BulletList
          items={[
            <>
              Size things with <code>h-full</code>, percentages, or pixels.{" "}
              <code>vh</code> and <code>sm:</code> follow the browser window, so
              avoid them.
            </>,
            <>
              The default layout leaves room for the header and footer.{" "}
              <code>layout: "fullscreen"</code> gives the slide the whole
              canvas.
            </>,
            <>
              Content that does not fit is clipped. It is never shrunk to fit.
            </>,
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "scale",
    title: "Scaling",
    notes: `Click through the screens. The ultrawide preset shows letterbox bars at the sides, not a wider slide.

Then point at the heading size. The same heading is a different number of real pixels on every screen, which is why theme sizes look large in the code.`,
    body: (
      <OpenContentSlide
        title="How the canvas scales"
        description="Choose a screen to see the size it is shown at."
      >
        <CanvasScaleCalculator
          canvasHeight={canvas.height}
          canvasWidth={canvas.width}
          screens={screens}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "clipping",
    title: "Clipping",
    notes: `Step through the three points.

The outline appears only in development. The command runs the same measurement, so it can fail a build.

On the last one, say why the advice is to cut: smaller type is unreadable from the back row.`,
    body: (
      <OpenContentSlide title="Catching clipped slides">
        <RevealList
          items={[
            {
              description:
                "An amber outline appears around the slide, and the console says how many pixels are lost.",
              title: "While you write",
            },
            {
              description: (
                <>
                  <code>deckard check-overflow</code> takes the same measurement
                  and fails, naming every slide that loses content.
                </>
              ),
              title: "In CI",
            },
            {
              accent: true,
              description: (
                <>
                  Cut a sentence, or wrap the part that has to scroll in{" "}
                  <code>SlideScrollArea</code>.
                </>
              ),
              title: "The fix",
            },
          ]}
        />
      </OpenContentSlide>
    ),
    stepCount: 3,
  },
  {
    slug: "image",
    title: "An image and its context",
    notes:
      "Copy on the left, the shot on the right, caption under it. It uses the default layout, so the gutters stay.",
    body: (
      <ImageShowcaseSlide
        image={{
          src: presenterWindowImage,
          alt: "The presenter window, with the current slide, its notes, a timer, and a preview of the next step",
          caption: "The presenter window, opened with P.",
          fit: "contain",
        }}
      >
        <SlideHeading
          title="Text beside an image"
          description="ImageShowcaseSlide keeps both inside the slide's margins, with the caption under the image."
        />
      </ImageShowcaseSlide>
    ),
    background: "grid",
  },
  {
    slug: "two-up",
    title: "Two images",
    notes: "Two frames, two captions, one row. Use it to compare.",
    body: (
      <MediaPair
        items={[
          {
            alt: "A slide filling the browser window, with the deck controls in the corner",
            caption: "What the audience sees",
            fit: "contain",
            src: deckViewImage,
          },
          {
            alt: "The presenter window, showing notes, a timer, and the next slide",
            caption: "What the presenter sees",
            fit: "contain",
            src: presenterWindowImage,
          },
        ]}
      />
    ),
  },
  {
    slug: "gallery",
    title: "Gallery",
    notes: "The column count is a prop, and another image is another entry.",
    body: (
      <MediaGallery
        columns={3}
        items={[
          {
            alt: "A slide filling the browser window",
            caption: "The deck",
            fit: "contain",
            src: deckViewImage,
          },
          {
            alt: "The presenter window",
            caption: "The presenter window",
            fit: "contain",
            src: presenterWindowImage,
          },
          {
            alt: "Slides from one deck in every built-in theme, tiled edge to edge",
            caption: "The built-in themes",
            src: themeWallImage,
          },
        ]}
      />
    ),
  },
  {
    slug: "fullscreen",
    title: "Fullscreen",
    body: (
      <FullscreenMediaSlide
        variant="background"
        overlay="strong"
        media={{
          kind: "image",
          src: themeWallImage,
          alt: "Slides from one deck in every built-in theme, tiled edge to edge",
          placeholder: "blur",
          priority: true,
        }}
      >
        <h1 className="font-semibold tracking-tight text-balance text-[length:var(--slide-heading-size)] text-[var(--slide-media-foreground)]">
          An image can fill the whole canvas
        </h1>
      </FullscreenMediaSlide>
    ),
    layout: "fullscreen",
    header: "hidden",
    footer: "hidden",
    background: "none",
  },
  {
    slug: "authoring",
    title: "The slide array",
    notes: `Read the entries out. The first has a title and a body, and the second adds three reveal steps.

Point at the last line. The spread adds every file in deck/slides, which the next few slides come from.`,
    body: (
      <FocusSlide caption="deck/slides.tsx">
        <CodeBlock
          code={`export const slides: SlideDefinition[] = [
  {
    title: "What it costs",
    body: (
      <OpenContentSlide>
        <FeatureGrid items={tiers} />
      </OpenContentSlide>
    ),
  },
  { title: "Rollout", stepCount: 3, body: <RolloutSlide /> },
  ...discoveredSlides,
]`}
          language="typescript"
        />
      </FocusSlide>
    ),
  },
  {
    slug: "code-notes",
    title: "Code and notes",
    notes:
      "Read the notes, not the code. The code is there so the room can see the shape while you talk about what it means.",
    body: (
      <CodeSplitSlide
        notes={[
          "Reorder the array and the list reorders.",
          "The folio is any string. This deck looks up the slide number instead of typing it.",
        ]}
      >
        <CodeBlock
          code={`<ContentsList
  items={[
    { title: "What a slide is", folio: "4" },
    { title: "Blocks", folio: "7" },
    { title: "Media", folio: "11" },
    { title: "Themes", folio: "26" },
  ]}
/>`}
          language="tsx"
        />
      </CodeSplitSlide>
    ),
  },
  {
    slug: "server-data",
    title: "Server data",
    notes:
      "The table is read from this app's package.json when the slide prerenders, so the browser gets finished HTML.",
    body: <ServerDataSlide />,
  },
  ...discoveredSlides,
  {
    slug: "themes",
    title: "Themes",
    body: (
      <HeroCenteredSlide
        title="Themes"
        description="Change one import to switch."
      />
    ),
  },
  {
    slug: "theme-contract",
    title: "What a theme controls",
    body: (
      <ProseSlide
        paragraphs={[
          "A theme is one stylesheet scoped to the slide canvas. It sets the type scale, the frame padding, the surfaces, and the backgrounds.",
          "A block marks its parts with data attributes, such as data-slide-title and data-slide-card. A theme styles those parts, so either one can change without the other.",
        ]}
        support={[
          "Tokens hold a size, a color, or a shadow.",
          "Parts are the attributes a theme can style.",
        ]}
        title="What a theme controls"
      />
    ),
  },
  {
    slug: "theme-table",
    title: "Built-in themes",
    notes: "To switch, change the import in deck/deck.ts.",
    body: (
      <OpenContentSlide
        title="Same deck, another stylesheet"
        description="A sample of the built-in themes. The highlighted row is the one deck.ts names."
      >
        <DataTable
          columns={[
            { label: "Theme" },
            { label: "Display face" },
            { label: "Body face" },
            { label: "Corner radius", numeric: true },
          ]}
          rows={[
            { cells: ["ledger", "Source Serif 4", "Public Sans", "0"] },
            {
              cells: [
                "meridian",
                "Schibsted Grotesk",
                "Schibsted Grotesk",
                "10",
              ],
              highlight: true,
            },
            { cells: ["nexus", "Orbitron", "IBM Plex Sans", "2"] },
            { cells: ["phosphor", "JetBrains Mono", "JetBrains Mono", "0"] },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "quote",
    title: "A quote",
    body: (
      <QuoteSlide
        attribution="Blaise Pascal"
        quote="I made this letter longer only because I did not have the time to make it shorter."
        source="Provincial Letters, 1657, translated"
      />
    ),
  },
  {
    slug: "shipping",
    title: "Shipping",
    body: <MinimalBreakerSlide title="Checking a deck before you present it" />,
    background: "breaker",
  },
  {
    slug: "roadmap",
    title: "Releases",
    notes: "The filled markers have shipped. The last one has no date yet.",
    body: (
      <OpenContentSlide title="Releases so far" description="1.0 is next.">
        <Timeline
          items={[
            {
              date: "Early Sep 2026",
              detail: "The canvas, the blocks, the themes, and the CLI on npm.",
              done: true,
              label: "0.1",
            },
            {
              date: "Late Sep 2026",
              detail: "Share cards for every slide, and docs with a live deck.",
              done: true,
              label: "0.2",
            },
            {
              date: "Oct 2026",
              detail:
                "Swipe on touch screens, and a presenter window that drives the deck.",
              done: true,
              label: "0.2.6",
            },
            {
              date: "Next",
              detail: "A stable API. Until then, minor versions can change it.",
              label: "1.0",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    slug: "checks",
    title: "The checks",
    notes:
      "Point at the failure in the middle: a slide lost content, one sentence was cut, and the second run passed.",
    body: (
      <FocusSlide caption="The checks for one talk, on the morning it was given.">
        <LogList
          items={[
            {
              message: "deckard validate",
              status: "pass",
              time: "09:14",
              tone: "ok",
            },
            {
              message:
                "deckard check-overflow: 1 slide runs 34px into the footer",
              status: "fail",
              time: "09:15",
              tone: "alert",
            },
            {
              message: "cut the last sentence on that slide",
              status: "edit",
              time: "09:17",
              tone: "note",
            },
            {
              message: "deckard check-overflow",
              status: "pass",
              time: "09:18",
              tone: "ok",
            },
            {
              message: "deckard export pdf: out/slides.pdf",
              status: "done",
              time: "09:20",
              tone: "ok",
            },
          ]}
        />
      </FocusSlide>
    ),
  },
  {
    slug: "start",
    title: "Start",
    notes: "Leave this up while people write the command down.",
    body: (
      <HeroSplitSlide
        title="Start your own deck"
        description="The command writes a Next.js app with a sample deck and the blocks as source."
        rail={[
          {
            detail: "npx @thebuilder/deckard-cli init my-talk",
            term: "Install",
          },
          { detail: "deckard.thebuilder.dk", term: "Docs" },
          { detail: "thebuilder/deckard on GitHub", term: "Source" },
        ]}
      />
    ),
    background: "closing",
  },
]
