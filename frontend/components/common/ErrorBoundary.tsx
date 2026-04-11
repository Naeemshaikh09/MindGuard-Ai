"use client";

import { Component, ReactNode } from "react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}
interface State {
  hasError: boolean;
  errorMessage?: string;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, errorMessage: error?.message };
  }

  componentDidCatch(error: Error) {
    // Non-blocking — log for observability without crashing
    if (process.env.NODE_ENV !== "production") {
      console.error("[ErrorBoundary]", error.message);
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-center">
            <p className="text-xs text-red-500">Something went wrong loading this section.</p>
            <button
              onClick={() => this.setState({ hasError: false, errorMessage: undefined })}
              className="mt-2 text-xs text-primary hover:underline"
            >
              Retry
            </button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
