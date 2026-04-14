"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import {
  Brain, Heart, Target, AlertTriangle, Clock,
  ChevronLeft, Sparkles, CheckCircle2, ArrowRight, RefreshCw, Download
} from "lucide-react";
import { getToken } from "@/lib/storage";
import { toast } from "@/lib/toast";

type Summary = {
  summary: string;
  emotionalThemes: string[];
  keyPoints: string[];
  copingRecommendations: string[];
  riskFlags: string[];
  nextGoals: string[];
  followUpInterval: string;
  overallSentiment: string;
  riskLevel: string;
  isGeneratedByAI: boolean;
  createdAt: string;
  doctorId?: { name: string; category: string };
};

const SENTIMENT_STYLE: Record<string, string> = {
  positive: "bg-emerald-50 text-emerald-700 border-emerald-200",
  negative:  "bg-red-50 text-red-700 border-red-200",
  neutral:   "bg-slate-50 text-slate-600 border-slate-200",
  mixed:     "bg-amber-50 text-amber-700 border-amber-200",
};

const RISK_STYLE: Record<string, string> = {
  low:      "bg-emerald-50 text-emerald-700 border-emerald-200",
  moderate: "bg-amber-50 text-amber-700 border-amber-200",
  high:     "bg-orange-50 text-orange-700 border-orange-200",
  critical: "bg-red-50 text-red-700 border-red-200",
};

export default function SessionSummaryPage() {
  const { id } = useParams<{ id: string }>();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(`/sessions/${id}/summary`);
      setSummary(res.data.data.summary);
    } catch (e: any) {
      if (e?.response?.status === 404) {
        setError("Summary not yet generated.");
      } else {
        setError("Failed to load summary.");
      }
    } finally {
      setLoading(false);
    }
  };

  const generate = async () => {
    setGenerating(true);
    try {
      await api.post(`/sessions/${id}/generate-summary`);
      await load();
    } catch {
      setError("Failed to generate summary. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  const downloadPDF = async () => {
    try {
      const token = getToken();
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/sessions/${id}/report/download`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error("Download failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `session-report-${id}.pdf`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      toast.error("PDF download failed. Please try again.");
    }
  };

  useEffect(() => { load(); }, [id]);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-2xl mx-auto">
            {/* Back */}
            <Link href="/bookings" className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors">
              <ChevronLeft className="h-3.5 w-3.5" /> Back to My Sessions
            </Link>

            <div className="mb-5 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl gradient-brand">
                <Brain className="h-4.5 w-4.5 text-white" />
              </div>
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Session Summary</h1>
                <p className="text-xs text-slate-400">AI-generated post-session insights</p>
              </div>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3,4].map(i => <div key={i} className="card h-24 skeleton" />)}
              </div>
            ) : error ? (
              <div className="card p-10 text-center">
                <Brain className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-500 mb-4">{error}</p>
                <Button onClick={generate} disabled={generating}
                  className="h-9 rounded-xl px-5 text-sm gradient-brand border-0 shadow-brand hover:opacity-90"
                  style={{ fontWeight: 700 }}>
                  {generating ? (
                    <><RefreshCw className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Generating...</>
                  ) : (
                    <><Sparkles className="h-3.5 w-3.5 mr-1.5" /> Generate Summary</>
                  )}
                </Button>
              </div>
            ) : summary ? (
              <div className="space-y-4">
                {/* Header badges */}
                <div className="card p-5">
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${SENTIMENT_STYLE[summary.overallSentiment] || SENTIMENT_STYLE.neutral}`} style={{ fontWeight: 600 }}>
                      {summary.overallSentiment} sentiment
                    </span>
                    <span className={`rounded-full border px-2.5 py-1 text-xs capitalize ${RISK_STYLE[summary.riskLevel] || RISK_STYLE.low}`} style={{ fontWeight: 600 }}>
                      {summary.riskLevel} risk
                    </span>
                    {summary.isGeneratedByAI && (
                      <span className="flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs text-violet-700" style={{ fontWeight: 600 }}>
                        <Sparkles className="h-3 w-3" /> AI Generated
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{summary.summary}</p>
                  {summary.doctorId && (
                    <p className="mt-2 text-xs text-slate-400">
                      Session with {summary.doctorId.name} · {summary.doctorId.category?.replace("_", " ")}
                    </p>
                  )}
                </div>

                {/* Emotional themes */}
                {summary.emotionalThemes?.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Heart className="h-4 w-4 text-rose-500" />
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Emotional Themes</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {summary.emotionalThemes.map((t, i) => (
                        <span key={i} className="rounded-full bg-rose-50 border border-rose-100 px-3 py-1 text-xs text-rose-700 capitalize" style={{ fontWeight: 500 }}>
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Key points */}
                {summary.keyPoints?.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Key Points</p>
                    </div>
                    <ul className="space-y-2">
                      {summary.keyPoints.map((p, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                          <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Coping recommendations */}
                {summary.copingRecommendations?.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Brain className="h-4 w-4 text-violet-500" />
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Coping Recommendations</p>
                    </div>
                    <ul className="space-y-2">
                      {summary.copingRecommendations.map((r, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                          <ArrowRight className="h-3 w-3 mt-0.5 text-violet-400 shrink-0" />
                          {r}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Next goals */}
                {summary.nextGoals?.length > 0 && (
                  <div className="card p-5">
                    <div className="flex items-center gap-2 mb-3">
                      <Target className="h-4 w-4 text-sky-500" />
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Goals for Next Session</p>
                    </div>
                    <ul className="space-y-2">
                      {summary.nextGoals.map((g, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                          <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-sky-400 shrink-0" />
                          {g}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock className="h-3 w-3" />
                      Recommended follow-up: {summary.followUpInterval}
                    </div>
                  </div>
                )}

                {/* Risk flags */}
                {summary.riskFlags?.length > 0 && (
                  <div className="card p-5 border-orange-200 bg-orange-50/50">
                    <div className="flex items-center gap-2 mb-3">
                      <AlertTriangle className="h-4 w-4 text-orange-500" />
                      <p className="text-sm text-orange-800" style={{ fontWeight: 700 }}>Risk Flags</p>
                    </div>
                    <ul className="space-y-1.5">
                      {summary.riskFlags.map((f, i) => (
                        <li key={i} className="text-xs text-orange-700">{f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3">
                  <Link href={`/doctors?followUp=true`} className="flex-1">
                    <Button className="w-full h-9 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                      Book Follow-up
                    </Button>
                  </Link>
                  <Link href={`/bookings/${id}/invoice`}>
                    <Button variant="outline" className="h-9 rounded-xl px-4 text-sm border-slate-200" style={{ fontWeight: 600 }}>
                      View Invoice
                    </Button>
                  </Link>
                  <Button variant="outline" onClick={downloadPDF} className="h-9 rounded-xl px-4 text-sm border-slate-200 gap-1.5" style={{ fontWeight: 600 }}>
                    <Download className="h-3.5 w-3.5" /> PDF
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
