"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { CheckCircle2, ArrowRight, ArrowLeft, Brain, Clock, AlertTriangle, X } from "lucide-react";
import {
  PHQ9_QUESTIONS, GAD7_QUESTIONS, STRESS_QUESTIONS, SLEEP_QUESTIONS, BURNOUT_QUESTIONS,
  ASSESSMENT_OPTIONS,
} from "@/lib/assessment-data";
import { useLanguage } from "@/context/LanguageContext";

type Stage = "phq" | "gad" | "stress" | "sleep" | "burnout";

const STAGES: { key: Stage; label: string; questions: string[]; color: string }[] = [
  { key: "phq",     label: "PHQ-9 — Depression",  questions: PHQ9_QUESTIONS,    color: "text-violet-600" },
  { key: "gad",     label: "GAD-7 — Anxiety",     questions: GAD7_QUESTIONS,    color: "text-blue-600" },
  { key: "stress",  label: "Stress Scale",         questions: STRESS_QUESTIONS,  color: "text-amber-600" },
  { key: "sleep",   label: "Sleep Quality",        questions: SLEEP_QUESTIONS,   color: "text-sky-600" },
  { key: "burnout", label: "Burnout Scale",        questions: BURNOUT_QUESTIONS, color: "text-rose-600" },
];

