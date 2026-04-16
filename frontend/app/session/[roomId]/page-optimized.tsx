"use client";

import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import AuthGuard from "@/components/auth/AuthGuard";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { Button } from "@/components/ui/button";
import {
  Mic, MicOff, Video, VideoOff, Phone, MessageSquare,
  AlertTriangle, FileText, CheckCircle2, ScrollText
} from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";

// ============================================================================
// DYNAMIC IMPORTS - Lazy load heavy components
// ============================================================================

// Video frame - loads after initial render
const VideoFrame = dynamic(
  () => import("@/components/session/VideoFrame").then(mod => mod.VideoFrame),
  {
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    ),
    ssr: false
  }
);

// Session panels - load only when opened
const ChatPanel = dynamic(
  () => import("@/components/session/SessionPanels").then(mod => mod.ChatPanel),
  { loading: () => <div className="w-72 bg-slate-800 animate-pulse" />, ssr: false }
);

const NotesPanel = dynamic(
  () => import("@/components/session/SessionPanels").then(mod => mod.NotesPanel),
  { loading: () => <div className="w-80 bg-slate-800 animate-pulse" />, ssr: false }
);

const TranscriptPanel = dynamic(
  () => import("@/components/session/SessionPanels").then(mod => mod.TranscriptPanel),
  { loading: () => <div className="w-72 bg-slate-800 animate-pulse" />, ssr: false }
);

// ============================================================================
// TYPES
// ============================================================================

type ChatMsg = { id: string; sender: string; text: string; time: string };
type TranscriptLine = { speaker: string; text: string; time: string };

