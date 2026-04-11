"use client";

import { useState, useRef, useEffect } from "react";
import { SendHorizonal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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

  // Re-focus textarea after AI responds so user can type immediately
  useEffect(() => {
    if (!isSending && !disabled && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isSending, disabled]);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed || disabled || isSending) return;
    onSend(trimmed);
    setMessage("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Send button: disabled when no text, fully disabled, or currently sending
  const sendDisabled = !message.trim() || disabled || isSending;

  const placeholder = disabled
    ? t("chat.limitHit")
    : isSending
    ? "MindGuard AI is responding…"
    : t("chat.placeholder");

  return (
    <div className="flex items-end gap-3">
      <Textarea
        ref={textareaRef}
        data-testid="chat-input"
        placeholder={placeholder}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={2}
        className="flex-1 resize-none rounded-2xl border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed transition-all focus:bg-white focus-visible:ring-primary disabled:opacity-50"
        aria-label="Chat message input"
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
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
        ) : (
          <SendHorizonal className="h-4 w-4" />
        )}
      </Button>
    </div>
  );
}
