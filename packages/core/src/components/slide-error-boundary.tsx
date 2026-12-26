"use client"

import type { ReactNode } from "react"
import { Component } from "react"

interface SlideErrorBoundaryProps {
  children: ReactNode
  slideId: string
}

interface SlideErrorBoundaryState {
  message: string | null
  slideId: string
}

function toMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  return String(error)
}

function SlideErrorCard({
  message,
  slideId,
}: {
  message: string
  slideId: string
}) {
  return (
    <div className="flex h-full w-full items-center justify-center py-12">
      <div
        className="border-destructive/40 bg-destructive/5 w-full max-w-3xl space-y-4 rounded-[calc(var(--radius)*2)] border p-6 shadow-sm backdrop-blur-sm"
        role="alert"
      >
        <p className="text-destructive text-sm font-semibold tracking-[0.3em] uppercase">
          Slide error
        </p>
        <h2 className="text-3xl font-semibold tracking-tight text-balance">
          Slide {slideId} threw while rendering
        </h2>
        <p className="text-muted-foreground text-sm leading-7">
          The rest of the deck still works. Keep presenting with the arrow keys
          or the command center, and fix this slide afterwards.
        </p>
        <pre className="border-border/70 bg-card/80 text-destructive overflow-x-auto rounded-xl border p-4 font-mono text-sm">
          {message}
        </pre>
      </div>
    </div>
  )
}

export class SlideErrorBoundary extends Component<
  SlideErrorBoundaryProps,
  SlideErrorBoundaryState
> {
  state: SlideErrorBoundaryState = {
    message: null,
    slideId: this.props.slideId,
  }

  static getDerivedStateFromError(error: unknown) {
    return { message: toMessage(error) }
  }

  static getDerivedStateFromProps(
    props: SlideErrorBoundaryProps,
    state: SlideErrorBoundaryState
  ) {
    if (props.slideId === state.slideId) {
      return null
    }

    return { message: null, slideId: props.slideId }
  }

  componentDidCatch(error: unknown) {
    this.setState({ message: toMessage(error) })
  }

  render() {
    const { message } = this.state

    if (message === null) {
      return this.props.children
    }

    return <SlideErrorCard message={message} slideId={this.props.slideId} />
  }
}
