"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { useSocket } from "@/context/SocketContext";
import { getStoredUser } from "@/lib/storage";
import { Send, Users, ArrowLeft } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const ROOMS = [
  { id: "exam-stress",   name: "Exam Stress",       emoji: "📚", desc: "JEE, NEET, boards — share the pressure",    color: "bg-indigo-50 border-indigo-100" },
  { id: "anxiety",       name: "Anxiety Support",   emoji: "💙", desc: "For those dealing with anxiety daily",       color: "bg-sky-50 border-sky-100" },
  { id: "loneliness",    name: "Loneliness",         emoji: "🌙", desc: "You're not alone in feeling alone",          color: "bg-violet-50 border-violet-100" },
  { id: "relationships", name: "Relationships",      emoji: "💔", desc: "Family, friends, heartbreak",               color: "bg-rose-50 border-rose-100" },
  { id: "motivation",    name: "Motivation",         emoji: "🔥", desc: "Lift each other up",                        color: "bg-amber-50 border-amber-100" },
  { id: "gratitude",     name: "Gratitude",          emoji: "✨", desc: "Share what's going well",                   color: "bg-emerald-50 border-emerald-100" },
];

type Msg = { id: string; user: string; name: string; avatar: string; text: string; time: string };

export default function GroupsPage() {
  const { socket } = useSocket();
  const [room, setRoom] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [onlineCount, setOnlineCount] = useState(0);
  const user = getStoredUser();
  const bottomRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  useEffect(() => {
    if (!socket || !room) return;
    socket.emit("join_room", { room, userId: user?.id, name: user?.displayName, avatar: user?.avatar });
    socket.on("room_message", (msg: Msg) => setMessages(prev => [...prev.slice(-99), msg]));
    socket.on("room_users", (count: number) => setOnlineCount(count));
    socket.on("room_history", (history: Msg[]) => setMessages(history));
    return () => { socket.emit("leave_room", { room }); socket.off("room_message"); socket.off("room_users"); socket.off("room_history"); };
  }, [socket, room]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendMessage = useCallback(() => {
    if (!input.trim() || !socket || !room) return;
    socket.emit("room_message", { room, text: input.trim(), userId: user?.id, name: user?.displayName || "Anonymous", avatar: user?.avatar || "🦋" });
    setInput("");
  }, [input, socket, room, user]);

  const joinRoom = (id: string) => { setRoom(id); setMessages([]); };
  const leaveRoom = () => { if (socket && room) socket.emit("leave_room", { room }); setRoom(null); setMessages([]); };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-3xl py-6">
            <div className="mb-5">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("groups.title")}</h1>
              <p className="text-xs text-slate-500">Anonymous real-time group chat. AI-moderated. Safe space.</p>
            </div>

            {!room ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  <p className="text-xs text-slate-600" style={{ fontWeight: 500 }}>Anonymous · AI-moderated · Safe space</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {ROOMS.map(r => (
                    <button key={r.id} onClick={() => joinRoom(r.id)}
                      className={`card card-hover p-5 text-left border ${r.color}`}>
                      <div className="text-3xl mb-2">{r.emoji}</div>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{r.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">{r.desc}</p>
                      <p className="mt-3 text-xs text-primary" style={{ fontWeight: 600 }}>{t("groups.join")} →</p>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="card overflow-hidden" style={{ height: "560px" }}>
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3">
                  <div className="flex items-center gap-2.5">
                    <button onClick={leaveRoom} className="text-slate-400 hover:text-slate-600 transition-colors">
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <span className="text-xl">{ROOMS.find(r => r.id === room)?.emoji}</span>
                    <div>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{ROOMS.find(r => r.id === room)?.name}</p>
                      <p className="flex items-center gap-1 text-[10px] text-slate-400">
                        <Users className="h-3 w-3" /> {onlineCount} online
                      </p>
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3" style={{ height: "calc(560px - 120px)" }}>
                  {messages.length === 0 && (
                    <div className="flex h-full items-center justify-center">
                      <p className="text-xs text-slate-400 text-center">Be the first to share. This is a safe, anonymous space. 💙</p>
                    </div>
                  )}
                  {messages.map(m => {
                    const isMe = m.user === user?.id;
                    return (
                      <div key={m.id} className={`flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"}`}>
                        {!isMe && (
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-sm overflow-hidden">
                            {m.avatar && (m.avatar.startsWith("http://") || m.avatar.startsWith("https://")) ? (
                              <img src={m.avatar} alt="" className="h-full w-full object-cover" />
                            ) : (
                              m.avatar || "🦋"
                            )}
                          </div>
                        )}
                        <div className={`flex max-w-[70%] flex-col gap-1 ${isMe ? "items-end" : "items-start"}`}>
                          {!isMe && <p className="px-1 text-[10px] text-slate-400" style={{ fontWeight: 600 }}>{m.name}</p>}
                          <div className={`rounded-xl px-3.5 py-2 text-xs ${isMe ? "rounded-br-sm bg-primary text-white" : "rounded-bl-sm border border-slate-100 bg-white text-slate-700"}`}>
                            {m.text}
                          </div>
                          <p className="px-1 text-[10px] text-slate-400">{m.time}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={bottomRef} />
                </div>

                {/* Input */}
                <div className="shrink-0 border-t border-slate-100 px-4 py-3 flex gap-2">
                  <input value={input} onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") sendMessage(); }}
                    placeholder="Share something gently..."
                    maxLength={500}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs outline-none focus:bg-white focus:border-primary transition-colors" />
                  <Button onClick={sendMessage} disabled={!input.trim()} size="icon" className="h-9 w-9 rounded-xl gradient-brand border-0 shrink-0">
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
