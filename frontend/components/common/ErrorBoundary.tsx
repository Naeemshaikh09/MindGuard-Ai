"use client";

import { Component, ReactNode } from "react";

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { hasError: boolean; }

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-center">
          <p className="text-xs text-red-500">Something went wrong loading this section.</p>
          <button onClick={() => this.setState({ hasError: false })}
            className="mt-2 text-xs text-primary hover:underline">Retry</button>
        </div>
      );
    }
    return this.props.children;
  }
}
