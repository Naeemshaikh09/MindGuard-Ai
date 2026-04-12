"use client";

/**
 * EmptyState — per design.md shared components spec
 * Standardized empty state with emoji, title, description, optional CTA action.
 */

import Link from "next/link";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  emoji: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
  "data-testid"?: string;
}

export default function EmptyState({
  emoji,
  title,
  description,
  action,
  "data-testid": testId,
}: EmptyStateProps) {
  return (
    <div
      data-testid={testId || "empty-state"}
      className="card p-10 text-center"
    >
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-3xl">
        {emoji}
      </div>
      <h3 className="text-sm text-slate-900 mb-2" style={{ fontWeight: 700 }}>
        {title}
      </h3>
      <p className="text-xs text-slate-500 leading-relaxed mb-5 max-w-xs mx-auto">
        {description}
      </p>
      {action && (
        <Link href={action.href}>
          <Button
            size="sm"
            className="h-9 rounded-xl px-5 text-xs gradient-brand border-0 shadow-brand hover:opacity-90"
            style={{ fontWeight: 700 }}
          >
            {action.label}
          </Button>
        </Link>
      )}
    </div>
  );
}
