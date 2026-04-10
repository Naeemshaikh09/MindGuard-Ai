"use client";

// v3 - fixed async handleSend
import { useCallback, useEffect, useRef, useState } from "react";
import ChatBubble from "./ChatBubble";
import ChatInput from "./ChatInput";
import CrisisSupportCard from "./CrisisSupportCard";
import VoiceAssistant from "./VoiceAssistant";
import { quickPrompts } from "@/lib/chat-data";
import api from "@/lib/api";
import { Mic, Zap } from "lucide-react";
import Link from "next/link";

type Message = {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  emotion: string;
  timestamp: string;
  isVoice?: boolean;
};

function formatTime(d?: string) {
  return (d ? new Date(d) : new Date()).toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit",
  });
}

const MAX_VISIBLE = 50;

export default function ChatWindow() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "init",
      role: "assistant",
      content: "Hey, I'm really glad you're here. 💙\n\nThis is your safe space — no judgment, no pressure. You can share whatever's on your mind, big or small.\n\nHow are you feeling right now?",
      emotion: "neutral",
      timestamp: formatTime(),
    },
  ]);

  const [showCrisis, setShowCrisis]         = useState(false);
  const [sessionId, setSessionId]           = useState<string | null>(null);
  const [isAiTyping, setIsAiTyping]         = useState(false);
  const [lastAiResponse, setLastAiResponse] = useState<string | null>(null);
  const [showVoice, setShowVoice]           = useState(false);
  const [limitHit, setLimitHit]             = useState(false);
  const [hasMore, setHasMore]               = useState(false);
  const [loadingMore, setLoadingMore]       = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, isAiTyping, scrollToBottom]);

  useEffect(() => {
    async function loadLatestSession() {
      try {
        const res = await api.get("/chat/sessions");
        const sessions = res.data.data.sessions || [];
        if (sessions.length > 0) {
          const latest = sessions[0];
          const msgRes = await api.get(`/chat/history/${latest._id}`);
          const msgs = msgRes.data.data.messages || [];
          if (msgs.length > 0) {
            setMessages(msgs.slice(-20).map((m: any) => ({
              id: m._id, role: m.role, content: m.content,
              emotion: m.dominantEmotion || "neutral", timestamp: formatTime(m.createdAt),
            })));
            setSessionId(latest._id);
            setHasMore(msgs.length >= 20);
          }
        }
      } catch { /* keep default welcome message */ }
    }
    loadLatestSession();
  }, []);

  const loadEarlierMessages = useCallback(async function loadEarlier() {
    if (!sessionId || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await api.get(`/chat/history/${sessionId}`);
      const msgs = res.data.data.messages || [];
      setMessages(msgs.map((m: any) => ({
        id: m._id, role: m.role, content: m.content,
        emotion: m.dominantEmotion || "neutral", timestamp: formatTime(m.createdAt),
      })));
      setHasMore(false);
    } catch { /* silent */ }
    finally { setLoadingMore(false); }
  }, [sessionId, loadingMore]);

  const handleSend = useCallback(async function sendMessage(message: string, isVoice = false) {
    if (!message.trim() || isAiTyping || limitHit) return;

    const tempId = `temp_${Date.now()}`;
    setMessages(prev => [...prev, {
      id: tempId, role: "user", content: message.trim(),
      emotion: "neutral", timestamp: formatTime(), isVoice,
    }]);
    setIsAiTyping(true);

    try {
      const { data } = await api.post("/chat/send", { message, sessionId });
      const p = data.data;
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempId),
        {
          id: p.userMessage.id, role: "user",
          content: p.userMessage.content,
          emotion: p.analysis.dominantEmotion || "neutral",
          timestamp: formatTime(p.userMessage.timestamp),
          isVoice,
        },
        {
          id: p.aiResponse.id, role: "assistant",
          content: p.aiResponse.content,
          emotion: p.analysis.dominantEmotion || "neutral",
          timestamp: formatTime(p.aiResponse.timestamp),
        },
      ]);
      setSessionId(p.sessionId);
      setShowCrisis(p.analysis.crisis?.requiresIntervention || false);
      setLastAiResponse(p.aiResponse.content);
    } catch (err: any) {
      if (err?.response?.status === 429 && err?.response?.data?.upgradeRequired) {
        setLimitHit(true);
        setMessages(prev => prev.filter(m => m.id !== tempId));
        return;
      }
      const errMsg = "Sorry, kuch technical issue aa gaya. Ek second ruk — phir try karo. 💙";
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempId),
        { id: tempId, role: "user", content: message.trim(), emotion: "neutral", timestamp: formatTime(), isVoice },
        { id: `err_${Date.now()}`, role: "assistant", content: errMsg, emotion: "neutral", timestamp: formatTime() },
      ]);
      setLastAiResponse(errMsg);
    } finally {
      setIsAiTyping(false);
    }
  }, [sessionId, isAiTyping, limitHit]);

  const handleVoiceTranscript = useCallback((text: string) => {
    handleSend(text, true);
  }, [handleSend]);

  const visible = messages.slice(-MAX_VISIBLE);

  return (
    <div className="flex flex-col rounded-[2.5rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/50 overflow-hidden" style={{ height: "680px" }}>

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
            <p className="text-xs font-semibold text-emerald-500">Online · Ready to listen</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => {
            setMessages([{
              id: "init", role: "assistant",
              content: "Hey, I'm really glad you're here. 💙\n\nThis is your safe space — no judgment, no pressure. You can share whatever's on your mind, big or small.\n\nHow are you feeling right now?",
              emotion: "neutral", timestamp: formatTime(),
            }]);
            setSessionId(null);
            setShowCrisis(false);
            setLimitHit(false);
            setHasMore(false);
          }}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500 hover:bg-slate-100 transition-colors"
            style={{ fontWeight: 600 }} title="Start new chat">
            <svg className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>
            New
          </button>
          <button onClick={() => setShowVoice(v => !v)}
            className={`flex items-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold transition-all ${showVoice ? "border-violet-200 bg-violet-50 text-violet-600 shadow-sm" : "border-slate-200 bg-slate-50 text-slate-500 hover:border-violet-200 hover:bg-violet-50 hover:text-violet-600"}`}>
            <Mic className="h-3.5 w-3.5" />
            {showVoice ? "Hide Voice" : "Voice"}
          </button>
        </div>
      </div>

      {/* VOICE PANEL */}
      {showVoice && (
        <div className="shrink-0 border-b border-slate-100 bg-gradient-to-b from-violet-50/40 to-white px-4 py-4">
          <VoiceAssistant onTranscript={handleVoiceTranscript} aiResponse={lastAiResponse} isAiTyping={isAiTyping} onClose={() => setShowVoice(false)} />
        </div>
      )}

      {/* QUICK PROMPTS */}
      <div className="shrink-0 flex flex-wrap gap-2 border-b border-slate-50 px-5 py-3">
        {quickPrompts.map(p => (
          <button key={p} onClick={() => handleSend(p)} disabled={isAiTyping || limitHit}
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-500 transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-primary disabled:cursor-not-allowed disabled:opacity-40">
            {p}
          </button>
        ))}
      </div>

      {/* MESSAGES */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-5">
        {hasMore && (
          <div className="flex justify-center mb-4">
            <button onClick={loadEarlierMessages} disabled={loadingMore}
              className="rounded-full border border-slate-200 bg-white px-4 py-1.5 text-xs text-slate-500 hover:bg-slate-50 transition-colors disabled:opacity-50" style={{ fontWeight: 500 }}>
              {loadingMore ? "Loading..." : "Load earlier messages"}
            </button>
          </div>
        )}
        <div className="space-y-4">
          {visible.map(msg => (
            <ChatBubble key={msg.id} role={msg.role} content={msg.content} emotion={msg.emotion} timestamp={msg.timestamp} isVoice={msg.isVoice} />
          ))}
          {isAiTyping && (
            <div className="flex items-end gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-indigo-100 text-sm">🧠</div>
              <div className="rounded-[1.5rem] rounded-bl-sm border border-slate-100 bg-white px-5 py-3.5 shadow-sm">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:0ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:160ms]" />
                  <span className="h-2 w-2 animate-bounce rounded-full bg-primary/50 [animation-delay:320ms]" />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CRISIS CARD */}
      {showCrisis && <div className="shrink-0 px-5 pb-3"><CrisisSupportCard /></div>}

      {/* DAILY LIMIT BANNER */}
      {limitHit && (
        <div className="shrink-0 mx-5 mb-3 rounded-2xl border border-violet-200 bg-violet-50 p-4">
          <div className="flex items-start gap-3">
            <Zap className="h-5 w-5 text-violet-500 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm text-violet-900" style={{ fontWeight: 700 }}>Daily limit reached</p>
              <p className="text-xs text-violet-600 mt-0.5">You've used your 20 free AI chats today. Upgrade to Plus for unlimited conversations.</p>
              <div className="mt-3 flex gap-2">
                <Link href="/upgrade">
                  <button className="rounded-xl gradient-brand px-4 py-1.5 text-xs text-white" style={{ fontWeight: 700 }}>Upgrade to Plus →</button>
                </Link>
                <button onClick={() => setLimitHit(false)} className="rounded-xl border border-violet-200 px-4 py-1.5 text-xs text-violet-600" style={{ fontWeight: 600 }}>Dismiss</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* INPUT */}
      <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4">
        <ChatInput onSend={handleSend} disabled={isAiTyping || limitHit} />
      </div>
    </div>
  );
}
