"use client";

import { useCallback, useRef, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { Send, Heart } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

type Msg = { role: "user" | "ai"; text: string };

const FALLBACKS: Record<string, string[]> = {
  en: ["I hear you. That sounds really heavy. You don't have to carry this alone. What else is on your mind?", "Thank you for trusting me with this. Keep going if you want — I'm right here.", "That's a lot to be dealing with. Your feelings are completely valid. I'm listening."],
  hinglish: ["Yaar, sun raha hoon main. Jo tu feel kar raha hai — woh bilkul valid hai. Aur kya chal raha hai?", "Shukriya share karne ke liye. Main yahan hoon, bata aur.", "Bahut kuch hai tere upar. Koi pressure nahi — main sun raha hoon."],
};

function detectLang(text: string): string {
  if (/[\u0900-\u097F]/.test(text)) return "hi";
  const hinglish = ["yaar","bhai","kya","nahi","haan","theek","accha","bol","kar","raha","mujhe","aur","bas","bata","lagta","ho","gaya","tha","woh","abhi","toh","kaise","hoon","kuch","sab","bahut","thoda","dil","mann","feel"];
  if (hinglish.filter(w => text.toLowerCase().split(/\s+/).includes(w)).length >= 1) return "hinglish";
  return "en";
}

export default function VentPage() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(`vent_${Date.now()}`);
  const bottomRef = useRef<HTMLDivElement>(null);
  const { t } = useLanguage();

  const scroll = () => setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }), 80);

  const handleSend = useCallback(async () => {
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    setMessages(prev => [...prev, { role: "user", text }]);
    setLoading(true);
    scroll();
    try {
      const res = await api.post("/chat/send", { message: `[VENT_MODE] ${text}`, sessionId });
      setMessages(prev => [...prev, { role: "ai", text: res.data.data.aiResponse.content }]);
    } catch {
      const lang = detectLang(text);
      const arr = FALLBACKS[lang] || FALLBACKS.en;
      setMessages(prev => [...prev, { role: "ai", text: arr[Math.floor(Math.random() * arr.length)] }]);
    } finally { setLoading(false); scroll(); }
  }, [input, loading, sessionId]);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-rose-50/30 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-2xl py-6">
            <div className="mb-5 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100">
                <Heart className="h-6 w-6 text-rose-500" />
              </div>
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("vent.title")}</h1>
              <p className="text-xs text-slate-500 mt-1">{t("vent.subtitle")}</p>
              <div className="mt-2 flex items-center justify-center gap-3 text-[10px] text-slate-400">
                <span>🔒 Private</span>
                <span>·</span>
                <span>💙 No judgment</span>
                <span>·</span>
                <span>🤝 No advice unless asked</span>
              </div>
            </div>

            <div className="card overflow-hidden" style={{ height: "520px" }}>
              <div className="flex-1 overflow-y-auto px-5 py-5 space-y-3" style={{ height: "calc(520px - 80px)" }}>
                {messages.length === 0 && (
                  <div className="flex h-full items-center justify-center">
                    <p className="text-center text-xs text-slate-400">Start typing. Say anything. I&apos;m listening. 💙</p>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-xl px-4 py-2.5 text-sm ${
                      m.role === "user" ? "rounded-tr-sm bg-rose-500 text-white" : "rounded-tl-sm border border-rose-100 bg-rose-50 text-slate-700"
                    }`}>
                      {m.text}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="rounded-xl rounded-tl-sm border border-rose-100 bg-rose-50 px-4 py-3">
                      <div className="flex gap-1">
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-300 [animation-delay:0ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-300 [animation-delay:150ms]" />
                        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-rose-300 [animation-delay:300ms]" />
                      </div>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>
              <div className="border-t border-rose-100 bg-white px-4 py-3 flex items-end gap-2">
                <Textarea value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder={t("vent.placeholder")} disabled={loading} rows={2}
                  maxLength={2000}
                  className="flex-1 resize-none rounded-xl border-rose-200 bg-rose-50/50 text-sm focus:bg-white focus-visible:ring-rose-300" />
                <Button onClick={handleSend} disabled={loading || !input.trim()} size="icon"
                  className="h-10 w-10 shrink-0 rounded-xl bg-rose-500 hover:bg-rose-600 border-0">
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
