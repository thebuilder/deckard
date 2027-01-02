# AGENTS Guidelines

Deckard is a React presentation framework for fixed-canvas slides with reusable
blocks, presenter tooling, and themes. It runs on Next.js and is a
pnpm workspace driven by Turborepo.

This file describes work inside this repository, where the deck is
`apps/playground`. Someone building a real presentation does not clone this
repo: they own a Next.js app with `@thebuilder/deckard-core` as a dependency and their
blocks copied in by `deckard add blocks`. The same authoring rules apply
there, against their own `deck/` directory.

- `packages/core` is `@thebuilder/deckard-core`, the deck contract and the slideshow
  runtime. It compiles to `dist/` with `tsc`, and apps consume the build. Turbo
  builds it before an app builds, and `pnpm dev` runs its `tsc --watch`
  alongside the app.
  Its CSS is `packages/core/styles.css`, which holds the tokens and the canvas
  and imports the files in `packages/core/styles/`. None of it needs Tailwind:
  `reset.css` carries the browser defaults the rest starts from, and Tailwind
  styles only what a deck writes itself. Runtime components carry `data-deck-*`
  and `data-slide-*` attributes, and a browser test can import `styles.css` and
  read the computed style.
  The plain look of every block part is `styles/blocks.css`, in
  `@layer base`. Blocks carry no classes, a theme restyles the parts from
  `@layer components`, and a class on one slide wins over both. `colors.css`
  holds the page colors around the slide, `shell.css` the deck controls and
  their buttons, `overview.css` and `presenter.css` those two pages, and
  `popups.css` the `Cmd/Ctrl + K` list and the tooltips. Those two, the letter
  shortcuts, and the presenter's resizable panels are UI SDK. The list, the tooltips, and the
  presenter window each load in a chunk of their own, after the slide, because
  every route shares one module. `@ui-sdk/react` and `@ui-sdk/core` are pinned to
  one exact version while they are in beta: move both together and run the
  browser tests.
- `apps/playground` is the deck: the reference presentation and the app every
  visual check runs against. It exercises every feature, so it is a test surface
  rather than a template. It imports its theme from `@thebuilder/deckard-themes`, so a
  theme swap is one line in `deck/deck.ts`.
- `apps/docs` is the documentation site.
- `packages/themes` is `@thebuilder/deckard-themes`, the built-in deck themes. Each one is a
  `theme.css`, an `index.ts` exporting one `SlideTheme`, and a `THEME.md`, plus a
  generated `card-colors.ts` holding the share card colors in hex. After a
  palette change run `pnpm --filter @thebuilder/deckard-themes generate:cards`;
  the package test fails while a generated file is stale. The palette parser in
  `scripts/theme-palette.ts` is also what the docs theme gallery reads, by
  relative path. That reach across packages is for build tooling only, so the
  file keeps no relative imports of its own; runtime code still goes through
  the package exports. Each typeface is one `fonts/<name>.css` beside its files,
  which a theme imports. The package compiles to `dist/` with `tsc` and `scripts/copy-theme-assets.ts` carries the
  stylesheets and the documents across. `pnpm dev` runs `scripts/dev.ts`, which
  copies once, watches the stylesheets and the documents, and spawns
  `tsc --watch` as its child. One node process owns both halves so one signal
  ends both; a shell `a & b` leaves the asset watcher writing into a `dist`
  nothing is compiling.
- `packages/cli` is `@thebuilder/deckard-cli`, the one public binary: `deckard init`,
  `validate`, `doctor`, `check-overflow`, `screenshots`, `contact-sheet`,
  `export pdf`, `add`, and `eject`. It compiles to `dist/` with `tsc` and treats
  the current working directory as the deck. `packages/cli/template` is what
  `init` writes, and it is build output: gitignored, rebuilt by
  `scripts/sync-template.ts` on every CLI build and again on `prepack`. The
  hand-authored half is `packages/cli/template-src`; the blocks, the pinned
  dependency versions, and the package manager pins are copied in from the
  playground and the root `package.json`. Edit `template-src` or the playground,
  never `template`.
- `tools/package-smoke` packs the three packages and installs them in a scratch
  app that sets no colors of its own and has no Tailwind. It runs `deckard add blocks`, edits a
  block, builds the app, and then moves its code under `src/`.
- `tools/cli-smoke` installs the packed CLI outside the workspace and runs
  `deckard init` through it, once under pnpm and once under npm, then builds,
  validates, and screenshots what it generated. It also ejects the theme,
  asserts the copied files land non-empty and that `deck/deck.ts` repoints at
  them, typechecks against the copy, and switches back with `deckard add theme`.
  That is where `eject` is proved, so no deck in this repository has to carry an
  ejected theme to cover it.

