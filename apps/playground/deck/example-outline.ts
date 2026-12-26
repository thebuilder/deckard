export const exampleOutline = {
  agenda: { slug: "agenda", title: "Agenda" },
  close: { slug: "close", title: "Q2 starts with refunds" },
  decision: { slug: "decision", title: "How we ship now" },
  fieldNotes: { slug: "field-notes", title: "The new checkout" },
  figures: { slug: "figures", title: "Delivery numbers" },
  opening: { slug: "opening", title: "What we shipped in Q1" },
  review: { slug: "review", title: "What support says" },
  roadmap: { slug: "roadmap", title: "Plan for Q2" },
} as const

export const exampleSlideOrder = [
  "opening",
  "agenda",
  "figures",
  "decision",
  "fieldNotes",
  "roadmap",
  "review",
  "close",
] as const satisfies ReadonlyArray<keyof typeof exampleOutline>
