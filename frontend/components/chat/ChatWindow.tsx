"use client";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import CrisisSupportCard from "./CrisisSupportCard";
import VoiceAssistant from "./VoiceAssistant";
import SessionSummary from "./SessionSummary";
import CrisisBanner from "@/components/common/CrisisBanner";
import { quickPrompts } from "@/lib/chat-data";
import { getToken } from "@/lib/storage";
import { Mic, Zap, FileText } from "lucide-react";
import Link from "next/link";

type Message = {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  emotion: string;
  timestamp: string;
  isVoice?: boolean;
  streaming?: boolean;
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
  showFloatingCrisis: boolean;
  limitHit: boolean;
  hasMore: boolean;
  loadingMore: boolean;
}
type ChatAction =
  | { type: "HISTORY_LOADED"; messages: Message[]; sessionId: string; hasMore: boolean }
  | { type: "HISTORY_FAILED" }
  | { type: "SEND_START"; tempId: string; content: string; isVoice: boolean; timestamp: string }
  | { type: "STREAM_USER_ACK"; tempId: string; userMsg: Message; sessionId: string; crisis: boolean }
  | { type: "STREAM_TOKEN"; token: string }
  | { type: "STREAM_DONE"; aiMsg: Message; sessionId: string; crisis: boolean; aiContent: string }
  | { type: "SEND_SUCCESS"; tempId: string; userMsg: Message; aiMsg: Message; sessionId: string; crisis: boolean; aiContent: string }
  | { type: "SEND_ERROR"; tempId: string; content: string; isVoice: boolean; timestamp: string; fallback: string }
  | { type: "SEND_LIMIT" }
  | { type: "LOAD_MORE_START" }
  | { type: "LOAD_MORE_DONE"; messages: Message[] }
  | { type: "LOAD_MORE_FAIL" }
  | { type: "NEW_CHAT"; welcomeMsg: Message }
  | { type: "TOGGLE_VOICE" }
  | { type: "DISMISS_LIMIT" }
  | { type: "DISMISS_CRISIS" }
  | { type: "SHOW_FLOATING_CRISIS" }
  | { type: "DISMISS_FLOATING_CRISIS" };

const STREAMING_ID = "streaming_ai";
const MAX_VISIBLE = 50;
const LIMIT_HIT_KEY = "mg_chat_limit_hit";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

