"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Sparkles, Heart, Trophy } from "lucide-react";
import { toast } from "@/lib/toast";

type DayData = { dayNumber: number; title: string; tasks: string[]; affirmation: string; exercise: string };
type Program = { _id: string; title: string; emoji: string; durationDays: number; days: DayData[] };
type Progress = { currentDay: number; completedDays: number[]; status: string; progressScore: number };

export default function ProgramDayPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [program, setProgram] = useState<Program | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState<number[]>([]);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [pRes, progRes] = await Promise.allSettled([
          api.get(`/programs/${id}`),
          api.get(`/programs/${id}/progress`),
        ]);
        if (pRes.status === "fulfilled") setProgram(pRes.value.data.data.program);
        if (progRes.status === "fulfilled") setProgress(progRes.value.data.data.progress);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    if (id) load();
  }, [id]);

  const currentDayData = program?.days.find(d => d.dayNumber === (progress?.currentDay || 1));
  const allTasksDone = currentDayData ? checkedTasks.length === currentDayData.tasks.length : false;

  const handleComplete = async () => {
    if (!progress || !currentDayData) return;
    setCompleting(true);
    try {
      const res = await api.put("/programs/day-complete", {
        programId: id,
        dayNumber: currentDayData.dayNumber,
        notes,
      });
      const updated = res.data.data.progress;
      setProgress(updated);
      setCheckedTasks([]);
      setNotes("");
      toast.success(res.data.message);
      if (updated.status === "completed") {
        setTimeout(() => router.push("/programs"), 2000);
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to complete day.");
    } finally { setCompleting(false); }
  };

  if (loading) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <PageContainer><div className="py-16 flex justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div></PageContainer>
      </main>
    </AuthGuard>
  );

  if (!program || !progress) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <PageContainer>
          <div className="py-16 text-center">
            <p className="text-sm text-slate-400 mb-4">Program not found or not started.</p>
            <Link href="/programs"><Button className="h-9 rounded-xl px-5 text-sm gradient-brand border-0" style={{ fontWeight: 700 }}>Browse Programs</Button></Link>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );

  if (progress.status === "completed") return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50"><Navbar />
        <PageContainer>
          <div className="flex min-h-[70vh] items-center justify-center">
            <div className="card p-10 text-center max-w-md w-full">
              {/* Certificate header */}
              <div className="mb-4 rounded-2xl gradient-brand p-4 text-white">
                <div className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/20 text-3xl">
                  {program.emoji}
                </div>
                <p className="text-xs opacity-80 uppercase tracking-widest mb-1">Certificate of Completion</p>
                <p className="text-lg" style={{ fontWeight: 800 }}>MindGuard AI</p>
              </div>
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50">
                <Trophy className="h-7 w-7 text-amber-500" />
              </div>
              <h2 className="text-xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>Program Complete!</h2>
              <p className="text-sm text-slate-500 mb-1">You completed</p>
              <p className="text-base text-primary mb-4" style={{ fontWeight: 700 }}>{program.title}</p>
              <p className="text-xs text-slate-400 mb-6">
                {program.durationDays} days · {progress.progressScore}% completion · {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
              </p>
              <div className="flex gap-3">
                <Link href="/programs" className="flex-1">
                  <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                    More Programs
                  </Button>
                </Link>
                <Link href="/dashboard" className="flex-1">
                  <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    Dashboard
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-xl py-6 space-y-4">
            <Link href="/programs" className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Programs
            </Link>

            {/* Header */}
            <div className="card p-5">
              <div className="flex items-center gap-3 mb-3">
                <span className="text-3xl">{program.emoji}</span>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>{program.title}</p>
                  <p className="text-xs text-slate-500">Day {progress.currentDay} of {program.durationDays}</p>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full gradient-brand transition-all duration-700" style={{ width: `${progress.progressScore}%` }} />
              </div>
              <p className="mt-1 text-[10px] text-slate-400">{progress.progressScore}% complete</p>
            </div>

            {currentDayData ? (
              <>
                {/* Day title */}
                <div className="card p-5">
                  <p className="text-xs text-primary uppercase tracking-wider mb-1" style={{ fontWeight: 600 }}>Day {currentDayData.dayNumber}</p>
                  <h2 className="text-lg text-slate-900 mb-3" style={{ fontWeight: 800 }}>{currentDayData.title}</h2>

                  {/* Affirmation */}
                  <div className="rounded-xl gradient-brand p-4 text-white mb-4">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Heart className="h-3.5 w-3.5 opacity-80" />
                      <p className="text-xs opacity-80 uppercase tracking-wider" style={{ fontWeight: 600 }}>Today's Affirmation</p>
                    </div>
                    <p className="text-sm leading-relaxed" style={{ fontWeight: 600 }}>&ldquo;{currentDayData.affirmation}&rdquo;</p>
                  </div>

                  {/* Tasks */}
                  <p className="text-xs text-slate-700 mb-2 uppercase tracking-wide" style={{ fontWeight: 600 }}>Today's Tasks</p>
                  <div className="space-y-2 mb-4">
                    {currentDayData.tasks.map((task, i) => (
                      <button key={i} type="button" onClick={() => setCheckedTasks(prev =>
                        prev.includes(i) ? prev.filter(x => x !== i) : [...prev, i]
                      )}
                        className={`w-full flex items-start gap-3 rounded-xl border p-3 text-left transition-all ${
                          checkedTasks.includes(i) ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white hover:border-slate-300"
                        }`}>
                        <div className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 mt-0.5 transition-all ${
                          checkedTasks.includes(i) ? "border-emerald-500 bg-emerald-500" : "border-slate-300"
                        }`}>
                          {checkedTasks.includes(i) && <CheckCircle2 className="h-3 w-3 text-white" />}
                        </div>
                        <p className={`text-xs leading-relaxed ${checkedTasks.includes(i) ? "text-emerald-700 line-through" : "text-slate-700"}`} style={{ fontWeight: 500 }}>
                          {task}
                        </p>
                      </button>
                    ))}
                  </div>

                  {/* Exercise */}
                  <div className="rounded-xl border border-violet-100 bg-violet-50 p-4 mb-4">
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                      <p className="text-xs text-violet-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Mindfulness Exercise</p>
                    </div>
                    <p className="text-xs text-violet-800 leading-relaxed">{currentDayData.exercise}</p>
                  </div>

                  {/* Notes */}
                  <div className="mb-4">
                    <label className="mb-1.5 block text-xs text-slate-600 uppercase tracking-wide" style={{ fontWeight: 600 }}>
                      Reflection notes <span className="text-slate-400 normal-case">(optional)</span>
                    </label>
                    <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                      maxLength={1000}
                      placeholder="How did today go? What did you notice?"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-primary resize-none" />
                  </div>

                  <Button onClick={handleComplete} disabled={completing || !allTasksDone}
                    className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 disabled:opacity-40" style={{ fontWeight: 700 }}>
                    {completing ? "Completing..." : allTasksDone ? `Complete Day ${currentDayData.dayNumber} ✓` : `Complete all ${currentDayData.tasks.length} tasks first`}
                  </Button>
                </div>
              </>
            ) : (
              <div className="card p-8 text-center">
                <p className="text-sm text-slate-400">No more days available.</p>
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