declare global {
  interface Window { SpeechRecognition: any; webkitSpeechRecognition: any; }
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function SessionRoomPage() {
  return (
    <Suspense fallback={
      <div className="flex h-screen items-center justify-center bg-slate-900">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    }>
      <SessionRoomContent />
    </Suspense>
  );
}

function SessionRoomContent() {
  const { roomId } = useParams<{ roomId: string }>();
  const searchParams = useSearchParams();
  const bookingId = searchParams.get("bookingId");

  const [micOn, setMicOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [showChat, setShowChat] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMsg[]>([{
    id: "1", sender: "System",
    text: "Session started. Your conversation is private and secure.",
    time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
  }]);
  const [sessionTime, setSessionTime] = useState(0);
  const [ended, setEnded] = useState(false);
  const [notes, setNotes] = useState({ subjective: "", objective: "", assessment: "", plan: "" });
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
  const [isTranscribing, setIsTranscribing] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recognitionRef = useRef<any>(null);

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  useEffect(() => {
    timerRef.current = setInterval(() => setSessionTime(t => t + 1), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    return () => { recognitionRef.current?.stop(); };
  }, []);

  const toggleTranscription = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Live transcription requires Chrome or Edge browser.");
      return;
    }
    if (isTranscribing) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsTranscribing(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-IN";
    recognition.onresult = (event: any) => {
      const last = event.results[event.results.length - 1];
      if (last.isFinal) {
        const text = last[0].transcript.trim();
        if (text) setTranscript(prev => [...prev, {
          speaker: "You", text,
          time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
        }]);
      }
    };
    recognition.onerror = () => setIsTranscribing(false);
    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        try { recognition.start(); } catch { setIsTranscribing(false); }
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
    setIsTranscribing(true);
    setShowTranscript(true);
    setShowChat(false);
    setShowNotes(false);
  }, [isTranscribing]);

  const sendMessage = () => {
    if (!chatInput.trim()) return;
    setMessages(prev => [...prev, {
      id: Date.now().toString(), sender: "You", text: chatInput.trim(),
      time: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    }]);
    setChatInput("");
  };

  const saveNotes = async () => {
    if (!bookingId) return;
    setSavingNotes(true);
    try {
      await api.put(`/sessions/${bookingId}/doctor-notes`, notes);
      setNotesSaved(true);
      setTimeout(() => setNotesSaved(false), 3000);
    } catch { /* silent */ }
    finally { setSavingNotes(false); }
  };

  const endSession = async () => {
    recognitionRef.current?.stop();
    if (timerRef.current) clearInterval(timerRef.current);
    if (bookingId) {
      try {
        if (transcript.length > 0) {
          const transcriptText = transcript.map(l => `${l.speaker} [${l.time}]: ${l.text}`).join("\n");
          await api.put(`/sessions/${bookingId}/doctor-notes`, { ...notes, transcript: transcriptText }).catch(() => {});
        }
        await api.post(`/sessions/${bookingId}/complete`);
      } catch { /* silent */ }
    }
    setEnded(true);
  };

  const safeRoomId = roomId?.replace(/[^a-zA-Z0-9_-]/g, "") || "";
  const dailyDomain = process.env.NEXT_PUBLIC_DAILY_DOMAIN;
  const iframeUrl = dailyDomain && safeRoomId
    ? `https://${dailyDomain}.daily.co/${safeRoomId}`
    : null;

  if (ended) return (
    <ErrorBoundary>
      <AuthGuard>
        <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
              <CheckCircle2 className="h-7 w-7 text-emerald-500" />
            </div>
            <h2 className="mb-2 text-xl text-slate-900" style={{ fontWeight: 800 }}>Session Ended</h2>
            <p className="mb-1 text-sm text-slate-500">Duration: {fmt(sessionTime)}</p>
            <p className="mb-6 text-xs text-slate-400">
              Your AI session summary is being generated. Check your bookings in a few moments.
            </p>
            <div className="flex flex-col gap-3">
              {bookingId && (
                <Link href={`/bookings/${bookingId}/summary`}>
                  <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    View Session Summary
                  </Button>
                </Link>
              )}
              <Link href="/bookings">
                <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                  My Sessions
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                  Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </main>
      </AuthGuard>
    </ErrorBoundary>
  );

  return (
    <ErrorBoundary>
      <AuthGuard>
        <main className="flex h-screen flex-col bg-slate-900 overflow-hidden">
          {/* Top bar */}
          <div className="flex shrink-0 items-center justify-between px-4 py-3 bg-slate-800/80">
            <div className="flex items-center gap-3">
              <div className="flex h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-slate-300" style={{ fontWeight: 600 }}>MindGuard Care · Secure Session</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-slate-700 px-3 py-1 text-xs text-slate-300 font-mono" style={{ fontWeight: 700 }}>
                {fmt(sessionTime)}
              </span>
              <span className="text-[10px] text-slate-500 hidden sm:block">Room: {roomId?.slice(0, 12)}...</span>
            </div>
          </div>

          {/* Main area */}
          <div className="flex flex-1 overflow-hidden">
            {/* Video area - Lazy Loaded */}
            <div className="relative flex flex-1 items-center justify-center bg-slate-900">
              <VideoFrame iframeUrl={iframeUrl} videoOn={videoOn} />

              {/* Emergency button */}
              <button
                onClick={() => setShowEmergency(true)}
                className="absolute top-4 right-4 flex items-center gap-1.5 rounded-xl bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/30 transition-colors"
                style={{ fontWeight: 600 }}
              >
                <AlertTriangle className="h-3.5 w-3.5" /> Emergency
              </button>
            </div>

            {/* Chat panel - Lazy Loaded */}
            {showChat && (
              <ChatPanel
                messages={messages}
                chatInput={chatInput}
                onChatInputChange={setChatInput}
                onSendMessage={sendMessage}
                onClose={() => setShowChat(false)}
              />
            )}

            {/* SOAP Notes panel - Lazy Loaded */}
            {showNotes && (
              <NotesPanel
                notes={notes}
                onNotesChange={(field, value) => setNotes(n => ({ ...n, [field]: value }))}
                onSave={saveNotes}
                saving={savingNotes}
                saved={notesSaved}
                bookingId={bookingId}
                onClose={() => setShowNotes(false)}
              />
            )}

            {/* Live Transcript panel - Lazy Loaded */}
            {showTranscript && (
              <TranscriptPanel
                transcript={transcript}
                isTranscribing={isTranscribing}
                onToggleTranscription={toggleTranscription}
                onClose={() => setShowTranscript(false)}
              />
            )}
          </div>

          {/* Controls */}
          <div className="flex shrink-0 items-center justify-center gap-3 bg-slate-800/80 py-4">
            <button
              onClick={() => setMicOn(m => !m)}
              className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                micOn ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-red-500 text-white hover:bg-red-600"
              }`}
            >
              {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </button>
            <button
              onClick={() => setVideoOn(v => !v)}
              className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                videoOn ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-red-500 text-white hover:bg-red-600"
              }`}
            >
              {videoOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
            </button>
            <button
              onClick={() => { setShowChat(c => !c); setShowNotes(false); setShowTranscript(false); }}
              className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                showChat ? "bg-primary text-white" : "bg-slate-700 text-white hover:bg-slate-600"
              }`}
            >
              <MessageSquare className="h-5 w-5" />
            </button>
            <button
              onClick={() => { setShowNotes(n => !n); setShowChat(false); setShowTranscript(false); }}
              className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                showNotes ? "bg-amber-500 text-white" : "bg-slate-700 text-white hover:bg-slate-600"
              }`}
            >
              <FileText className="h-5 w-5" />
            </button>
            <button
              onClick={() => { setShowTranscript(t => !t); setShowChat(false); setShowNotes(false); }}
              className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${
                showTranscript ? "bg-violet-500 text-white" : "bg-slate-700 text-white hover:bg-slate-600"
              }`}
            >
              <ScrollText className="h-5 w-5" />
            </button>
            <button
              onClick={endSession}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-all"
            >
              <Phone className="h-5 w-5 rotate-[135deg]" />
            </button>
          </div>

          {/* Emergency modal */}
          {showEmergency && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4">
              <div className="w-full max-w-sm rounded-2xl bg-white p-6">
                <div className="mb-4 flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-500" />
                  <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>Emergency Resources</p>
                </div>
                <div className="space-y-2 mb-4">
                  {[
                    { name: "iCall", number: "9152987821", hours: "Mon-Sat 8am-10pm" },
                    { name: "Vandrevala Foundation", number: "1860-2662-345", hours: "24/7" },
                    { name: "Emergency", number: "112", hours: "24/7" },
                  ].map(h => (
                    <a
                      key={h.name}
                      href={`tel:${h.number}`}
                      className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 hover:bg-slate-100 transition-colors"
                    >
                      <div>
                        <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{h.name}</p>
                        <p className="text-[10px] text-slate-400">{h.hours}</p>
                      </div>
                      <p className="text-sm text-primary" style={{ fontWeight: 800 }}>{h.number}</p>
                    </a>
                  ))}
                </div>
                <Button
                  onClick={() => setShowEmergency(false)}
                  variant="outline"
                  className="w-full h-9 rounded-xl text-xs border-slate-200"
                  style={{ fontWeight: 600 }}
                >
                  Close
                </Button>
              </div>
            </div>
          )}
        </main>
      </AuthGuard>
    </ErrorBoundary>
  );
}
