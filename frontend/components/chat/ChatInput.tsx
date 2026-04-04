"use client";

import { useState } from "react";
import { SendHorizonal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/context/LanguageContext";

type ChatInputProps = {
  onSend: (message: string) => void;
  disabled?: boolean;
};

export default function ChatInput({ onSend, disabled = false }: ChatInputProps) {
  const [message, setMessage] = useState("");
  const { t } = useLanguage();

  const handleSend = () => {
    if (!message.trim() || disabled) return;
    onSend(message.trim());
    setMessage("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex items-end gap-3">
      <Textarea
        data-testid="chat-input"
        placeholder={disabled ? t("common.loading") : t("chat.placeholder")}
        value={message}
        onChange={e => setMessage(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={2}
        className="flex-1 resize-none rounded-2xl border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed transition-all focus:bg-white focus-visible:ring-primary disabled:opacity-50"
      />
      <Button
        data-testid="chat-send-button"
        onClick={handleSend}
        disabled={disabled || !message.trim()}
        size="icon"
        className="h-11 w-11 shrink-0 rounded-2xl shadow-md shadow-primary/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-40"
      >
        <SendHorizonal className="h-4 w-4" />
      </Button>
    </div>
  );
}