/** Fetch with automatic JWT refresh on 401 — mirrors lib/api.ts Axios interceptor */
async function authFetch(url: string, init?: RequestInit): Promise<Response> {
  const token = getToken() ?? "";
  const res = await fetch(url, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${token}` } });
  if (res.status !== 401) return res;
  // Try refresh
  const { getRefreshToken, setToken, setRefreshToken, clearStorage } = await import("@/lib/storage");
  const refreshToken = getRefreshToken();
  if (!refreshToken) { clearStorage(); if (typeof window !== "undefined") window.location.href = "/login"; return res; }
  try {
    const rr = await fetch(`${API_BASE}/auth/refresh`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ refreshToken }) });
    if (!rr.ok) throw new Error("refresh failed");
    const rd = await rr.json();
    setToken(rd.data.token);
    setRefreshToken(rd.data.refreshToken);
    return fetch(url, { ...init, headers: { ...init?.headers, Authorization: `Bearer ${rd.data.token}` } });
  } catch {
    clearStorage();
    if (typeof window !== "undefined") window.location.href = "/login";
    return res;
  }
}

function formatTime(d?: string | Date): string {
  return (d ? new Date(d) : new Date()).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
}
function generateSessionId(): string {
  return `session_anon_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
function makeWelcome(): Message {
  return { id: "init", role: "assistant", content: "Hey, I'm really glad you're here.\n\nThis is your safe space. You can share whatever's on your mind.\n\nHow are you feeling right now?", emotion: "neutral", timestamp: formatTime() };
}
function readLimitHit(): boolean {
  if (typeof window === "undefined") return false;
  try { const r = sessionStorage.getItem(LIMIT_HIT_KEY); if (!r) return false; const { value, date } = JSON.parse(r); return value === true && date === new Date().toDateString(); } catch { return false; }
}
function writeLimitHit(hit: boolean) {
  if (typeof window === "undefined") return;
  try { if (hit) sessionStorage.setItem(LIMIT_HIT_KEY, JSON.stringify({ value: true, date: new Date().toDateString() })); else sessionStorage.removeItem(LIMIT_HIT_KEY); } catch {}
}

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case "HISTORY_LOADED": return { ...state, messages: action.messages, sessionId: action.sessionId, hasMore: action.hasMore, loadState: "ready" };
    case "HISTORY_FAILED": return { ...state, loadState: "ready" };
    case "SEND_START": return { ...state, isAiTyping: true, messages: [...state.messages, { id: action.tempId, role: "user", content: action.content, emotion: "neutral", timestamp: action.timestamp, isVoice: action.isVoice }] };
    case "STREAM_USER_ACK": {
      const without = state.messages.filter(m => m.id !== action.tempId);
      // Don't touch showCrisis here — crisis is only known after AI responds (STREAM_DONE)
      return { ...state, messages: [...without, action.userMsg, { id: STREAMING_ID, role: "assistant", content: "", emotion: "neutral", timestamp: formatTime(), streaming: true }], sessionId: action.sessionId };
    }
    case "STREAM_TOKEN": return { ...state, messages: state.messages.map(m => m.id === STREAMING_ID ? { ...m, content: m.content + action.token } : m) };
    case "STREAM_DONE": return { ...state, isAiTyping: false, messages: state.messages.map(m => m.id === STREAMING_ID ? { ...action.aiMsg, streaming: false } : m), sessionId: action.sessionId, showCrisis: action.crisis, showFloatingCrisis: action.crisis ? state.showFloatingCrisis : false, lastAiResponse: action.aiContent };
    case "SEND_SUCCESS": { const w = state.messages.filter(m => m.id !== action.tempId && m.id !== STREAMING_ID); return { ...state, isAiTyping: false, messages: [...w, action.userMsg, action.aiMsg], sessionId: action.sessionId, showCrisis: action.crisis, showFloatingCrisis: action.crisis ? state.showFloatingCrisis : false, lastAiResponse: action.aiContent }; }
    case "SEND_ERROR": { const w = state.messages.filter(m => m.id !== action.tempId && m.id !== STREAMING_ID); return { ...state, isAiTyping: false, showFloatingCrisis: false, messages: [...w, { id: action.tempId, role: "user", content: action.content, emotion: "neutral", timestamp: action.timestamp, isVoice: action.isVoice }, { id: `err_${Date.now()}`, role: "assistant", content: action.fallback, emotion: "neutral", timestamp: formatTime() }], lastAiResponse: action.fallback }; }
    case "SEND_LIMIT": return { ...state, isAiTyping: false, limitHit: true, messages: state.messages.filter(m => m.id !== STREAMING_ID) };
    case "LOAD_MORE_START": return { ...state, loadingMore: true };
    case "LOAD_MORE_DONE": return { ...state, loadingMore: false, hasMore: false, messages: action.messages };
    case "LOAD_MORE_FAIL": return { ...state, loadingMore: false };
    case "NEW_CHAT": return { ...state, messages: [action.welcomeMsg], sessionId: null, showCrisis: false, showFloatingCrisis: false, limitHit: false, hasMore: false, isAiTyping: false };
    case "TOGGLE_VOICE": return { ...state, showVoice: !state.showVoice };
    case "DISMISS_LIMIT": return { ...state, limitHit: false };
    case "DISMISS_CRISIS": return { ...state, showCrisis: false };
    case "SHOW_FLOATING_CRISIS": return { ...state, showFloatingCrisis: true };
    case "DISMISS_FLOATING_CRISIS": return { ...state, showFloatingCrisis: false };
    default: return state;
  }
}

