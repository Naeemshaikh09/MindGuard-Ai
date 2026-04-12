"use client";
// ConfirmDialog — two-step destructive action dialog
// Spec: admin-console/design.md — ConfirmDialog component
// Reason field (min 10 chars) gates confirm button. Disables + spinner on submit.
import { useState } from "react";
import { X } from "lucide-react";

interface ConfirmDialogProps {
  title: string;
  description: string;
  requireReason?: boolean;
  requireConfirmPhrase?: string; // e.g. "CONFIRM"
  onConfirm: (reason: string) => Promise<void>;
  onCancel: () => void;
  confirmLabel?: string;
  destructive?: boolean;
}

export default function ConfirmDialog({
  title, description, requireReason = true, requireConfirmPhrase,
  onConfirm, onCancel, confirmLabel = "Confirm", destructive = true,
}: ConfirmDialogProps) {
  const [reason, setReason] = useState("");
  const [phrase, setPhrase] = useState("");
  const [loading, setLoading] = useState(false);

  const reasonValid = !requireReason || reason.trim().length >= 10;
  const phraseValid = !requireConfirmPhrase || phrase.trim() === requireConfirmPhrase;
  const canSubmit = reasonValid && phraseValid && !loading;

  const handleConfirm = async () => {
    if (!canSubmit) return;
    setLoading(true);
    try { await onConfirm(reason); }
    finally { setLoading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" data-testid="confirm-dialog">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between mb-3">
          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{title}</p>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 ml-4">
            <X className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-4">{description}</p>

        {requireReason && (
          <div className="mb-3">
            <label className="block text-xs text-slate-600 mb-1" style={{ fontWeight: 600 }}>
              Reason <span className="text-slate-400">(min 10 characters)</span>
            </label>
            <textarea
              value={reason}
              onChange={e => setReason(e.target.value)}
              rows={3}
              placeholder="Provide a reason for this action..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-violet-400 resize-none"
              data-testid="confirm-dialog-reason"
            />
            {reason.length > 0 && reason.trim().length < 10 && (
              <p className="text-[10px] text-red-500 mt-1">{10 - reason.trim().length} more characters needed</p>
            )}
          </div>
        )}

        {requireConfirmPhrase && (
          <div className="mb-4">
            <label className="block text-xs text-slate-600 mb-1" style={{ fontWeight: 600 }}>
              Type <span className="font-mono text-violet-600">{requireConfirmPhrase}</span> to confirm
            </label>
            <input
              value={phrase}
              onChange={e => setPhrase(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-mono outline-none focus:border-violet-400"
              data-testid="confirm-dialog-phrase"
            />
          </div>
        )}

        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs text-slate-600 hover:bg-slate-50"
            style={{ fontWeight: 600 }}
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={!canSubmit}
            className={`rounded-xl px-4 py-2 text-xs text-white transition-colors flex items-center gap-2 ${
              destructive
                ? "bg-red-600 hover:bg-red-700 disabled:bg-red-300"
                : "bg-violet-600 hover:bg-violet-700 disabled:bg-violet-300"
            }`}
            style={{ fontWeight: 700 }}
            data-testid="confirm-dialog-submit"
          >
            {loading && <span className="h-3 w-3 animate-spin rounded-full border-2 border-white border-t-transparent" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