export default function AssessmentPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [stage, setStage] = useState<Stage | "intro">("intro");
  const [submitting, setSubmitting] = useState(false);
  // Cooldown: days since last PHQ-9 (recommended interval is 14 days)
  const [daysSinceLast, setDaysSinceLast] = useState<number | null>(null);
  // Cooldown confirmation modal state
  const [showCooldownModal, setShowCooldownModal] = useState(false);

  useEffect(() => {
    api.get("/assessment/latest")
      .then(r => {
        const phq9 = r.data.data.PHQ9;
        if (phq9?.createdAt) {
          const diff = Math.floor((Date.now() - new Date(phq9.createdAt).getTime()) / (1000 * 60 * 60 * 24));
          setDaysSinceLast(diff);
        }
      })
      .catch(() => {});
  }, []);

  const [answers, setAnswers] = useState<Record<Stage, number[]>>({
    phq:     Array(PHQ9_QUESTIONS.length).fill(-1),
    gad:     Array(GAD7_QUESTIONS.length).fill(-1),
    stress:  Array(STRESS_QUESTIONS.length).fill(-1),
    sleep:   Array(SLEEP_QUESTIONS.length).fill(-1),
    burnout: Array(BURNOUT_QUESTIONS.length).fill(-1),
  });
  const [idx, setIdx] = useState(0);

  const currentStage = STAGES.find(s => s.key === stage);
  const stageIdx = STAGES.findIndex(s => s.key === stage);

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      // Only PHQ9 + GAD7 are clinically scored and sent to backend.
      const phqAnswers = answers.phq.map((a, i) => ({ questionIndex: i, answer: Math.max(0, a) }));
      const gadAnswers = answers.gad.map((a, i) => ({ questionIndex: i, answer: Math.max(0, a) }));
      await Promise.allSettled([
        api.post("/assessment/submit", { type: "PHQ9", answers: phqAnswers }),
        api.post("/assessment/submit", { type: "GAD7", answers: gadAnswers }),
      ]);
      // Persist supplementary scores locally for display on results page
      const stressScore = answers.stress.filter(a => a >= 0).reduce((s, a) => s + a, 0);
      const sleepScore  = answers.sleep.filter(a => a >= 0).reduce((s, a) => s + a, 0);
      const burnoutScore = answers.burnout.filter(a => a >= 0).reduce((s, a) => s + a, 0);
      try {
        localStorage.setItem("mg_supplementary_scores", JSON.stringify({
          stress: stressScore,
          sleep: sleepScore,
          burnout: burnoutScore,
          takenAt: new Date().toISOString(),
        }));
      } catch { /* storage unavailable */ }
      router.push("/assessment/results");
    } catch {
      router.push("/assessment/results");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (!currentStage) return;
    const total = currentStage.questions.length;
    if (idx < total - 1) {
      setIdx(idx + 1);
    } else {
      // Move to next stage
      const nextStageIdx = stageIdx + 1;
      if (nextStageIdx < STAGES.length) {
        setStage(STAGES[nextStageIdx].key);
        setIdx(0);
      } else {
        submit();
      }
    }
  };

  const handleBack = () => {
    if (!currentStage) return;
    if (idx > 0) {
      setIdx(idx - 1);
    } else if (stageIdx > 0) {
      const prevStage = STAGES[stageIdx - 1];
      setStage(prevStage.key);
      setIdx(prevStage.questions.length - 1);
    } else {
      setStage("intro");
    }
  };

  const setAnswer = (value: number) => {
    if (!currentStage) return;
    setAnswers(prev => {
      const updated = [...prev[currentStage.key]];
      updated[idx] = value;
      return { ...prev, [currentStage.key]: updated };
    });
  };

  const currentAnswer = currentStage ? answers[currentStage.key][idx] : -1;
  const isLastQuestion = currentStage && idx === currentStage.questions.length - 1 && stageIdx === STAGES.length - 1;

  // Overall progress
  const totalQuestions = STAGES.reduce((s, st) => s + st.questions.length, 0);
  const answeredQuestions = STAGES.slice(0, stageIdx).reduce((s, st) => s + st.questions.length, 0) + idx;
  const overallProgress = Math.round((answeredQuestions / totalQuestions) * 100);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-xl py-6">

            {stage === "intro" && (
              <div data-testid="assessment-intro" className="card p-8 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10">
                  <Brain className="h-7 w-7 text-primary" />
                </div>
                <h1 className="mb-2 text-xl text-slate-900" style={{ fontWeight: 800 }}>{t("assess.title")}</h1>
                <p className="mb-4 text-sm text-slate-500">{t("assess.intro")}</p>
                <div className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-left">
                  <p className="text-xs text-emerald-700 mb-2" style={{ fontWeight: 700 }}>Clinically validated tools</p>
                  <p className="text-xs text-emerald-600 leading-relaxed">These assessments are used by mental health professionals worldwide. Your responses are private and encrypted.</p>
                </div>
                <div className="mb-6 space-y-2 text-left">
                  {[
                    "PHQ-9 — Depression screening (9 questions)",
                    "GAD-7 — Anxiety screening (7 questions)",
                    "Stress Scale — Perceived stress (4 questions)",
                    "Sleep Quality — Sleep patterns (4 questions)",
                    "Burnout Scale — Work/study burnout (4 questions)",
                    "Instant results with personalized care path",
                  ].map(item => (
                    <div key={item} className="flex items-center gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />{item}
                    </div>
                  ))}
                </div>
                <Button onClick={() => {
                    if (daysSinceLast !== null && daysSinceLast < 14) {
                      setShowCooldownModal(true);
                    } else {
                      setStage("phq"); setIdx(0);
                    }
                  }}
                  className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  {t("assess.start")} <ArrowRight className="h-4 w-4" />
                </Button>

                {/* Cooldown confirmation modal */}
                {showCooldownModal && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50">
                          <AlertTriangle className="h-5 w-5 text-amber-500" />
                        </div>
                        <button onClick={() => setShowCooldownModal(false)} className="text-slate-400 hover:text-slate-600">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <h3 className="text-sm text-slate-900 mb-2" style={{ fontWeight: 700 }}>
                        Retaking too soon?
                      </h3>
                      <p className="text-xs text-slate-500 leading-relaxed mb-4">
                        PHQ-9 and GAD-7 are most accurate when taken at least 14 days apart. You last took this assessment{" "}
                        <span style={{ fontWeight: 700 }}>{daysSinceLast === 0 ? "today" : `${daysSinceLast} day${daysSinceLast === 1 ? "" : "s"} ago`}</span>.
                        Retaking too soon may not reflect meaningful change.
                      </p>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setShowCooldownModal(false)}
                          className="flex-1 h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                          Wait {14 - (daysSinceLast ?? 0)}d
                        </Button>
                        <Button onClick={() => { setShowCooldownModal(false); setStage("phq"); setIdx(0); }}
                          className="flex-1 h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                          Retake Anyway
                        </Button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Cooldown indicator — PHQ-9 is designed for 2-week intervals */}
                {daysSinceLast !== null && daysSinceLast < 14 && (
                  <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-700">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      Last taken {daysSinceLast === 0 ? "today" : `${daysSinceLast}d ago`} · PHQ-9 is most accurate after {14 - daysSinceLast}d
                    </span>
                  </div>
                )}
                {daysSinceLast !== null && daysSinceLast >= 14 && (
                  <div className="mt-3 flex items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    <span>Good time to retake — last assessment was {daysSinceLast}d ago</span>
                  </div>
                )}

                <p className="mt-3 text-[10px] text-slate-400">Takes about 5 minutes · 100% private · DPDP Act 2023 compliant</p>
              </div>
            )}

            {stage !== "intro" && currentStage && (
              <div data-testid="assessment-question-card" className="card p-6">
                {/* Overall progress */}
                <div className="mb-5">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-slate-400">
                    <span className={currentStage.color} style={{ fontWeight: 600 }}>{currentStage.label}</span>
                    <span>{overallProgress}% {t("assess.complete")}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${overallProgress}%` }} />
                  </div>
                  {/* Stage dots */}
                  <div className="mt-2 flex items-center gap-1.5">
                    {STAGES.map((s, i) => (
                      <div key={s.key} className={`h-1.5 flex-1 rounded-full transition-all ${
                        i < stageIdx ? "bg-primary" : i === stageIdx ? "bg-primary/60" : "bg-slate-200"
                      }`} />
                    ))}
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400">
                    Question {idx + 1} of {currentStage.questions.length}
                  </p>
                </div>

                <p className="mb-1 text-xs text-slate-400" style={{ fontWeight: 500 }}>
                  {t("assess.fortnight")}
                </p>
                <p className="mb-5 text-sm text-slate-900" style={{ fontWeight: 700 }}>
                  {currentStage.questions[idx]}
                </p>

                <div className="space-y-2 mb-6">
                  {ASSESSMENT_OPTIONS.map(opt => (
                    <button key={opt.value} onClick={() => setAnswer(opt.value)}
                      data-testid={`answer-option-${opt.value}`}
                      className={`w-full flex items-center justify-between rounded-xl border px-4 py-3 text-sm transition-all ${
                        currentAnswer === opt.value
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`} style={{ fontWeight: currentAnswer === opt.value ? 700 : 500 }}>
                      <span>{opt.label}</span>
                      {currentAnswer === opt.value && <CheckCircle2 className="h-4 w-4" />}
                    </button>
                  ))}
                </div>

                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleBack}
                    data-testid="assessment-back-btn"
                    className="h-10 flex-1 rounded-xl text-xs border-slate-200 gap-1.5" style={{ fontWeight: 600 }}>
                    <ArrowLeft className="h-3.5 w-3.5" /> {t("assess.back")}
                  </Button>
                  <Button disabled={currentAnswer === -1 || submitting} onClick={handleNext}
                    data-testid="assessment-next-btn"
                    className="h-10 flex-1 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5" style={{ fontWeight: 700 }}>
                    {isLastQuestion ? (submitting ? t("assess.saving") : t("assess.results")) : t("assess.next")}
                    <ArrowRight className="h-3.5 w-3.5" />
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
