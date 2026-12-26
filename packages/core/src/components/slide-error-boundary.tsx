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
    <div
      className="flex h-full w-full flex-col justify-center gap-[var(--slide-item-gap)]"
      role="alert"
    >
      <h2 className="leading-tight font-semibold text-balance text-[length:var(--slide-heading-size)]">
        Slide {slideId} threw while rendering
      </h2>
      <pre className="text-destructive font-mono leading-normal break-words whitespace-pre-wrap text-[length:var(--slide-code-size)]">
        {message}
      </pre>
      <p className="text-muted-foreground text-[length:var(--slide-body-size)]">
        The other slides still work.
      </p>
    </div>
  )
}

// biome-ignore lint/style/useReactFunctionComponents: only a class can catch a render error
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

  render() {
    const { message } = this.state

    if (message === null) {
      return this.props.children
    }

    return <SlideErrorCard message={message} slideId={this.props.slideId} />
  }
}