## Scripts

All of these run from the root.

| Command                    | What it does                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| `pnpm dev`                 | playground on :3000                                                                            |
| `pnpm build`               | builds every app                                                                               |
| `pnpm typecheck`           | `tsc` across the workspace                                                                     |
| `pnpm test`                | vitest, node and browser projects                                                              |
| `pnpm lint`                | ultracite fix, warnings are errors                                                             |
| `pnpm analyze`             | fallow dead code, duplication, health                                                          |
| `pnpm cli:build`           | builds `@thebuilder/deckard-core`, `@thebuilder/deckard-themes`, and `@thebuilder/deckard-cli` |
| `pnpm deck:validate`       | deck resolves, theme and deck styles name real tokens and values                               |
| `pnpm deck:doctor`         | node, package resolution, stylesheet import, deck, routes                                      |
| `pnpm deck:check-overflow` | fails listing slides that lose content to the canvas edge, the chrome, or a clipped box        |
| `pnpm deck:check-themes`   | the same check for every built-in theme, on both of the playground's decks                     |
| `pnpm deck:screenshots`    | one PNG per slide at canvas size, `--light` for light mode, `--sheet` for the grid too         |
| `pnpm deck:contact-sheet`  | every screenshot in one grid image for review                                                  |
| `pnpm export:pdf`          | one PDF page per slide at canvas size                                                          |
| `pnpm smoke:package`       | packs the packages, runs `deckard add blocks` in a scratch app, and builds it                  |
| `pnpm smoke:cli`           | `deckard init` from the packed CLI on pnpm and npm, then build, validate, shoot it             |

`deck:validate` takes about a second. Run it after any structural change: a new
slug, a moved slide module, a theme edit. Run
`deck:check-overflow` after changing slide content, `deck:check-themes` after
changing a theme or a block, and read a fresh `deck:contact-sheet` before calling
a deck done.

`deck:check-overflow` and the amber ring `next dev` draws share one measurement,
`measureSlideLayout` in `packages/core/src/lib/slide-layout.ts`, exported as
`@thebuilder/deckard-core/layout`. It reads the canvas edge, the header and footer bands,
and any box inside the frame that hides its own overflow. The CLI evaluates it in
the page from the deck's own installed `@thebuilder/deckard-core`, so the gate and the
warning are literally the same code. Keep it in one place: a second copy is how
the two start disagreeing.

## Authoring slides

Read `.claude/skills/slide-authoring/SKILL.md` first. It covers the blocks, when
a slide earns its own file, the Server Component boundary, canvas sizing, tokens,
metadata, and discovery ordering.

Read `packages/themes/src/meridian/THEME.md` before changing a color or a
size token in the default theme. Every theme carries its own.

Keep deck-specific content out of `packages/core`. Colors, sizes, backgrounds,
and copy belong to the deck that owns them. If a component names the deck, a
color, or a slide, it is deck content.

A presentation built on Deckard is a plain Next.js app: `app/`, `components/`,
`deck/`, `public/`, `package.json`, plus one `@import "@thebuilder/deckard-core/styles.css"`
and one theme imported from `@thebuilder/deckard-themes`.
No `transpilePackages`, no Tailwind `@source`. `init` sets Tailwind up for the
deck's own classes, and a deck can leave it out. Nothing about the workspace layout leaks into the app someone generates from the framework. `deckard init`
is what generates it, so a change to that shape belongs in
`packages/cli/template-src` and has to survive `pnpm smoke:cli`.

## Where things live

- Slide definitions: `apps/playground/deck/slides.tsx`, with file-per-slide
  modules in `apps/playground/deck/slides/*.slide.tsx` that one eager
  `import.meta.glob` discovers. The exported array always defines deck order,
  and `resolveSlides` never sorts.
- Deck config: `apps/playground/deck/deck.ts`, wrapped in `defineDeck`.
- Slide model, id resolution, validation: `packages/core/src/deck/*`. A slide
  id is its `slug` or its 1-based position, matched exactly, so a slugged slide
  has no numeric URL. Numeric slugs are rejected.
- Authoring blocks: `apps/playground/app/slides/blocks/`, one file per family.
  Their look is `packages/core/styles/blocks.css`.
- Chrome and shell behavior: `packages/core/src/components/slide/slide-shell.tsx`.
- The fixed canvas: `slide-viewport.tsx` fits and centers it,
  `slide-canvas.tsx` is the 1920x1080 coordinate space, and the size comes from
  `deck.ts` through `packages/core/src/deck/canvas.ts`.
