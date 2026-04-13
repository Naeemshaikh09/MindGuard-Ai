"use client";

/**
 * ChatInput — v7
 * - Auto-growing textarea (1–5 rows)
 * - Mobile keyboard safe-area via padding-bottom: env(safe-area-inset-bottom)
 * - Send button always visible; spinner while AI is responding
 * - Textarea stays editable while AI types (only disabled on limit hit)
 * - Re-focuses after AI responds so user can type immediately
 */

import { useState, useRef, useEffect, useCallback } from "react";
import { SendHorizonal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/context/LanguageContext";

type ChatInputProps = {
  onSend: (message: string) => void;
  /** True only when the daily limit is hit — fully disables the textarea */
  disabled?: boolean;
  /** True while waiting for AI response — shows spinner on button, textarea stays editable */
  isSending?: boolean;
};

export default function ChatInput({ onSend, disabled = false, isSending = false }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { t } = useLanguage();

  // Auto-grow: recalculate height whenever message changes
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    // Cap at ~5 lines (approx 120px)
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [message]);

  // Re-focus after AI responds so user can type immediately
  useEffect(() => {
    if (!isSending && !disabled && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isSending, disabled]);

  const handleSend = useCallback(() => {
    const trimmed = message.trim();
    if (!trimmed || disabled || isSending) return;
    onSend(trimmed);
    setMessage("");
    // Reset height after clear
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [message, disabled, isSending, onSend]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const sendDisabled = !message.trim() || disabled || isSending;

  const placeholder = disabled
    ? t("chat.limitHit")
    : isSending
    ? "MindGuard AI is responding…"
    : t("chat.placeholder");

  return (
    <div
      className="flex items-end gap-3"
      // Mobile keyboard safe-area: keeps composer above the keyboard on iOS/Android
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <textarea
        ref={textareaRef}
        data-testid="chat-input"
        placeholder={placeholder}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={1}
        maxLength={2000}
        className="flex-1 resize-none overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-50"
        aria-label="Chat message input"
        aria-multiline="true"
      />
      <Button
        data-testid="chat-send-button"
        onClick={handleSend}
        disabled={sendDisabled}
        size="icon"
        className="h-11 w-11 shrink-0 rounded-2xl shadow-md shadow-primary/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
        aria-label={isSending ? "Sending…" : "Send message"}
      >
        {isSending ? (
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
            aria-hidden="true"
          />
        ) : (
          <SendHorizonal className="h-4 w-4" aria-hidden="true" />
        )}
      </Button>
    </div>
  );
}
