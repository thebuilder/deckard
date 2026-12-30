import type { SlideDefinition } from "@thebuilder/deckard-core"
import { CodeBlock } from "@thebuilder/deckard-core/code-block"
import { MagicMove, SlideStep } from "@thebuilder/deckard-core/components"
import { FocusSlide, OpenContentSlide } from "@/app/slides/blocks/templates"
import { SlideHeading } from "@/app/slides/blocks/typography"

function Sheet({ className }: { className: string }) {
  return (
    <div
      className={`absolute rounded-[var(--slide-radius)] ${className}`}
      data-transition-sheet=""
    />
  )
}

function Example({
  children,
  description,
  title,
}: {
  children: React.ReactNode
  description: React.ReactNode
  title: string
}) {
  return (
    <div>
      <div aria-hidden className="relative h-56">
        {children}
      </div>
      <h3 className="mt-10 font-semibold text-[length:var(--slide-subheading-size)]">
        {title}
      </h3>
      <p className="text-muted-foreground mt-3 leading-[1.45] text-[length:var(--slide-support-size)]">
        {description}
      </p>
    </div>
  )
}

const effects = [
  { effect: "fade", text: "Fades in where it stands" },
  { effect: "rise", text: "Moves up into place" },
  { effect: "scale", text: "Grows to its full size" },
  { effect: "blur", text: "Comes into focus" },
] as const

const magicMoveCode = `// deck/slides.tsx
<MagicMove id="sheet">
  <Sheet className="size-56" />
</MagicMove>

// the next slide
<MagicMove id="sheet">
  <Sheet className="size-[36rem]" />
</MagicMove>`

const priceCode = `export function Price({ id }) {
  const price = usePrice(id)

  return <strong>{price}</strong>
}`

const loadingCode = `export function Price({ id }) {
  const { price, isLoading } = usePrice(id)

  if (isLoading) {
    return <Skeleton />
  }

  return <strong>{price}</strong>
}`

const suspenseCode = `export function Price({ id }) {
  const price = use(fetchPrice(id))

  return <strong>{price}</strong>
}

<Suspense fallback={<Skeleton />}>
  <Price id={id} />
</Suspense>`

/* How the deck moves: from one slide to the next, and within one. */
export const transitionSlides: SlideDefinition[] = [
  {
    slug: "transitions",
    title: "Slide transitions",
    transition: "push",
    notes:
      "This slide pushed the last one out. The square on the right travels when you go to the next slide.",
    body: (
      <OpenContentSlide title="From one slide to the next">
        <div className="grid grid-cols-3 gap-16" data-slide-surface="">
          <Example
            description="One slide dissolves into the other. This deck uses it."
            title="Fade"
          >
            <Sheet className="bg-primary/25 size-56" />
            <Sheet className="bg-primary/25 left-12 size-56" />
          </Example>
          <Example
            description="The new slide moves the old one out, and back again."
            title="Push"
          >
            <Sheet className="bg-primary/25 h-56 w-40" />
            <Sheet className="bg-primary left-44 h-56 w-40" />
          </Example>
          <Example
            description="An element on both slides travels between them."
            title="Magic move"
          >
            <MagicMove id="sheet">
              <Sheet className="bg-primary size-56" />
            </MagicMove>
          </Example>
        </div>
      </OpenContentSlide>
    ),
  },
  {
    slug: "magic-move",
    title: "Magic move",
    notes: "Go back and forward once, so the room sees the square travel.",
    body: (
      <FocusSlide>
        <div className="grid w-full grid-cols-[36rem_minmax(0,1fr)] items-center gap-20">
          <div aria-hidden className="relative h-[36rem]">
            <MagicMove id="sheet">
              <Sheet className="bg-primary size-[36rem]" />
            </MagicMove>
          </div>
          <div className="space-y-10">
            <SlideHeading title="The same element, on two slides" />
            <CodeBlock code={magicMoveCode} language="tsx" />
          </div>
        </div>
      </FocusSlide>
    ),
  },
  {
    slug: "code-move",
    title: "Start with the price",
    notes:
      "The next two slides edit this component. Watch the lines that stay.",
    body: (
      <OpenContentSlide>
        <CodeBlock code={priceCode} id="price" language="tsx" />
      </OpenContentSlide>
    ),
  },
  {
    slug: "code-move-loading",
    title: "Handle the wait",
    // The title cuts, so the code is what moves.
    transition: "none",
    body: (
      <OpenContentSlide>
        <CodeBlock code={loadingCode} id="price" language="tsx" />
      </OpenContentSlide>
    ),
  },
  {
    slug: "code-move-suspense",
    title: "Let Suspense wait",
    transition: "none",
    body: (
      <OpenContentSlide>
        <CodeBlock code={suspenseCode} id="price" language="tsx" />
      </OpenContentSlide>
    ),
  },
  {
    slug: "step-effects",
    title: "Step effects",
    stepCount: effects.length,
    notes: "Step through the four effects.",
    body: (
      <OpenContentSlide title="How a step arrives">
        <ul className="grid gap-10" data-slide-surface="">
          {effects.map(({ effect, text }, index) => (
            <li key={effect}>
              <SlideStep
                className="grid grid-cols-[18rem_1fr] items-baseline"
                effect={effect}
                step={index}
              >
                <code className="text-primary text-[length:var(--slide-subheading-size)]">
                  {effect}
                </code>
                <span className="text-[length:var(--slide-subheading-size)]">
                  {text}
                </span>
              </SlideStep>
            </li>
          ))}
        </ul>
      </OpenContentSlide>
    ),
  },
]
