"use client";

/**
 * ChatWindow — v7
 * Stability fixes per MASTER-EXECUTION-ROADMAP + design.md §6:
 * - Fluid height (flex-1 + min-h) instead of hardcoded 680px — fixes mobile keyboard overlap
 * - Handles backend 500 with data payload (structured fallback from chatController)
 * - Crisis banner uses CrisisBanner (expanded) with dismiss support
 * - isAiTyping indicator shown immediately on send (perceived performance)
 * - Stable callbacks via refs — no stale closures
 * - Session history load with proper error recovery
 */

import { useCallback, useEffect, useReducer, useRef } from "react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import CrisisSupportCard from "./CrisisSupportCard";
import VoiceAssistant from "./VoiceAssistant";
import { quickPrompts } from "@/lib/chat-data";
import api from "@/lib/api";
import { Mic, Zap } from "lucide-react";
import Link from "next/link";

// ─── TYPES ────────────────────────────────────────────────────────────────────
type Message = {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  emotion: string;
  timestamp: string;
  isVoice?: boolean;
};

type LoadState = "loading" | "ready";

interface ChatState {
  messages: Message[];
  loadState: LoadState;
  sessionId: string | null;
  isAiTyping: boolean;
  lastAiResponse: string | null;
  showVoice: boolean;
  showCrisis: boolean;
  limitHit: boolean;
  hasMore: boolean;
  loadingMore: boolean;
}

