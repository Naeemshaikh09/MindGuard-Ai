"use client";

import { useRef, useEffect } from "react";
import { X, Send } from "lucide-react";
import { Button } from "@/components/ui/button";

type ChatMsg = { id: string; sender: string; text: string; time: string };
type TranscriptLine = { speaker: string; text: string; time: string };

export function ChatPanel({
  messages,
  chatInput,
  onChatInputChange,
  onSendMessage,
  onClose,
}: {
  messages: ChatMsg[];
  chatInput: string;
  onChatInputChange: (value: string) => void;
  onSendMessage: () => void;
  onClose: () => void;
}) {
  const chatBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="flex w-72 shrink-0 flex-col border-l border-slate-700 bg-slate-800">
      <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
        <p className="text-xs text-slate-300" style={{ fontWeight: 700 }}>Session Chat</p>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {messages.map(m => (
          <div key={m.id} className={`flex flex-col ${m.sender === "You" ? "items-end" : "items-start"}`}>
            <p className="text-[10px] text-slate-500 mb-0.5">{m.sender} · {m.time}</p>
            <div className={`rounded-xl px-3 py-2 text-xs max-w-[90%] ${
              m.sender === "You" ? "bg-primary text-white"
              : m.sender === "System" ? "bg-slate-700 text-slate-400 italic"
              : "bg-slate-700 text-slate-200"
            }`}>
              {m.text}
            </div>
          </div>
        ))}
        <div ref={chatBottomRef} />
      </div>
      <div className="border-t border-slate-700 p-3 flex gap-2">
        <input
          value={chatInput}
          onChange={e => onChatInputChange(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") onSendMessage(); }}
          placeholder="Type a message..."
          maxLength={1000}
          className="flex-1 rounded-lg bg-slate-700 border border-slate-600 px-3 py-2 text-xs text-slate-200 outline-none focus:border-primary placeholder:text-slate-500"
        />
        <button
          onClick={onSendMessage}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white hover:opacity-90"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function NotesPanel({
  notes,
  onNotesChange,
  onSave,
  saving,
  saved,
  bookingId,
  onClose,
}: {
  notes: { subjective: string; objective: string; assessment: string; plan: string };
  onNotesChange: (field: string, value: string) => void;
  onSave: () => void;
  saving: boolean;
  saved: boolean;
  bookingId: string | null;
  onClose: () => void;
}) {
  return (
    <div className="flex w-80 shrink-0 flex-col border-l border-slate-700 bg-slate-800">
      <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
        <p className="text-xs text-slate-300" style={{ fontWeight: 700 }}>SOAP Notes</p>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {(["subjective", "objective", "assessment", "plan"] as const).map(field => (
          <div key={field}>
            <label className="block text-[10px] text-slate-400 uppercase tracking-wider mb-1" style={{ fontWeight: 600 }}>
              {field === "subjective" ? "S — Subjective"
                : field === "objective" ? "O — Objective"
                : field === "assessment" ? "A — Assessment"
                : "P — Plan"}
            </label>
            <textarea
              value={notes[field]}
              onChange={e => onNotesChange(field, e.target.value)}
              rows={3}
              maxLength={2000}
              placeholder={
                field === "subjective" ? "Patient's reported feelings..."
                : field === "objective" ? "Observable behaviors, affect..."
                : field === "assessment" ? "Clinical impression, diagnosis..."
                : "Treatment plan, homework..."
              }
              className="w-full rounded-lg bg-slate-700 border border-slate-600 px-3 py-2 text-xs text-slate-200 outline-none focus:border-primary placeholder:text-slate-500 resize-none"
            />
          </div>
        ))}
      </div>
      <div className="border-t border-slate-700 p-3">
        <Button
          onClick={onSave}
          disabled={saving || !bookingId}
          className="w-full h-8 rounded-lg text-xs gradient-brand border-0 hover:opacity-90"
          style={{ fontWeight: 700 }}
        >
          {saving ? "Saving..." : saved ? "✓ Saved" : "Save Notes"}
        </Button>
        {!bookingId && (
          <p className="text-[10px] text-slate-500 text-center mt-1">Add ?bookingId= to URL to save</p>
        )}
      </div>
    </div>
  );
}

export function TranscriptPanel({
  transcript,
  isTranscribing,
  onToggleTranscription,
  onClose,
}: {
  transcript: TranscriptLine[];
  isTranscribing: boolean;
  onToggleTranscription: () => void;
  onClose: () => void;
}) {
  const transcriptBottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  return (
    <div className="flex w-72 shrink-0 flex-col border-l border-slate-700 bg-slate-800">
      <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
        <div className="flex items-center gap-2">
          <p className="text-xs text-slate-300" style={{ fontWeight: 700 }}>Live Transcript</p>
          {isTranscribing && <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />}
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
        {transcript.length === 0 ? (
          <p className="text-xs text-slate-500 text-center mt-4">
            {isTranscribing ? "Listening..." : "Start transcription to capture speech"}
          </p>
        ) : transcript.map((line, i) => (
          <div key={i} className="text-xs">
            <span className="text-slate-500">[{line.time}] </span>
            <span className="text-primary" style={{ fontWeight: 600 }}>{line.speaker}: </span>
            <span className="text-slate-300">{line.text}</span>
          </div>
        ))}
        <div ref={transcriptBottomRef} />
      </div>
      <div className="border-t border-slate-700 p-3">
        <button
          onClick={onToggleTranscription}
          className={`w-full h-8 rounded-lg text-xs transition-all ${
            isTranscribing
              ? "bg-red-500 text-white hover:bg-red-600"
              : "bg-slate-700 text-slate-300 hover:bg-slate-600"
          }`}
          style={{ fontWeight: 700 }}
        >
          {isTranscribing ? "Stop Transcription" : "Start Transcription"}
        </button>
      </div>
    </div>
  );
}
