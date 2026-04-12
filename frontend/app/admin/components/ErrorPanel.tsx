"use client";
// ErrorPanel — error state with retry action
// Spec: admin-console/design.md — ErrorPanel component
import { AlertCircle } from "lucide-react";

interface ErrorPanelProps {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorPanel({ message = "Failed to load data.", onRetry }: ErrorPanelProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50 p-8 text-center" data-testid="error-panel">
      <AlertCircle className="h-8 w-8 text-red-400 mb-2" />
      <p className="text-sm text-red-700 mb-3" style={{ fontWeight: 600 }}>{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="rounded-xl bg-red-600 px-4 py-2 text-xs text-white hover:bg-red-700 transition-colors"
          style={{ fontWeight: 700 }}
        >
          Retry
        </button>
      )}
    </div>
  );
}
