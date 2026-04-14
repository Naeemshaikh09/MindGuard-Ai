"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import Link from "next/link";
import { BookOpen, Brain, Clock, Heart, Zap, ArrowRight } from "lucide-react";

const TOPICS = [
  { icon: "📚", label: "Exam Stress", prompt: "I'm really stressed about my upcoming exams and don't know how to cope" },
  { icon: "😰", label: "JEE/NEET Pressure", prompt: "The pressure of JEE/NEET preparation is overwhelming me" },
  { icon: "😔", label: "Failed Exam", prompt: "I failed my exam and I'm scared to tell my parents" },
  { icon: "😴", label: "Can't Sleep", prompt: "I can't sleep because I keep thinking about studies and my future" },
  { icon: "🤯", label: "Burnout", prompt: "I'm completely burned out from studying and feel like giving up" },
  { icon: "👨‍👩‍👧", label: "Parent Pressure", prompt: "My parents have very high expectations and I feel I'm disappointing them" },
];

const TIPS = [
  { icon: <Clock className="h-4 w-4" />, title: "Pomodoro Technique", desc: "Study 25 min, break 5 min. Repeat 4 times, then 30-min break.", color: "bg-indigo-50 text-indigo-600" },
  { icon: <Brain className="h-4 w-4" />, title: "Active Recall", desc: "Close notes and try to recall what you studied. More effective than re-reading.", color: "bg-violet-50 text-violet-600" },
  { icon: <Heart className="h-4 w-4" />, title: "5-4-3-2-1 Grounding", desc: "Name 5 things you see, 4 hear, 3 touch, 2 smell, 1 taste.", color: "bg-rose-50 text-rose-600" },
  { icon: <Zap className="h-4 w-4" />, title: "Box Breathing", desc: "Inhale 4s → Hold 4s → Exhale 4s → Hold 4s. Repeat 4 times.", color: "bg-emerald-50 text-emerald-600" },
];

export default function StudentPage() {
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(`student_${Date.now()}`);

  const handleSend = async (text: string) => {
    if (!text.trim() || loading) return;
    setLoading(true); setResponse("");
    try {
      const res = await api.post("/chat/send", { message: `[STUDENT_MODE] ${text}`, sessionId });
      setResponse(res.data.data.aiResponse.content);
    } catch { setResponse("Sorry, couldn't connect right now. Try the main chat page."); }
    finally { setLoading(false); }
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-indigo-50/30 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100">
                <BookOpen className="h-5 w-5 text-indigo-600" />
              </div>
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Student Mode</h1>
                <p className="text-xs text-slate-500">For JEE/NEET/board exam stress, parent pressure, and academic burnout.</p>
              </div>
              <div className="ml-auto hidden sm:flex items-center gap-1.5 rounded-full bg-indigo-50 border border-indigo-100 px-3 py-1 text-[10px] text-indigo-600" style={{ fontWeight: 600 }}>
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                Anonymous & Private
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-4">
                {/* Quick topics */}
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>What&apos;s bothering you?</p>
                  <div className="grid grid-cols-2 gap-2">
                    {TOPICS.map(t => (
                      <button key={t.label} onClick={() => handleSend(t.prompt)}
                        className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs text-slate-700 transition-all hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700" style={{ fontWeight: 600 }}>
                        <span className="text-base">{t.icon}</span> {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom input */}
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Or type your own</p>
                  <Textarea value={message} onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(message); setMessage(""); } }}
                    placeholder="Tell me what's going on with your studies or life..."
                    rows={3} maxLength={2000} className="mb-3 resize-none rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  <Button onClick={() => { handleSend(message); setMessage(""); }} disabled={loading || !message.trim()}
                    className="w-full h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    {loading ? "Getting response..." : "Get Support"}
                  </Button>
                </div>

                {/* AI Response */}
                {response && (
                  <div className="card p-5">
                    <p className="mb-2 text-xs text-indigo-600" style={{ fontWeight: 700 }}>MindGuard AI</p>
                    <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">{response}</p>
                    <Link href="/chat" className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
                      Continue in full chat <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                )}
              </div>

              {/* Tips */}
              <div className="space-y-3">
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Quick Coping Techniques</p>
                {TIPS.map(tip => (
                  <div key={tip.title} className="card p-4">
                    <div className="flex items-start gap-3">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tip.color}`}>{tip.icon}</div>
                      <div>
                        <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{tip.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{tip.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs text-amber-800 leading-relaxed">
                    <span style={{ fontWeight: 700 }}>Remember 💛</span> — One exam does not define your entire future. Millions of successful people failed exams. Your worth is not your marks.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
