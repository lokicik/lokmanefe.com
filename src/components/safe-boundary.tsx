"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";

type SafeBoundaryProps = {
  /** Shown in the console and in the page so a crawler's rendered HTML says what failed. */
  name: string;
  children: ReactNode;
  fallback?: ReactNode;
};

type SafeBoundaryState = { message: string | null };

/**
 * Keeps a non-essential client widget from taking the whole page down.
 * Without it, one thrown error replaces every page with Next.js's
 * "Application error" screen, which is what Google indexed on 2026-12-19.
 */
export class SafeBoundary extends Component<SafeBoundaryProps, SafeBoundaryState> {
  state: SafeBoundaryState = { message: null };

  static getDerivedStateFromError(error: unknown): SafeBoundaryState {
    return { message: error instanceof Error ? error.message : String(error) };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(`[safe-boundary:${this.props.name}]`, error, info.componentStack);
  }

  render() {
    if (this.state.message === null) return this.props.children;

    return (
      <>
        {this.props.fallback ?? null}
        <span hidden data-client-error={`${this.props.name}: ${this.state.message}`} />
      </>
    );
  }
}