- The themes: `packages/themes/src/<name>/`, each a `theme.css`, an
  `index.ts` exporting one `SlideTheme`, and a `THEME.md`. `SlideCanvas` puts
  the theme class on the canvas, so the theme reaches the slide and nothing
  else. `deck:check-overflow` measures the one theme `deck.ts` names.
  `deck:check-themes` measures all of them, through the playground's theme
  switch, and CI runs it.
- Color mode: `packages/core/src/components/color-mode-provider.tsx`. It is
  light and dark only. The deck theme is static config and never switches at
  runtime.
- Deck tooling: `packages/cli/src/commands/`, with the shared build, server, and
  canvas harness in `packages/cli/src/deck/preview.ts`.

## The package boundary

- Apps import the runtime through the package exports only: `@thebuilder/deckard-core`, `/components`, `/code-block`, `/discovery`, `/layout`, `/next`, `/share-card`, `/slide-from-module`, `/styles.css`, and `@thebuilder/deckard-themes` for the presets. Never a deep path into `packages/core/src` or `packages/themes/src`.
- The runtime depends on the token contract, never on a preset. Presets live in `@thebuilder/deckard-themes`, a theme is data the deck chooses, and `packages/core` must not reference it: the dependency runs one way, `@thebuilder/deckard-themes` takes `SlideTheme` from `@thebuilder/deckard-core` as a type-only import and names it a peer, so nothing crosses at runtime. A theme's stylesheet is copied into `dist` next to its compiled module by `scripts/copy-theme-assets.ts`, which is why importing the module carries its CSS.
- New runtime code goes in `packages/core` and gets an export. New deck content goes in `apps/playground`. If a component names the deck, a color, or a slide, it is deck content.
- A new export means adding it to the matching index file, and a new subpath means adding it to the `exports` map in `packages/core/package.json`, where every entry points at `dist`. `packages/core/src/index.ts` and `src/components/index.ts` are the only barrels, and biome allows barrels only there.
- Route files belong to `@thebuilder/deckard-core/next`. An app's `app/slides/[id]/page.tsx`, `app/presenter/page.tsx`, `app/overview/page.tsx`, `app/sitemap.ts`, and `app/page.tsx` are re-exports of `createSlideRoute`, `createPresenterPage`, `createOverviewPage`, `createDeckSitemap`, and `createFirstSlideRedirect`. `app/slides/[id]/opengraph-image.tsx` re-exports `createSlideShareCard` from `@thebuilder/deckard-core/share-card`, an entry of its own because `next/og` loads a WebAssembly renderer. The share card route is optional, so `deckard doctor` does not require it. Every absolute URL a deck publishes, the sitemap and the `metadataBase` in the root layout and the slide route, comes from `deckSiteUrl()` in `@thebuilder/deckard-core`. `apps/playground` is the one exception: its two decks, `/slides` and `/example`, render the slide page and the overview themselves so the theme picker can hand the canvas another built-in, and still take `generateMetadata` and `generateStaticParams` from `createSlideRoute`. The switch is in `apps/playground/components/theme-switch/`, and `deckard init` writes the re-export. A slide URL takes `?theme=<id>` and `?mode=light|dark`, and a page that frames the deck hides the in-deck picker and can post `{ type: "deckard:view", theme, mode }` to it, which is how the docs site drives its embedded decks.
- The slide route is static. Nothing in it may read the request: `presenterPreview` and `step` are read on the client, so the whole deck prerenders.
- Nothing heavy or async belongs in the components barrel. `CodeBlock` sits behind its own entry point because shiki loads WebAssembly, and a discovered slide module that reaches it through the barrel would throw.
- Adding a dependency to the runtime means adding it to `packages/core/package.json`, not the app's. `pnpm smoke:package` catches the ones that only work because the workspace hoisted them.
- The CLI ships no browser and no PDF writer. `playwright` and `pdf-lib` are optional peers of `@thebuilder/deckard-cli`, dev dependencies of every deck (`init` writes them, pinned from the playground through `template/versions.json`), and `packages/cli/src/deck/tooling.ts` loads them from the deck at run time. Anything else that heavy goes the same way, so `npx @thebuilder/deckard-cli init` stays a small download. `pnpm smoke:cli` asserts the packed CLI carries neither.
- Each of the three packages has a `prepack` that builds only itself: `tsc` for core, `tsc` plus the asset copy for themes, the template sync for the CLI. A package cannot build its dependencies, so ordering the three is `pnpm release:pack`'s job. That command cleans every `dist`, the CLI template, and the build info beside them, builds the three through turbo with `--force`, packs them into `dist-tarballs/`, checks each tarball carries what an installer needs, and runs the CLI smoke against those exact files. With `--version <x.y.z>` it first sets that version on the three packages through `tools/release-version/run.ts`, and the tarball check fails unless each tarball carries it. It is the release path, so it is the one CI runs. `.github/workflows/release.yml` runs it again when a GitHub release tagged `v<x.y.z>` is published, passing the tag's version, publishes the three tarballs to npm through trusted publishing, waiting after each one until npm serves its tarball, and then commits that version to `main` when the tag is on it and the version moves `main` forward. A tag pushed without a release publishes nothing. To retry a failed release, run the workflow by hand with the tag. Nobody bumps a `package.json` version by hand.