type ChatAction =
  | { type: "HISTORY_LOADED"; messages: Message[]; sessionId: string; hasMore: boolean }
  | { type: "HISTORY_FAILED" }
  | { type: "SEND_START"; tempId: string; content: string; isVoice: boolean; timestamp: string }
  | { type: "SEND_SUCCESS"; tempId: string; userMsg: Message; aiMsg: Message; sessionId: string; crisis: boolean; aiContent: string }
  | { type: "SEND_ERROR"; tempId: string; content: string; isVoice: boolean; timestamp: string; fallback: string }
  | { type: "SEND_LIMIT"; tempId: string }
  | { type: "LOAD_MORE_START" }
  | { type: "LOAD_MORE_DONE"; messages: Message[] }
  | { type: "LOAD_MORE_FAIL" }
  | { type: "NEW_CHAT"; welcomeMsg: Message }
  | { type: "TOGGLE_VOICE" }
  | { type: "DISMISS_LIMIT" }
  | { type: "DISMISS_CRISIS" };

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function formatTime(d?: string | Date): string {
  return (d ? new Date(d) : new Date()).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function generateSessionId(): string {
  return `session_anon_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

function makeWelcomeMessage(): Message {
  return {
    id: "init",
    role: "assistant",
    content:
      "Hey, I'm really glad you're here. 💙\n\nThis is your safe space — no judgment, no pressure. You can share whatever's on your mind, big or small.\n\nHow are you feeling right now?",
    emotion: "neutral",
    timestamp: formatTime(),
  };
}

const LIMIT_HIT_KEY = "mg_chat_limit_hit";
const MAX_VISIBLE = 50;

function readLimitHit(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = sessionStorage.getItem(LIMIT_HIT_KEY);
    if (!raw) return false;
    const { value, date } = JSON.parse(raw);
    return value === true && date === new Date().toDateString();
  } catch {
    return false;
  }
}

function writeLimitHit(hit: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (hit) {
      sessionStorage.setItem(
        LIMIT_HIT_KEY,
        JSON.stringify({ value: true, date: new Date().toDateString() })
      );
    } else {
      sessionStorage.removeItem(LIMIT_HIT_KEY);
    }
  } catch { /* storage quota — non-fatal */ }
}

// ─── REDUCER ──────────────────────────────────────────────────────────────────
function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "HISTORY_LOADED":
      return { ...state, messages: action.messages, sessionId: action.sessionId, hasMore: action.hasMore, loadState: "ready" };

    case "HISTORY_FAILED":
      return { ...state, loadState: "ready" };

    case "SEND_START":
      return {
        ...state,
        isAiTyping: true,
        messages: [
          ...state.messages,
          { id: action.tempId, role: "user", content: action.content, emotion: "neutral", timestamp: action.timestamp, isVoice: action.isVoice },
        ],
      };

    case "SEND_SUCCESS": {
      const without = state.messages.filter((m) => m.id !== action.tempId);
      return {
        ...state,
        isAiTyping: false,
        messages: [...without, action.userMsg, action.aiMsg],
        sessionId: action.sessionId,
        showCrisis: action.crisis,
        lastAiResponse: action.aiContent,
      };
    }

    case "SEND_ERROR": {
      const without = state.messages.filter((m) => m.id !== action.tempId);
      return {
        ...state,
        isAiTyping: false,
        messages: [
          ...without,
          { id: action.tempId, role: "user", content: action.content, emotion: "neutral", timestamp: action.timestamp, isVoice: action.isVoice },
          { id: `err_${Date.now()}`, role: "assistant", content: action.fallback, emotion: "neutral", timestamp: formatTime() },
        ],
        lastAiResponse: action.fallback,
      };
    }

    case "SEND_LIMIT":
      return {
        ...state,
        isAiTyping: false,
        limitHit: true,
        messages: state.messages.filter((m) => m.id !== action.tempId),
      };

    case "LOAD_MORE_START":
      return { ...state, loadingMore: true };

    case "LOAD_MORE_DONE":
      return { ...state, loadingMore: false, hasMore: false, messages: action.messages };

    case "LOAD_MORE_FAIL":
      return { ...state, loadingMore: false };

    case "NEW_CHAT":
      return { ...state, messages: [action.welcomeMsg], sessionId: null, showCrisis: false, limitHit: false, hasMore: false, isAiTyping: false };

    case "TOGGLE_VOICE":
      return { ...state, showVoice: !state.showVoice };

    case "DISMISS_LIMIT":
      return { ...state, limitHit: false };

    case "DISMISS_CRISIS":
      return { ...state, showCrisis: false };

    default:
      return state;
  }
}

// ─── COMPONENT ────────────────────────────────────────────────────────────────
export default function ChatWindow() {
  const [state, dispatch] = useReducer(chatReducer, undefined, () => ({
    messages: [makeWelcomeMessage()],
    loadState: "loading" as LoadState,
    sessionId: null,
    isAiTyping: false,
    lastAiResponse: null,
    showVoice: false,
    showCrisis: false,
    limitHit: readLimitHit(),
    hasMore: false,
    loadingMore: false,
  }));

  const scrollRef = useRef<HTMLDivElement>(null);
  const loadMoreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Refs that mirror state — used inside async callbacks to avoid stale closures
  const sessionIdRef = useRef<string | null>(null);
  const isAiTypingRef = useRef(false);
  const limitHitRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const optimisticSessionId = useRef<string>(generateSessionId());

  useEffect(() => { sessionIdRef.current = state.sessionId; }, [state.sessionId]);
  useEffect(() => { isAiTypingRef.current = state.isAiTyping; }, [state.isAiTyping]);
  useEffect(() => { limitHitRef.current = state.limitHit; }, [state.limitHit]);
  useEffect(() => { loadingMoreRef.current = state.loadingMore; }, [state.loadingMore]);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => { scrollToBottom(); }, [state.messages, state.isAiTyping, scrollToBottom]);
  useEffect(() => { writeLimitHit(state.limitHit); }, [state.limitHit]);

  // Load latest session on mount
  useEffect(() => {
    let cancelled = false;
    async function loadLatestSession() {
      try {
        const res = await api.get("/chat/sessions");
        if (cancelled) return;
        const sessions: any[] = res.data?.data?.sessions || [];
        if (sessions.length > 0) {
          const latest = sessions[0];
          // _id from aggregate is the sessionId string
          const sid = latest._id || latest.sessionId;
          if (!sid) { dispatch({ type: "HISTORY_FAILED" }); return; }
          const msgRes = await api.get(`/chat/history/${sid}`);
          if (cancelled) return;
          const msgs: any[] = msgRes.data?.data?.messages || [];
          if (msgs.length > 0) {
            optimisticSessionId.current = sid;
            dispatch({
              type: "HISTORY_LOADED",
              messages: msgs.slice(-20).map((m) => ({
                id: m._id,
                role: m.role,
                content: m.content,
                emotion: m.dominantEmotion || "neutral",
                timestamp: formatTime(m.createdAt),
              })),
              sessionId: sid,
              hasMore: msgs.length >= 20,
            });
            return;
          }
        }
        dispatch({ type: "HISTORY_FAILED" });
      } catch {
        if (!cancelled) dispatch({ type: "HISTORY_FAILED" });
      }
    }
    loadLatestSession();
    return () => { cancelled = true; };
  }, []);

  const loadEarlierMessages = useCallback(() => {
    const sid = sessionIdRef.current;
    if (!sid || loadingMoreRef.current) return;
    if (loadMoreTimer.current) clearTimeout(loadMoreTimer.current);
    loadMoreTimer.current = setTimeout(async () => {
      dispatch({ type: "LOAD_MORE_START" });
      try {
        const res = await api.get(`/chat/history/${sid}`);
        const msgs: any[] = res.data?.data?.messages || [];
        dispatch({
          type: "LOAD_MORE_DONE",
          messages: msgs.map((m) => ({
            id: m._id,
            role: m.role,
            content: m.content,
            emotion: m.dominantEmotion || "neutral",
            timestamp: formatTime(m.createdAt),
          })),
        });
      } catch {
        dispatch({ type: "LOAD_MORE_FAIL" });
      }
    }, 300);
  }, []);

  // Stable handleSend — reads guard values from refs, never recreated
  const handleSend = useCallback(async function sendMessage(message: string, isVoice = false) {
    const trimmed = message.trim();
    if (!trimmed || isAiTypingRef.current || limitHitRef.current) return;

    const tempId = `temp_${Date.now()}`;
    const timestamp = formatTime();
    const activeSessionId = sessionIdRef.current ?? optimisticSessionId.current;

    dispatch({ type: "SEND_START", tempId, content: trimmed, isVoice, timestamp });

    try {
      const { data } = await api.post("/chat/send", { message: trimmed, sessionId: activeSessionId });
      const p = data.data;
      const realSessionId: string = p.sessionId;
      optimisticSessionId.current = realSessionId;

      dispatch({
        type: "SEND_SUCCESS",
        tempId,
        userMsg: {
          id: p.userMessage.id,
          role: "user",
          content: p.userMessage.content,
          emotion: p.analysis?.dominantEmotion || "neutral",
          timestamp: formatTime(p.userMessage.timestamp),
          isVoice,
        },
        aiMsg: {
          id: p.aiResponse.id,
          role: "assistant",
          content: p.aiResponse.content,
          emotion: p.analysis?.dominantEmotion || "neutral",
          timestamp: formatTime(p.aiResponse.timestamp),
        },
        sessionId: realSessionId,
        crisis: p.analysis?.crisis?.requiresIntervention || false,
        aiContent: p.aiResponse.content,
      });
    } catch (err: any) {
      // 429 with upgradeRequired = daily limit hit
      if (err?.response?.status === 429 && err?.response?.data?.upgradeRequired) {
        dispatch({ type: "SEND_LIMIT", tempId });
        return;
      }

      // Backend returned a structured 500 with fallback data (chatController v7)
      const errData = err?.response?.data?.data;
      if (errData?.aiResponse?.content) {
        dispatch({
          type: "SEND_SUCCESS",
          tempId,
          userMsg: {
            id: errData.userMessage?.id || tempId,
            role: "user",
            content: trimmed,
            emotion: "neutral",
            timestamp,
            isVoice,
          },
          aiMsg: {
            id: errData.aiResponse.id || `err_${Date.now()}`,
            role: "assistant",
            content: errData.aiResponse.content,
            emotion: "neutral",
            timestamp: formatTime(),
          },
          sessionId: errData.sessionId || activeSessionId,
          crisis: false,
          aiContent: errData.aiResponse.content,
        });
        return;
      }

      // Generic network/unknown error
      const fallback = "Sorry, kuch technical issue aa gaya. Ek second ruk — phir try karo. 💙";
      dispatch({ type: "SEND_ERROR", tempId, content: trimmed, isVoice, timestamp, fallback });
    }
  }, []);

  const handleVoiceTranscript = useCallback((text: string) => handleSend(text, true), [handleSend]);

  const handleNewChat = useCallback(() => {
    optimisticSessionId.current = generateSessionId();
    dispatch({ type: "NEW_CHAT", welcomeMsg: makeWelcomeMessage() });
  }, []);

  const visible = state.messages.slice(-MAX_VISIBLE);
  const promptsDisabled = state.isAiTyping || state.limitHit;

  return (
    <div
      data-testid="chat-window"
      className="flex flex-col rounded-[2.5rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/50 overflow-hidden"
      // Fluid height: fills available space on desktop, min-height on mobile
      style={{ minHeight: "520px", height: "100%" }}
    >
      {/* TOP BAR */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-600 text-xl shadow-lg shadow-primary/20">
            🧠
            <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
            </span>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">MindGuard AI</p>
            <p className="text-xs font-semibold text-emerald-500">
              {state.loadState === "loading" ? "Connecting..." : "Online · Ready to listen"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleNewChat}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 transition-colors"
            style={{ fontWeight: 600 }}
            title="Start new chat"
            aria-label="Start new chat session"
          >
            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New
          </button>
          <button
            onClick={() => dispatch({ type: "TOGGLE_VOICE" })}
            className={`flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition-all ${
              state.showVoice
                ? "border-violet-200 bg-violet-50 text-violet-600 shadow-sm"
                : "border-slate-200 bg-slate-50 text-slate-500 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600"
            }`}
            aria-label={state.showVoice ? "Hide voice assistant" : "Show voice assistant"}
            aria-pressed={state.showVoice}
          >
            <Mic className="h-3.5 w-3.5" aria-hidden="true" />
            {state.showVoice ? "Hide Voice" : "Voice"}
          </button>
        </div>
      </div>

      {/* VOICE PANEL */}
      {state.showVoice && (
        <div className="shrink-0 border-b border-slate-100 bg-gradient-to-b from-violet-50/40 to-white px-4 py-4">
          <VoiceAssistant
            onTranscript={handleVoiceTranscript}
            aiResponse={state.lastAiResponse}
            isAiTyping={state.isAiTyping}
            onClose={() => dispatch({ type: "TOGGLE_VOICE" })}
          />
        </div>
      )}

      {/* QUICK PROMPTS */}
      <div className="shrink-0 flex flex-wrap gap-2 border-b border-slate-50 px-5 py-3">
        {quickPrompts.map((p) => (
          <button
            key={p}
            onClick={() => handleSend(p)}
            disabled={promptsDisabled}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-500 transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            {p}
          </button>
        ))}
      </div>

      {/* MESSAGES */}
      <div
        ref={scrollRef}
        data-testid="chat-messages"
        className="flex-1 overflow-y-auto px-5 py-5"
      >
        {state.loadState === "loading" && (
          <div className="flex justify-center mb-4">
            <span className="text-xs text-slate-400 animate-pulse">Loading your conversation history…</span>
          </div>
        )}

        {state.hasMore && state.loadState === "ready" && (
          <div className="flex justify-center mb-4">
            <button
              onClick={loadEarlierMessages}
              disabled={state.loadingMore}
              className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-50"
              style={{ fontWeight: 500 }}
            >
              {state.loadingMore ? "Loading..." : "Load earlier messages"}
            </button>
          </div>
        )}

        <div className="space-y-4">
          {visible.map((msg) => (
            <ChatBubble
              key={msg.id}
              role={msg.role}
              content={msg.content}
              emotion={msg.emotion}
              timestamp={msg.timestamp}
              isVoice={msg.isVoice}
            />
          ))}

          {state.isAiTyping && (
            <div
              className="flex items-end gap-3"
              aria-label="AI is typing"
              data-testid="ai-typing"
              aria-live="polite"
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-indigo-100 text-sm">
                🧠
              </div>
              <div className="rounded-[1.5rem] rounded-bl-sm border border-slate-100 bg-white px-5 py-3.5 shadow-sm">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:160ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:320ms]" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CRISIS BANNER — expanded variant with dismiss */}
      {state.showCrisis && (
        <div className="shrink-0 px-5 pb-3" data-testid="crisis-support-section">
          <CrisisSupportCard onDismiss={() => dispatch({ type: "DISMISS_CRISIS" })} />
        </div>
      )}

      {/* DAILY LIMIT BANNER */}
      {state.limitHit && (
        <div className="shrink-0 mx-5 mb-3 rounded-2xl border border-violet-200 bg-violet-50 p-4" data-testid="limit-banner">
          <div className="flex items-start gap-3">
            <Zap className="h-5 w-5 text-violet-500 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm text-violet-900" style={{ fontWeight: 700 }}>Daily limit reached</p>
              <p className="text-xs text-violet-600 mt-0.5">
                You've used your 20 free AI chats today. Upgrade to Plus for unlimited conversations.
              </p>
              <div className="mt-3 flex gap-2">
                <Link href="/upgrade">
                  <button className="rounded-xl gradient-brand px-4 py-1.5 text-xs text-white" style={{ fontWeight: 700 }}>
                    Upgrade to Plus →
                  </button>
                </Link>
                <button
                  onClick={() => dispatch({ type: "DISMISS_LIMIT" })}
                  className="rounded-xl border border-violet-200 px-4 py-1.5 text-xs text-violet-600"
                  style={{ fontWeight: 600 }}
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INPUT — always rendered, textarea stays editable while AI types */}
      <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4">
        <ChatInput
          onSend={handleSend}
          disabled={state.limitHit}
          isSending={state.isAiTyping}
        />
      </div>
    </div>
  );
}