export default function ChatWindow() {
  const [state, dispatch] = useReducer(chatReducer, undefined, () => ({
    messages: [makeWelcome()], loadState: "loading" as LoadState, sessionId: null,
    isAiTyping: false, lastAiResponse: null, showVoice: false, showCrisis: false,
    showFloatingCrisis: false, limitHit: readLimitHit(), hasMore: false, loadingMore: false,
  }));

  const [showSummary, setShowSummary] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const loadMoreTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  const isAiTypingRef = useRef(false);
  const limitHitRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const optimisticSessionId = useRef<string>(generateSessionId());

  useEffect(() => { sessionIdRef.current = state.sessionId; }, [state.sessionId]);
  useEffect(() => { isAiTypingRef.current = state.isAiTyping; }, [state.isAiTyping]);
  useEffect(() => { limitHitRef.current = state.limitHit; }, [state.limitHit]);
  useEffect(() => { loadingMoreRef.current = state.loadingMore; }, [state.loadingMore]);
  useEffect(() => { writeLimitHit(state.limitHit); }, [state.limitHit]);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, []);

  // Only auto-scroll when user is already near the bottom — prevents jumping while reading history
  const scrollToBottomIfNear = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distFromBottom < 120) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    // On new messages: scroll only if near bottom (streaming tokens shouldn't force-scroll)
    scrollToBottomIfNear();
  }, [state.messages, scrollToBottomIfNear]);

  // On send start: always scroll to bottom so user sees their own message
  useEffect(() => {
    if (state.isAiTyping) scrollToBottom();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.isAiTyping]);

  // Floating crisis banner: show when user scrolls up while crisis is active
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
      if (!atBottom && state.showCrisis && !state.showFloatingCrisis) dispatch({ type: "SHOW_FLOATING_CRISIS" });
      if (atBottom && state.showFloatingCrisis) dispatch({ type: "DISMISS_FLOATING_CRISIS" });
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [state.showCrisis, state.showFloatingCrisis]);

  // Load latest session on mount
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const r = await authFetch(`${API_BASE}/chat/sessions`);
        if (!r.ok || cancelled) { dispatch({ type: "HISTORY_FAILED" }); return; }
        const json = await r.json();
        const sessions: any[] = json?.data?.sessions || [];
        if (sessions.length > 0) {
          const sid = sessions[0]._id || sessions[0].sessionId;
          if (!sid) { dispatch({ type: "HISTORY_FAILED" }); return; }
          const r2 = await authFetch(`${API_BASE}/chat/history/${sid}`);
          if (cancelled) return;
          const j2 = await r2.json();
          const msgs: any[] = j2?.data?.messages || [];
          if (msgs.length > 0) {
            optimisticSessionId.current = sid;
            dispatch({ type: "HISTORY_LOADED", messages: msgs.slice(-20).map((m: any) => ({ id: m._id, role: m.role, content: m.content, emotion: m.dominantEmotion || "neutral", timestamp: formatTime(m.createdAt) })), sessionId: sid, hasMore: msgs.length >= 20 });
            return;
          }
        }
        dispatch({ type: "HISTORY_FAILED" });
      } catch { if (!cancelled) dispatch({ type: "HISTORY_FAILED" }); }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const loadEarlierMessages = useCallback(() => {
    const sid = sessionIdRef.current;
    if (!sid || loadingMoreRef.current) return;
    if (loadMoreTimer.current) clearTimeout(loadMoreTimer.current);
    loadMoreTimer.current = setTimeout(async () => {
      dispatch({ type: "LOAD_MORE_START" });
      try {
        const r = await authFetch(`${API_BASE}/chat/history/${sid}`);
        const j = await r.json();
        const msgs: any[] = j?.data?.messages || [];
        dispatch({ type: "LOAD_MORE_DONE", messages: msgs.map((m: any) => ({ id: m._id, role: m.role, content: m.content, emotion: m.dominantEmotion || "neutral", timestamp: formatTime(m.createdAt) })) });
      } catch { dispatch({ type: "LOAD_MORE_FAIL" }); }
    }, 300);
  }, []);

  // SSE streaming send using fetch + ReadableStream (supports auth header)
  // Uses manual token refresh on 401 to match the Axios interceptor behavior
  const handleSend = useCallback(async function sendMessage(message: string, isVoice = false) {
    const trimmed = message.trim();
    if (!trimmed || isAiTypingRef.current || limitHitRef.current) return;
    const tempId = `temp_${Date.now()}`;
    const timestamp = formatTime();
    const activeSessionId = sessionIdRef.current ?? optimisticSessionId.current;
    dispatch({ type: "SEND_START", tempId, content: trimmed, isVoice, timestamp });

    try {
      const params = new URLSearchParams({ message: trimmed, sessionId: activeSessionId });
      // authFetch handles 401 + JWT refresh automatically
      const response = await authFetch(`${API_BASE}/chat/stream?${params}`, {
        headers: { Accept: "text/event-stream" },
      });

      if (!response.ok || !response.body) {
        const errJson = await response.json().catch(() => ({}));
        if (response.status === 429 && (errJson as any)?.upgradeRequired) { dispatch({ type: "SEND_LIMIT" }); return; }
        throw new Error(`HTTP ${response.status}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.startsWith("event: ")) { currentEvent = line.slice(7).trim(); continue; }
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (!raw) continue;
          try {
            const p = JSON.parse(raw);
            if (currentEvent === "token") {
              dispatch({ type: "STREAM_TOKEN", token: p.token ?? "" });
            } else if (currentEvent === "limit") {
              dispatch({ type: "SEND_LIMIT" }); reader.cancel(); return;
            } else if (currentEvent === "user_message") {
              const sid = p.sessionId || activeSessionId;
              optimisticSessionId.current = sid;
              dispatch({ type: "STREAM_USER_ACK", tempId, userMsg: { id: p.id || tempId, role: "user", content: trimmed, emotion: p.analysis?.dominantEmotion || "neutral", timestamp, isVoice }, sessionId: sid, crisis: p.analysis?.crisis?.requiresIntervention || false });
            } else if (currentEvent === "done") {
              const sid = p.sessionId || activeSessionId;
              optimisticSessionId.current = sid;
              dispatch({ type: "STREAM_DONE", aiMsg: { id: p.aiResponse?.id || `ai_${Date.now()}`, role: "assistant", content: p.aiResponse?.content || "", emotion: p.analysis?.dominantEmotion || "neutral", timestamp: formatTime(p.aiResponse?.timestamp) }, sessionId: sid, crisis: p.analysis?.crisis?.requiresIntervention || false, aiContent: p.aiResponse?.content || "" });
            } else if (currentEvent === "error") {
              throw new Error(p.message || "stream error");
            }
            currentEvent = "";
          } catch (pe: any) { if (pe?.message === "stream error") throw pe; }
        }
      }
    } catch {
      dispatch({ type: "SEND_ERROR", tempId, content: trimmed, isVoice, timestamp, fallback: "Sorry, kuch technical issue aa gaya. Ek second ruk — phir try karo." });
    }
  }, []);

  const handleVoiceTranscript = useCallback((t: string) => handleSend(t, true), [handleSend]);
  const handleNewChat = useCallback(() => { optimisticSessionId.current = generateSessionId(); dispatch({ type: "NEW_CHAT", welcomeMsg: makeWelcome() }); }, []);
  const handleShowSummary = useCallback(() => {
    if (state.sessionId && state.messages.length >= 4) {
      setShowSummary(true);
    }
  }, [state.sessionId, state.messages.length]);
  
  const visible = state.messages.slice(-MAX_VISIBLE);
  const promptsDisabled = state.isAiTyping || state.limitHit;
  const canShowSummary = state.sessionId && state.messages.length >= 4 && !state.isAiTyping;

  return (
    <div data-testid="chat-window" className="flex flex-col rounded-[2.5rem] border border-slate-200 bg-white shadow-xl overflow-hidden" style={{ minHeight: "520px", height: "100%" }}>
      {state.showFloatingCrisis && <CrisisBanner variant="alert" onDismiss={() => dispatch({ type: "DISMISS_FLOATING_CRISIS" })} />}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-indigo-600 text-xl shadow-lg shadow-primary/20">
            🧠
            <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" /></span>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">MindGuard AI</p>
            <p className="text-xs font-semibold text-emerald-500">{state.loadState === "loading" ? "Connecting..." : state.isAiTyping ? "Typing..." : "Online · Ready to listen"}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canShowSummary && (
            <button 
              onClick={handleShowSummary}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 transition-colors" 
              aria-label="Session summary"
            >
              <FileText className="h-3 w-3" />
              Summary
            </button>
          )}
          <button onClick={handleNewChat} className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-500 hover:bg-slate-100 transition-colors" aria-label="New chat">
            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" /></svg>New
          </button>
          <button onClick={() => dispatch({ type: "TOGGLE_VOICE" })} aria-pressed={state.showVoice} className={`flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition-all ${state.showVoice ? "border-violet-200 bg-violet-50 text-violet-600" : "border-slate-200 bg-slate-50 text-slate-500 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600"}`}>
            <Mic className="h-3.5 w-3.5" />{state.showVoice ? "Hide Voice" : "Voice"}
          </button>
        </div>
      </div>
      {state.showVoice && (
        <div className="shrink-0 border-b border-slate-100 bg-gradient-to-b from-violet-50/40 to-white px-4 py-4">
          <VoiceAssistant onTranscript={handleVoiceTranscript} aiResponse={state.lastAiResponse} isAiTyping={state.isAiTyping} onClose={() => dispatch({ type: "TOGGLE_VOICE" })} />
        </div>
      )}
      <div className="shrink-0 flex flex-wrap gap-2 border-b border-slate-50 px-5 py-3">
        {quickPrompts.map(p => <button key={p} onClick={() => handleSend(p)} disabled={promptsDisabled} className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-500 hover:border-primary/30 hover:bg-primary/5 hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all">{p}</button>)}
      </div>
      <div ref={scrollRef} data-testid="chat-messages" className="flex-1 overflow-y-auto px-5 py-5">
        {state.loadState === "loading" && <div className="flex justify-center mb-4"><span className="text-xs text-slate-400 animate-pulse">Loading conversation history…</span></div>}
        {state.hasMore && state.loadState === "ready" && (
          <div className="flex justify-center mb-4">
            <button onClick={loadEarlierMessages} disabled={state.loadingMore} className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-50 disabled:opacity-50">{state.loadingMore ? "Loading..." : "Load earlier messages"}</button>
          </div>
        )}
        <div className="space-y-4">
          {visible.map(msg => <ChatBubble key={msg.id} role={msg.role} content={msg.content} emotion={msg.emotion} timestamp={msg.timestamp} isVoice={msg.isVoice} streaming={msg.streaming} />)}
          {state.isAiTyping && !visible.find(m => m.id === STREAMING_ID) && (
            <div className="flex items-end gap-3" data-testid="ai-typing" aria-live="polite">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-indigo-100 text-sm">🧠</div>
              <div className="rounded-[1.5rem] rounded-bl-sm border border-slate-100 bg-white px-5 py-3.5 shadow-sm">
                <div className="flex items-center gap-1.5"><span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:0ms]" /><span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:160ms]" /><span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:320ms]" /></div>
              </div>
            </div>
          )}
        </div>
      </div>
      {state.showCrisis && <div className="shrink-0 px-5 pb-3" data-testid="crisis-support-section"><CrisisSupportCard onDismiss={() => dispatch({ type: "DISMISS_CRISIS" })} /></div>}
      {state.limitHit && (
        <div className="shrink-0 mx-5 mb-3 rounded-2xl border border-violet-200 bg-violet-50 p-4" data-testid="limit-banner">
          <div className="flex items-start gap-3">
            <Zap className="h-5 w-5 text-violet-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-bold text-violet-900">Daily limit reached</p>
              <p className="text-xs text-violet-600 mt-0.5">You have used your 20 free AI chats today. Upgrade to Plus for unlimited conversations.</p>
              <div className="mt-3 flex gap-2">
                <Link href="/upgrade"><button className="rounded-xl gradient-brand px-4 py-1.5 text-xs font-bold text-white">Upgrade to Plus</button></Link>
                <button onClick={() => dispatch({ type: "DISMISS_LIMIT" })} className="rounded-xl border border-violet-200 px-4 py-1.5 text-xs font-semibold text-violet-600">Dismiss</button>
              </div>
            </div>
          </div>
        </div>
      )}
      <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4">
        <ChatInput onSend={handleSend} disabled={state.limitHit} isSending={state.isAiTyping} />
      </div>
      
      {/* Session Summary Modal */}
      {showSummary && state.sessionId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto">
            <SessionSummary 
              sessionId={state.sessionId} 
              onClose={() => setShowSummary(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