## Change discipline

- Favor small, composable components over large slide bodies.
- One surface per slide. A slide is a framed panel with flat content inside it,
  or an open frame holding content that carries its own surface, never a
  bordered panel full of bordered cards. It is a convention, not CSS: the panel
  in `ContentSlideCard` always paints its card, so a framed block inside it
  frames a frame and looks like it. A block that paints a border or a background
  carries `data-slide-surface`, the panel carries `data-slide-panel`, and the
  panel warns in development when it finds one inside itself, naming
  `OpenContentSlide` and `FocusSlide`. The markers are how the mistake gets
  named, not how it gets fixed.
- Update the README when you add a slide model field or change its behavior.
- Run `pnpm typecheck && pnpm lint && pnpm test` after structural changes, plus
  `pnpm deck:validate`, and `pnpm smoke:package` after touching the package
  exports or its dependencies.
- Read the Next.js docs for the pinned version in `node_modules/next/dist/docs/`
  before writing App Router code. The APIs move fast, and `next dev` is
  configured not to inject its own agent-rules block into this file
  (`agentRules: false` in each app's `next.config.ts`, with
  `experimental.agentUpgrade: false` for its upgrade reminders).

## Writing

These rules cover prose: docs pages, `THEME.md`, README,
slide copy, and CLI output. They exist because a review found the same habits
across all of them.

**State the behaviour, the consequence, and the next action. Give the rationale
only where it changes what the reader does.** A reader deciding between two
options needs the tradeoff. A reader who has already decided does not need the
argument for the decision.

- Write for one audience per page. A landing page sells, a guide gets a task
  done, a reference documents the whole contract. Do not mix them.
- Do not defend the design. Explaining that a choice was intentional persuades
  nobody and reads as an argument with an imagined critic. Cut every "on
  purpose", "deliberately", "that is the whole idea", "that is the point",
  "nothing else", "the entire brief", and "never" that is carrying that job.
- Do not claim what you cannot demonstrate. "Cannot drift" is a guarantee; "uses
  the same canvas and the same routes" is the fact behind it. Ship the fact.
- Let a demo prove itself. Do not tell the reader the live preview is really
  live.
- Say what a thing is for, not what it is not. "Use `FocusSlide` when the block
  is the whole slide" beats a paragraph on why it is not a prop on another
  component.
- History belongs in the GitHub release notes. A deprecated field's entry says
  `"counter" is a deprecated alias for "visible"`, not the story of the rename.
- No em dashes. Commas or hyphens.
- No "powerful", "seamless", "simply", "just", "elegant", "blazing", or
  "out of the box".

Reference entries carry, in this order: import path, signature, props or
arguments with types and defaults, return value, behaviour, errors, an example,
and related APIs. A sentence of description is not a reference entry.

Generated behaviour has one source of truth. Before documenting what a command
writes or what a package requires, read the code that does it. Three separate
contradictions between the README, the quickstart, and the CLI reference reached
the deployed site because each was written from memory.

**Do not type a number that already exists in code.** Counts and measurements
drift the moment anything changes, and every one of them has: the deck slide
count, the block family count, a theme's footer space,
the node floor, a token default. Each was correct when written.

- Counts. Write "every built-in theme", not "six themes"; "every block file",
  not "seven block files". A count earns its place only when the number itself is
  the point, and then it comes from the source.
- Concrete values from a theme. A reader who needs phosphor's footer space reads
  `phosphor/theme.css`. Prose that repeats it is a second copy that nothing
  checks.
- The core token defaults are a contract, so the reference does list them, and
  that table is generated from `packages/core/styles.css` rather than typed.

Where a number has to appear in prose and cannot be generated, cite where it
comes from so the next person can check it in one step.
