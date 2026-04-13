"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { ArrowLeft, Send, MessageSquare, Wifi, WifiOff } from "lucide-react";
import { getStoredUser } from "@/lib/storage";
import { useSocket } from "@/context/SocketContext";

type Message = { _id: string; senderId: string; senderRole: string; content: string; isRead: boolean; createdAt: string };

export default function MessagesPage() {
  const { id } = useParams<{ id: string }>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const user = getStoredUser();
  const { socket } = useSocket();

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/messages/${id}`);
      setMessages(res.data.data.messages || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Socket.io real-time messaging
  useEffect(() => {
    if (!socket || !id) return;

    const room = `booking_${id}`;
    socket.emit("join_booking_room", { room, userId: user?.id });
    setIsOnline(true);

    socket.on("direct_message", (msg: Message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m._id === msg._id)) return prev;
        return [...prev, msg];
      });
    });

    socket.on("message_read", ({ messageId }: { messageId: string }) => {
      setMessages(prev => prev.map(m => m._id === messageId ? { ...m, isRead: true } : m));
    });

    socket.on("disconnect", () => setIsOnline(false));
    socket.on("connect", () => setIsOnline(true));

    return () => {
      socket.emit("leave_booking_room", { room });
      socket.off("direct_message");
      socket.off("message_read");
    };
  }, [socket, id, user?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput("");
    setSending(true);
    try {
      const res = await api.post(`/messages/${id}`, { content: text });
      const newMsg = res.data.data.message;
      // Optimistically add if socket didn't already deliver it
      setMessages(prev => prev.some(m => m._id === newMsg._id) ? prev : [...prev, newMsg]);
    } catch { setInput(text); }
    finally { setSending(false); }
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-xl mx-auto">
            <Link href="/bookings" className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Sessions
            </Link>

            <div className="flex items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl gradient-brand">
                  <MessageSquare className="h-5 w-5 text-white" />
                </div>
                <div>
                  <h1 className="text-base text-slate-900" style={{ fontWeight: 800 }}>Session Messages</h1>
                  <p className="text-xs text-slate-500">Communicate with your therapist between sessions</p>
                </div>
              </div>
              <div className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] ${isOnline ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-slate-50 text-slate-400"}`} style={{ fontWeight: 600 }}>
                {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
                {isOnline ? "Live" : "Offline"}
              </div>
            </div>

            <div className="card overflow-hidden" style={{ height: "500px" }}>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" style={{ height: "calc(500px - 72px)" }}>
                {loading ? (
                  <div className="flex h-full items-center justify-center">
                    <div className="h-6 w-6 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <MessageSquare className="h-10 w-10 text-slate-300 mb-3" />
                    <p className="text-sm text-slate-400">No messages yet.</p>
                    <p className="text-xs text-slate-400 mt-1">Send a message to your therapist.</p>
                  </div>
                ) : (
                  messages.map(msg => {
                    const isMe = msg.senderId === user?.id;
                    return (
                      <div key={msg._id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${
                          isMe ? "rounded-tr-sm gradient-brand text-white" : "rounded-tl-sm border border-slate-200 bg-white text-slate-700"
                        }`}>
                          <p>{msg.content}</p>
                          <p className={`text-[10px] mt-1 ${isMe ? "text-white/60" : "text-slate-400"}`}>
                            {new Date(msg.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                            {isMe && !msg.isRead && " · Sent"}
                            {isMe && msg.isRead && " · Read"}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Input */}
              <div className="border-t border-slate-100 bg-white px-4 py-3 flex items-end gap-2">
                <textarea value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="Type a message..." rows={1}
                  maxLength={5000}
                  className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-primary focus:bg-white transition-colors" />
                <Button onClick={handleSend} disabled={sending || !input.trim()} size="icon"
                  className="h-9 w-9 shrink-0 rounded-xl gradient-brand border-0 hover:opacity-90">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
