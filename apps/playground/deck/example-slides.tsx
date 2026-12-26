import type { SlideDefinition } from "@thebuilder/deckard-core"
import { CardGrid, ContentsList } from "@/app/slides/blocks/collections"
import { ImageShowcaseSlide } from "@/app/slides/blocks/media"
import { StatGrid } from "@/app/slides/blocks/metrics"
import { QuoteSlide } from "@/app/slides/blocks/prose"
import { Timeline } from "@/app/slides/blocks/tables"
import {
  BreakerSlide,
  HeroSlide,
  OpenContentSlide,
} from "@/app/slides/blocks/templates"
import { SlideHeading } from "@/app/slides/blocks/typography"
import checkoutImage from "@/assets/checkout.png"
import { exampleOutline, exampleSlideOrder } from "@/deck/example-outline"

function slideNumber(key: keyof typeof exampleOutline) {
  return String(exampleSlideOrder.indexOf(key) + 1)
}

export const exampleSlides: SlideDefinition[] = [
  {
    ...exampleOutline.opening,
    background: "hero",
    body: (
      <HeroSlide
        description="The new checkout is live, and CI runs take half as long."
        meta={["Engineering all-hands", "Priya Nair", "2 April"]}
      />
    ),
    notes: "Two results. Checkout first, because everyone here has used it.",
  },
  {
    ...exampleOutline.agenda,
    body: (
      <OpenContentSlide>
        <ContentsList
          items={[
            { folio: slideNumber("figures"), title: "Delivery numbers" },
            { folio: slideNumber("decision"), title: "How we ship now" },
            { folio: slideNumber("fieldNotes"), title: "The new checkout" },
            { folio: slideNumber("roadmap"), title: "Plan for Q2" },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    ...exampleOutline.figures,
    body: (
      <OpenContentSlide>
        <StatGrid
          items={[
            {
              caption: "Median CI run, down from 12.8",
              unit: "min",
              value: "6.2",
            },
            { caption: "Deploys a week, up from 19", value: "31" },
            { caption: "Rollbacks, down from 11", value: "4" },
          ]}
        />
      </OpenContentSlide>
    ),
    notes: "Rollbacks fell while deploys went up. Pause on that.",
  },
  {
    ...exampleOutline.decision,
    body: (
      <OpenContentSlide>
        <CardGrid
          columns={3}
          items={[
            {
              description: "Every merge to main deploys.",
              title: "Keep",
            },
            {
              accent: true,
              description: "Integration tests run in the merge queue.",
              title: "Change",
            },
            {
              description: "The nightly staging reset.",
              title: "Remove",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    ...exampleOutline.fieldNotes,
    body: (
      <ImageShowcaseSlide
        image={{
          alt: "The checkout page, with the address, delivery, and payment steps on one screen beside the order summary",
          caption: "Live for every customer since 18 March.",
          src: checkoutImage,
        }}
      >
        <SlideHeading
          description="Address, delivery, and payment are on one page, so customers no longer lose their basket between steps."
          title={exampleOutline.fieldNotes.title}
        />
      </ImageShowcaseSlide>
    ),
  },
  {
    ...exampleOutline.roadmap,
    body: (
      <OpenContentSlide>
        <Timeline
          items={[
            {
              date: "March",
              detail: "Live for every customer.",
              done: true,
              label: "Checkout",
            },
            {
              date: "April",
              detail: "Support can refund without asking us.",
              label: "Refunds",
            },
            {
              date: "May",
              detail: "Saved cards and addresses.",
              label: "Accounts",
            },
            {
              date: "June",
              detail: "The old checkout service is turned off.",
              label: "Cleanup",
            },
          ]}
        />
      </OpenContentSlide>
    ),
  },
  {
    ...exampleOutline.review,
    body: (
      <QuoteSlide
        attribution="Maya Chen"
        quote="I used to open two tickets to refund one order. Now I open none."
        source="Customer support, refunds pilot"
      />
    ),
  },
  {
    ...exampleOutline.close,
    background: "closing",
    body: (
      <BreakerSlide description="The pilot opens to all of support on 14 April. Questions go to #checkout." />
    ),
  },
]
