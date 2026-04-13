"use client";

import { useEffect, useRef, useState, useCallback, Suspense } from "react";
import { useParams, useSearchParams } from "next/navigation";
import AuthGuard from "@/components/auth/AuthGuard";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import { Button } from "@/components/ui/button";
import {
  Mic, MicOff, Video, VideoOff, Phone, MessageSquare,
  X, Send, AlertTriangle, FileText, CheckCircle2, ScrollText
} from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";

type ChatMsg = { id: string; sender: string; text: string; time: string };
type TranscriptLine = { speaker: string; text: string; time: string };

declare global {
  interface Window { SpeechRecognition: any; webkitSpeechRecognition: any; }
}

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
  const chatBottomRef = useRef<HTMLDivElement>(null);
  const transcriptBottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, "0")}:${(s % 60).toString().padStart(2, "0")}`;

  useEffect(() => {
    timerRef.current = setInterval(() => setSessionTime(t => t + 1), 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => { chatBottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);
  useEffect(() => { transcriptBottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [transcript]);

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

  // Validate roomId — only allow alphanumeric, hyphens, underscores (Daily.co room name format)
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
          {/* Video area */}
          <div className="relative flex flex-1 items-center justify-center bg-slate-900">
            {iframeUrl ? (
              <iframe
                src={iframeUrl}
                allow="camera; microphone; fullscreen; display-capture; autoplay"
                className="h-full w-full border-0"
                title="Video Session"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900">
                <div className="text-center">
                  <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full gradient-brand text-4xl text-white shadow-brand">
                    🧠
                  </div>
                  <p className="text-sm text-slate-400" style={{ fontWeight: 600 }}>Therapist</p>
                  <p className="text-xs text-slate-500 mt-1">Video room not configured</p>
                  <p className="text-[10px] text-slate-600 mt-1">Set NEXT_PUBLIC_DAILY_DOMAIN to enable video</p>
                </div>
              </div>
            )}

            {/* Self video PiP — only shown when no iframe */}
            {!iframeUrl && (
              <div className="absolute bottom-4 right-4 h-28 w-20 rounded-xl bg-slate-700 border border-slate-600 flex items-center justify-center overflow-hidden shadow-xl">
                {videoOn ? (
                  <div className="flex h-full w-full items-center justify-center bg-slate-600">
                    <span className="text-2xl">👤</span>
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-slate-800">
                    <VideoOff className="h-5 w-5 text-slate-500" />
                  </div>
                )}
                <p className="absolute bottom-1 left-0 right-0 text-center text-[9px] text-slate-400">You</p>
              </div>
            )}

            {/* Emergency */}
            <button onClick={() => setShowEmergency(true)}
              className="absolute top-4 right-4 flex items-center gap-1.5 rounded-xl bg-red-500/20 border border-red-500/30 px-3 py-1.5 text-xs text-red-400 hover:bg-red-500/30 transition-colors"
              style={{ fontWeight: 600 }}>
              <AlertTriangle className="h-3.5 w-3.5" /> Emergency
            </button>
          </div>

          {/* Chat panel */}
          {showChat && (
            <div className="flex w-72 shrink-0 flex-col border-l border-slate-700 bg-slate-800">
              <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
                <p className="text-xs text-slate-300" style={{ fontWeight: 700 }}>Session Chat</p>
                <button onClick={() => setShowChat(false)} className="text-slate-500 hover:text-slate-300">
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
                <input value={chatInput} onChange={e => setChatInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter") sendMessage(); }}
                  placeholder="Type a message..."
                  maxLength={1000}
                  className="flex-1 rounded-lg bg-slate-700 border border-slate-600 px-3 py-2 text-xs text-slate-200 outline-none focus:border-primary placeholder:text-slate-500" />
                <button onClick={sendMessage}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-white hover:opacity-90">
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* SOAP Notes panel */}
          {showNotes && (
            <div className="flex w-80 shrink-0 flex-col border-l border-slate-700 bg-slate-800">
              <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
                <p className="text-xs text-slate-300" style={{ fontWeight: 700 }}>SOAP Notes</p>
                <button onClick={() => setShowNotes(false)} className="text-slate-500 hover:text-slate-300">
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
                      onChange={e => setNotes(n => ({ ...n, [field]: e.target.value }))}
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
                <Button onClick={saveNotes} disabled={savingNotes || !bookingId}
                  className="w-full h-8 rounded-lg text-xs gradient-brand border-0 hover:opacity-90"
                  style={{ fontWeight: 700 }}>
                  {savingNotes ? "Saving..." : notesSaved ? "✓ Saved" : "Save Notes"}
                </Button>
                {!bookingId && (
                  <p className="text-[10px] text-slate-500 text-center mt-1">Add ?bookingId= to URL to save</p>
                )}
              </div>
            </div>
          )}

          {/* Live Transcript panel */}
          {showTranscript && (
            <div className="flex w-72 shrink-0 flex-col border-l border-slate-700 bg-slate-800">
              <div className="flex items-center justify-between border-b border-slate-700 px-4 py-3">
                <div className="flex items-center gap-2">
                  <p className="text-xs text-slate-300" style={{ fontWeight: 700 }}>Live Transcript</p>
                  {isTranscribing && <span className="h-1.5 w-1.5 rounded-full bg-red-400 animate-pulse" />}
                </div>
                <button onClick={() => setShowTranscript(false)} className="text-slate-500 hover:text-slate-300">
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
                <button onClick={toggleTranscription}
                  className={`w-full h-8 rounded-lg text-xs transition-all ${isTranscribing ? "bg-red-500 text-white hover:bg-red-600" : "bg-slate-700 text-slate-300 hover:bg-slate-600"}`}
                  style={{ fontWeight: 700 }}>
                  {isTranscribing ? "Stop Transcription" : "Start Transcription"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Controls */}
        <div className="flex shrink-0 items-center justify-center gap-3 bg-slate-800/80 py-4">
          <button onClick={() => setMicOn(m => !m)}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${micOn ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-red-500 text-white hover:bg-red-600"}`}>
            {micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
          </button>
          <button onClick={() => setVideoOn(v => !v)}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${videoOn ? "bg-slate-700 text-white hover:bg-slate-600" : "bg-red-500 text-white hover:bg-red-600"}`}>
            {videoOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
          </button>
          <button onClick={() => { setShowChat(c => !c); setShowNotes(false); setShowTranscript(false); }}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${showChat ? "bg-primary text-white" : "bg-slate-700 text-white hover:bg-slate-600"}`}>
            <MessageSquare className="h-5 w-5" />
          </button>
          <button onClick={() => { setShowNotes(n => !n); setShowChat(false); setShowTranscript(false); }}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${showNotes ? "bg-amber-500 text-white" : "bg-slate-700 text-white hover:bg-slate-600"}`}>
            <FileText className="h-5 w-5" />
          </button>
          <button onClick={() => { setShowTranscript(t => !t); setShowChat(false); setShowNotes(false); }}
            className={`flex h-12 w-12 items-center justify-center rounded-full transition-all ${showTranscript ? "bg-violet-500 text-white" : "bg-slate-700 text-white hover:bg-slate-600"}`}>
            <ScrollText className="h-5 w-5" />
          </button>
          <button onClick={endSession}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500 text-white hover:bg-red-600 transition-all">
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
                  <a key={h.name} href={`tel:${h.number}`}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 hover:bg-slate-100 transition-colors">
                    <div>
                      <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{h.name}</p>
                      <p className="text-[10px] text-slate-400">{h.hours}</p>
                    </div>
                    <p className="text-sm text-primary" style={{ fontWeight: 800 }}>{h.number}</p>
                  </a>
                ))}
              </div>
              <Button onClick={() => setShowEmergency(false)} variant="outline"
                className="w-full h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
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
