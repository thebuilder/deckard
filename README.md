# Deckard

A Next.js slide framework for you and your coding agent. Your components run on
the slide, so you can demo without switching tabs.

A deck is a Next.js app, and a slide is a React component. A chart, a live demo,
a form, or an awaited database query goes on a slide the same way it goes on a
page.

Deckard adds what a presentation needs: a fixed 1920x1080 canvas that looks the
same on a laptop, a projector, and in the exported PDF, keyboard and swipe
navigation, step reveals, an overview of every slide, a presenter window with your notes,
and themes you can edit.

![A slide from the reference deck](assets/deck.png)

![The presenter window](assets/presenter.png)

## Start a deck

```bash
npx @thebuilder/deckard-cli init my-talk
cd my-talk
npm run dev
```

That writes a Next.js app, installs it, commits it, and typechecks it. The
slides are in `deck/slides.tsx`.

`init` takes `--theme <name>` for any theme in the
[gallery](https://deckard.thebuilder.dk/themes) and `--empty` to skip the sample
deck. The CLI installs into the deck, so run its other commands from there with
`npx deckard <command>`, or through scripts such as `npm run deck:validate`.

### With a coding agent

Paste this into Claude Code, Cursor, or Codex:

```text
Run npx @thebuilder/deckard-cli init my-talk, read its AGENTS.md, then ask me about the talk.
```

`init` writes the `AGENTS.md` with the rules for a slide and the checks to run.
The [agent guide](https://deckard.thebuilder.dk/guides/agents) has the rest.

## What a deck looks like

```tsx
// deck/slides.tsx
export const slides: SlideDefinition[] = [
  {
    slug: "intro",
    title: "What we shipped",
    notes: "Start with the outage. Everyone remembers it.",
    body: <HeroSlide />,
  },
  {
    title: "Adoption",
    body: <AdoptionChart />,
  },
]
```

Only `body` is required. The fourth slide is served at `/slides/4` unless you
give it a `slug`. A slide that outgrows the array moves to
`deck/slides/<name>.slide.tsx`, and discovery adds it to the array.

`transition: "fade"` or `"push"` on a slide, or on the whole deck in `deck.ts`,
sets how the deck moves onto it. The default is a cut.

## The packages

| Package                      | What it holds                                                                            |
| ---------------------------- | ---------------------------------------------------------------------------------------- |
| `@thebuilder/deckard-core`   | the deck contract, the canvas, the shell, navigation, presenter mode, the route adapters |
| `@thebuilder/deckard-themes` | the built-in themes, ejected into your repo when you want to edit one                    |
| `@thebuilder/deckard-cli`    | the `deckard` binary: scaffold, validate, screenshot, export                             |

`deck/deck.ts` imports the theme. To switch themes, change the import or run
`deckard add theme phosphor`. To set your own accent color or show less of a
theme's artwork, wrap it: `customizeTheme(phosphor, { accent: "#0b5fff", art: "quiet" })`.
To edit one, run `deckard eject theme`, which
copies its source into `deck/theme/`.

Built-in themes ship their fonts, subset and self-hosted, under the SIL Open
Font License.

Slide blocks are copied into the deck as source, so you can edit the layouts.

## Documentation

The docs site is [deckard.thebuilder.dk](https://deckard.thebuilder.dk), built from
`apps/docs`. To run it locally:

```bash
pnpm --filter docs dev
```

Coding agents working on this repository should start from `AGENTS.md` and
`.claude/skills/slide-authoring/SKILL.md`.

## Working on Deckard

A pnpm workspace on Turborepo. Node 20.19 or newer in the 20 line, or 22.12 or newer,
which is what `deckard doctor` checks. CI runs Node 24.

| Path                                               | What it is                                                             |
| -------------------------------------------------- | ---------------------------------------------------------------------- |
| `packages/core`, `packages/themes`, `packages/cli` | the published packages                                                 |
| `apps/playground`                                  | the reference deck, which exercises every feature                      |
| `apps/docs`                                        | the documentation site                                                 |
| `tools/*`                                          | smoke tests that pack the packages and build scratch apps against them |

```bash
pnpm install
pnpm dev                 # the playground on :3000
pnpm --filter docs dev   # the docs on :3001
```

Then the gates, all from the root:

```bash
pnpm lint
pnpm typecheck
pnpm test                # node and browser projects, on chromium, firefox, and webkit
pnpm build
pnpm validate            # the deck resolves, the theme is coherent
pnpm check-overflow      # fails naming any slide that loses content, in light or dark
pnpm deck:check-themes   # the same, for every built-in theme
pnpm release:pack        # build, pack, inspect, then scaffold a deck from the tarballs
```

To review a change by eye, run `pnpm deck:screenshots --sheet`. It writes one PNG
per slide into `apps/playground/out/screenshots`, and all of them in one image to
`apps/playground/out/contact-sheet.png`. `pnpm export:pdf` writes
`apps/playground/out/slides.pdf`.

Edit the slide blocks in `apps/playground/app/slides/blocks`. Building the CLI
copies them into the template that `deckard init` and `deckard add blocks` write.

## License

MIT
