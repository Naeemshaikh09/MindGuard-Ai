"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { CheckCircle2, Play, ArrowRight, Trophy } from "lucide-react";
import { toast } from "@/lib/toast";

type Program = {
  _id: string; title: string; category: string; description: string;
  emoji: string; durationDays: number; targetSeverity: string[];
};
type Progress = {
  _id: string; programId: Program; currentDay: number; status: string;
  completedDays: number[]; progressScore: number;
};

const CATEGORY_COLOR: Record<string, string> = {
  exam_stress: "bg-indigo-50 border-indigo-200",
  sleep_recovery: "bg-sky-50 border-sky-200",
  anxiety_stabilizer: "bg-blue-50 border-blue-200",
  burnout_recovery: "bg-amber-50 border-amber-200",
  breakup_healing: "bg-rose-50 border-rose-200",
  daily_calm: "bg-emerald-50 border-emerald-200",
};

export default function ProgramsPage() {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [myPrograms, setMyPrograms] = useState<Progress[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState<string | null>(null);
  const [tab, setTab] = useState<"browse" | "my">("browse");

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, mRes] = await Promise.allSettled([
          api.get("/programs"),
          api.get("/programs/my"),
        ]);
        if (pRes.status === "fulfilled") setPrograms(pRes.value.data.data.programs || []);
        if (mRes.status === "fulfilled") setMyPrograms(mRes.value.data.data.programs || []);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleStart = async (programId: string) => {
    setStarting(programId);
    try {
      await api.post("/programs/start", { programId });
      toast.success("Program started! Check 'My Programs' to begin.");
      const mRes = await api.get("/programs/my");
      setMyPrograms(mRes.data.data.programs || []);
      setTab("my");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to start program.");
    } finally { setStarting(null); }
  };

  const getMyProgress = (programId: string) =>
    myPrograms.find(p => (p.programId as any)?._id === programId || p.programId === programId as any);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-5">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Guided Recovery Programs</h1>
              <p className="text-xs text-slate-500">Structured day-by-day programs for real improvement — beyond just chat.</p>
            </div>

            {/* Tabs */}
            <div className="mb-5 flex gap-2">
              {(["browse", "my"] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className={`rounded-full px-4 py-1.5 text-xs capitalize transition-all ${tab === t ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600"}`}
                  style={{ fontWeight: tab === t ? 700 : 500 }}>
                  {t === "browse" ? "Browse Programs" : `My Programs ${myPrograms.length > 0 ? `(${myPrograms.length})` : ""}`}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {[1,2,3,4,5].map(i => <div key={i} className="card h-48 skeleton" />)}
              </div>
            ) : tab === "browse" ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {programs.map(p => {
                  const myProg = getMyProgress(p._id);
                  const isActive = myProg?.status === "active";
                  const isCompleted = myProg?.status === "completed";
                  return (
                    <div key={p._id} className={`card p-5 border ${CATEGORY_COLOR[p.category] || "border-slate-200"}`}>
                      <div className="text-3xl mb-3">{p.emoji}</div>
                      <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 800 }}>{p.title}</p>
                      <p className="text-xs text-slate-500 mb-3 leading-relaxed">{p.description}</p>
                      <div className="flex items-center gap-2 mb-4">
                        <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                          {p.durationDays} days
                        </span>
                        {p.targetSeverity.map(s => (
                          <span key={s} className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] text-slate-500 capitalize" style={{ fontWeight: 500 }}>
                            {s}
                          </span>
                        ))}
                      </div>

                      {isCompleted ? (
                        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2">
                          <Trophy className="h-4 w-4 text-emerald-500" />
                          <span className="text-xs text-emerald-700" style={{ fontWeight: 700 }}>Completed!</span>
                        </div>
                      ) : isActive ? (
                        <Link href={`/programs/${p._id}`}>
                          <Button className="w-full h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5" style={{ fontWeight: 700 }}>
                            <Play className="h-3.5 w-3.5" /> Continue — Day {myProg?.currentDay}
                          </Button>
                        </Link>
                      ) : (
                        <Button onClick={() => handleStart(p._id)} disabled={starting === p._id}
                          variant="outline" className="w-full h-9 rounded-xl text-xs border-slate-200 gap-1.5" style={{ fontWeight: 700 }}>
                          {starting === p._id ? "Starting..." : <><ArrowRight className="h-3.5 w-3.5" /> Start Program</>}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {myPrograms.length === 0 ? (
                  <div className="card p-10 text-center">
                    <p className="text-sm text-slate-400 mb-4">You haven't started any programs yet.</p>
                    <Button onClick={() => setTab("browse")} className="h-9 rounded-xl px-5 text-sm gradient-brand border-0 shadow-brand" style={{ fontWeight: 700 }}>
                      Browse Programs
                    </Button>
                  </div>
                ) : myPrograms.map(prog => {
                  const p = prog.programId as Program;
                  if (!p) return null;
                  return (
                    <div key={prog._id} className="card p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{p.emoji}</div>
                          <div>
                            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{p.title}</p>
                            <p className="text-xs text-slate-500 capitalize">{prog.status} · Day {prog.currentDay}/{p.durationDays}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg text-primary" style={{ fontWeight: 900 }}>{prog.progressScore}%</p>
                          <p className="text-[10px] text-slate-400">complete</p>
                        </div>
                      </div>

                      {/* Progress bar */}
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full gradient-brand transition-all duration-700" style={{ width: `${prog.progressScore}%` }} />
                      </div>

                      {/* Day pills */}
                      <div className="mt-3 flex flex-wrap gap-1">
                        {Array.from({ length: p.durationDays }, (_, i) => i + 1).map(day => (
                          <div key={day} className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] ${
                            prog.completedDays.includes(day) ? "bg-primary text-white" : "bg-slate-100 text-slate-400"
                          }`} style={{ fontWeight: 700 }}>
                            {prog.completedDays.includes(day) ? "✓" : day}
                          </div>
                        ))}
                      </div>

                      {prog.status === "active" && (
                        <Link href={`/programs/${p._id}`} className="mt-3 block">
                          <Button className="w-full h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                            Continue Day {prog.currentDay}
                          </Button>
                        </Link>
                      )}
                      {prog.status === "completed" && (
                        <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                          <span className="text-xs text-emerald-700" style={{ fontWeight: 700 }}>Program completed! Great work.</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
