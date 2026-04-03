"use client";

import { Brain, Sparkles, CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";

type AIInsightsProps = {
  analysis: {
    summary: string;
    keyPoints: string[];
    actionItems: string[];
    dominantEmotions: string[];
    overallSentiment: string;
  } | null;
  loading: boolean;
};

export default function AIInsights({ analysis, loading }: AIInsightsProps) {
  if (loading) {
    return (
      <div className="card p-6">
        <div className="skeleton h-4 w-32 mb-4 rounded" />
        <div className="space-y-2">
          <div className="skeleton h-3 w-full rounded" />
          <div className="skeleton h-3 w-3/4 rounded" />
        </div>
      </div>
    );
  }

  if (!analysis) {
    return (
      <div className="card p-6 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100">
          <Brain className="h-6 w-6 text-slate-400" />
        </div>
        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>No AI insights yet</p>
        <p className="mt-1 text-xs text-slate-500">Start a chat to get personalized emotional insights.</p>
        <Link href="/chat" className="mt-3 inline-flex items-center gap-1 text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
          Start chatting <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
    );
  }

  return (
    <div className="card p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" />
          </div>
          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>AI Session Insights</p>
        </div>
        <div className="flex gap-1.5">
          {analysis.dominantEmotions.slice(0, 2).map(e => (
            <span key={e} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 capitalize" style={{ fontWeight: 600 }}>{e}</span>
          ))}
        </div>
      </div>

      <p className="mb-4 text-xs leading-relaxed text-slate-600 italic border-l-2 border-primary/30 pl-3">
        &ldquo;{analysis.summary}&rdquo;
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Key Points</p>
          <ul className="space-y-1.5">
            {analysis.keyPoints.slice(0, 3).map((p, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Next Steps</p>
          <ul className="space-y-1.5">
            {analysis.actionItems.slice(0, 3).map((a, i) => (
              <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-500" />
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
