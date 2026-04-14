"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { ArrowRight, Sparkles } from "lucide-react";
import { toast } from "@/lib/toast";

type Analysis = { dominantEmotion: string; themes: string[]; suggestion: string; emotions: { joy: number; sadness: number; anger: number; fear: number; surprise?: number; neutral: number } };

const EMOTION_COLOR: Record<string, string> = {
  joy: "bg-amber-50 text-amber-700", sadness: "bg-sky-50 text-sky-700",
  anger: "bg-red-50 text-red-700", fear: "bg-violet-50 text-violet-700",
  neutral: "bg-slate-50 text-slate-600", surprise: "bg-emerald-50 text-emerald-700",
};

export default function JournalEditor({ onSaved }: { onSaved?: () => void }) {
  const [text, setText] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const res = await api.post("/journal/create", { title: "Reflection Entry", content: text, mood: "neutral" });
      setAnalysis(res.data.data.entry.aiAnalysis);
      onSaved?.();
    } catch { toast.error("Could not analyze your journal right now. Please try again."); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Write freely, without pressure</p>
        <p className="mb-4 text-xs text-slate-500">Write about anything that feels present today — stress, loneliness, relief, confusion, or even something difficult to name.</p>
        <Textarea value={text} onChange={e => setText(e.target.value)}
          placeholder="Today felt heavier than I expected. I tried to focus, but my mind kept returning to everything I still haven't handled..."
          maxLength={5000}
          className="mb-2 min-h-[180px] resize-none rounded-xl border-slate-200 bg-slate-50 text-sm leading-relaxed focus:bg-white" />
        <div className="flex items-center justify-between mb-3">
          <p className="text-[10px] text-slate-400">
            {text.trim().split(/\s+/).filter(Boolean).length} words · {text.length} chars
          </p>
          {text.length > 0 && (
            <button onClick={() => setText("")} className="text-[10px] text-slate-400 hover:text-red-500 transition-colors" style={{ fontWeight: 500 }}>
              Clear
            </button>
          )}
        </div>
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-400">Your journal helps surface emotional patterns over time.</p>
          <Button onClick={handleAnalyze} disabled={loading || !text.trim()} className="h-9 rounded-xl px-5 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
            <Sparkles className="h-3.5 w-3.5" />
            {loading ? "Analyzing..." : "Analyze"}
          </Button>
        </div>
      </div>

      {analysis && (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            {/* Insight */}
            <div className="card p-5">
              <p className="mb-3 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>AI Insight</p>
              <div className="mb-3 flex items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-xs capitalize ${EMOTION_COLOR[analysis.dominantEmotion] || "bg-slate-50 text-slate-600"}`} style={{ fontWeight: 700 }}>
                  {analysis.dominantEmotion}
                </span>
                {analysis.themes.map(t => (
                  <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">{t}</span>
                ))}
              </div>
              <p className="text-xs leading-relaxed text-slate-600 italic">&ldquo;{analysis.suggestion}&rdquo;</p>
            </div>

            {/* Emotion breakdown */}
            <div className="card p-5">
              <p className="mb-3 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Emotion Breakdown</p>
              <div className="space-y-2">
                {Object.entries(analysis.emotions).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([emotion, value]) => (
                  <div key={emotion} className="flex items-center gap-2">
                    <span className="w-16 text-xs text-slate-500 capitalize" style={{ fontWeight: 500 }}>{emotion}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${Math.round(value * 100)}%` }} />
                    </div>
                    <span className="text-xs text-slate-400 w-8 text-right">{Math.round(value * 100)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/chat">
              <Button className="h-9 rounded-xl px-5 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                Continue in Chat <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/resources">
              <Button variant="outline" className="h-9 rounded-xl px-5 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                Open Support Resources
              </Button>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
