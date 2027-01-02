import type { ReactNode } from "react"

/** One of a row of buttons where the chosen one stays pressed. */
export function ChoiceButton({
  children,
  isSelected,
  onClick,
}: {
  children: ReactNode
  isSelected: boolean
  onClick: () => void
}) {
  return (
    <button
      aria-pressed={isSelected}
      className="border-border bg-background not-aria-pressed:hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground focus-visible:outline-ring h-14 rounded-lg border px-6 font-medium whitespace-nowrap text-[length:var(--slide-support-size)] outline-offset-4 focus-visible:outline-3 aria-pressed:border-transparent"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
  )
}
