import { defineConfig } from "blume"
import { orama } from "blume/search"
import { codeThemes } from "./lib/code-themes"

export default defineConfig({
  agents: {
    llmsTxt: true,
  },
  ai: {
    openInChat: ["claude", "chatgpt", "cursor"],
  },
  deployment: {
    site: "https://deckard.thebuilder.dk",
  },
  description:
    "A Next.js slide framework for you and your coding agent. Your components run on the slide, with themes, speaker notes, and PDF export.",
  github: {
    branch: "main",
    dir: "apps/docs",
    owner: "thebuilder",
    repo: "deckard",
  },
  logo: {
    image: "/icon.svg",
    text: "Deckard",
  },
  markdown: {
    code: {
      theme: codeThemes,
    },
  },
  navigation: {
    actions: [
      { href: "https://github.com/thebuilder/deckard", label: "GitHub" },
    ],
    sidebar: {
      display: "flat",
    },
    tabs: [
      { href: "/introduction", icon: "book-open", label: "Docs", path: "/" },
    ],
  },
  search: {
    popular: [
      { href: "/quickstart", icon: "rocket", label: "Quickstart" },
      {
        href: "/slide-patterns",
        icon: "panels-top-left",
        label: "Slide patterns",
      },
      {
        href: "/example-deck",
        icon: "presentation",
        label: "Example presentation",
      },
      {
        href: "/guides/writing-slides",
        icon: "file-text",
        label: "Writing slides",
      },
      { href: "/guides/the-canvas", icon: "frame", label: "The canvas" },
      { href: "/guides/agents", icon: "bot", label: "Coding agents" },
      { href: "/reference/cli", icon: "terminal", label: "CLI reference" },
      { href: "/themes", icon: "palette", label: "Theme gallery" },
    ],
    provider: orama(),
  },
  seo: {
    // The share cards take the site's dark palette. The landing page carries
    // its own card, written by `pnpm --filter playground docs:previews`.
    og: {
      // The mark in its dark-mode colors, which the card cannot pick by media query.
      logo: "/og-mark.svg",
      palette: {
        accent: "#22d3ee",
        background: "#080d10",
        border: "#2a383f",
        foreground: "#f5f9fa",
        muted: "#96a6ae",
      },
    },
  },
  theme: {
    accent: "teal",
    fonts: {
      display: {
        name: "Schibsted Grotesk",
        provider: "google",
        weights: [500, 600, 700],
      },
    },
    mode: "system",
    radius: "md",
  },
  title: "Deckard",
})
