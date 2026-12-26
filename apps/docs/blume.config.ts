import { wgslVitePlugin } from "@vgpu/wgsl/loader-vite"
import { defineConfig } from "blume"
import { orama } from "blume/search"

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
    "Next.js presentations built from editable slide patterns, with presenter tools, themes, and PDF export.",
  github: {
    branch: "main",
    dir: "apps/docs",
    owner: "thebuilder",
    repo: "deckard",
  },
  integrations: [
    {
      hooks: {
        "astro:config:setup": ({ updateConfig }) => {
          updateConfig({ vite: { plugins: [wgslVitePlugin()] } })
        },
      },
      name: "wgsl",
    },
  ],
  logo: {
    image: "/icon.svg",
    text: "Deckard",
  },
  markdown: {
    code: {
      theme: {
        dark: "github-dark-high-contrast",
        light: "github-light-high-contrast",
      },
    },
  },
  navigation: {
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
        background: "#0f172a",
        border: "#1e293b",
        foreground: "#e2e8f0",
        muted: "#95a6bf",
      },
    },
  },
  theme: {
    accent: "teal",
    fonts: {
      display: { name: "Orbitron", provider: "google", weights: [500, 700] },
    },
    mode: "system",
    radius: "md",
  },
  title: "Deckard",
})
