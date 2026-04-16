"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import {
  PHQ9_QUESTIONS, GAD7_QUESTIONS, STRESS_QUESTIONS, SLEEP_QUESTIONS, BURNOUT_QUESTIONS,
} from "@/lib/assessment-data";
import { useLanguage } from "@/context/LanguageContext";
import TrustBar from "@/components/shared/TrustBar";
import CrisisBanner from "@/components/shared/CrisisBanner";
import { Heart, Zap, TrendingUp, Activity, Target } from "lucide-react";

// ============================================================================
// DYNAMIC IMPORTS - Lazy load heavy components
// ============================================================================

// Assessment intro - loads only when on intro stage
const AssessmentIntro = dynamic(
  () => import("@/components/assessment/AssessmentIntro").then(mod => mod.AssessmentIntro),
  {
    loading: () => (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg animate-pulse">
        <div className="text-center mb-8">
          <div className="mx-auto mb-6 h-20 w-20 bg-slate-200 rounded-3xl" />
          <div className="h-8 bg-slate-200 rounded w-64 mx-auto mb-3" />
          <div className="h-5 bg-slate-200 rounded w-96 mx-auto" />
        </div>
        <div className="space-y-4">
          {[1,2,3,4,5].map(i => (
            <div key={i} className="h-24 bg-slate-200 rounded-2xl" />
          ))}
        </div>
      </div>
    ),
    ssr: false
  }
);

// Question card - loads when assessment starts
const QuestionCard = dynamic(
  () => import("@/components/assessment/QuestionCard").then(mod => mod.QuestionCard),
  {
    loading: () => (
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg animate-pulse">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-slate-200 rounded-xl" />
              <div className="space-y-2">
                <div className="h-5 bg-slate-200 rounded w-32" />
                <div className="h-4 bg-slate-200 rounded w-24" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-5 bg-slate-200 rounded w-24" />
              <div className="h-4 bg-slate-200 rounded w-20" />
            </div>
          </div>
          <div className="space-y-3">
            <div className="h-2 bg-slate-200 rounded-full" />
            <div className="h-1.5 bg-slate-200 rounded-full" />
          </div>
        </div>
        <div className="mb-8">
          <div className="h-4 bg-slate-200 rounded w-48 mb-3" />
          <div className="h-6 bg-slate-200 rounded w-full" />
        </div>
        <div className="space-y-3 mb-8">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-16 bg-slate-200 rounded-2xl" />
          ))}
        </div>
        <div className="flex gap-4">
          <div className="h-12 bg-slate-200 rounded-xl flex-1" />
          <div className="h-12 bg-slate-200 rounded-xl flex-1" />
        </div>
      </div>
    ),
    ssr: false
  }
);

// Cooldown modal - loads only when needed
const CooldownModal = dynamic(
  () => import("@/components/assessment/CooldownModal").then(mod => mod.CooldownModal),
  {
    loading: () => null,
    ssr: false
  }
);

// ============================================================================
// TYPES
// ============================================================================

type Stage = "phq" | "gad" | "stress" | "sleep" | "burnout";

// ============================================================================
// CONSTANTS
// ============================================================================

const STAGES: { 
  key: Stage; 
  label: string; 
  shortLabel: string;
  questions: string[]; 
  color: string;
  bgColor: string;
  icon: React.ComponentType<any>;
  description: string;
}[] = [
  { 
    key: "phq", 
    label: "PHQ-9 — Depression Screening", 
    shortLabel: "Depression",
    questions: PHQ9_QUESTIONS, 
    color: "text-violet-600",
    bgColor: "bg-violet-50",
    icon: Heart,
    description: "Clinically validated depression screening used by healthcare professionals worldwide"
  },
  { 
    key: "gad", 
    label: "GAD-7 — Anxiety Assessment", 
    shortLabel: "Anxiety",
    questions: GAD7_QUESTIONS, 
    color: "text-blue-600",
    bgColor: "bg-blue-50",
    icon: Zap,
    description: "Standard anxiety disorder screening tool recommended by medical associations"
  },
  { 
    key: "stress", 
    label: "Perceived Stress Scale", 
    shortLabel: "Stress",
    questions: STRESS_QUESTIONS, 
    color: "text-amber-600",
    bgColor: "bg-amber-50",
    icon: TrendingUp,
    description: "Measures how unpredictable and overwhelming you find your life situations"
  },
  { 
    key: "sleep", 
    label: "Sleep Quality Index", 
    shortLabel: "Sleep",
    questions: SLEEP_QUESTIONS, 
    color: "text-sky-600",
    bgColor: "bg-sky-50",
    icon: Activity,
    description: "Evaluates sleep patterns and their impact on your daily functioning"
  },
  { 
    key: "burnout", 
    label: "Burnout Assessment", 
    shortLabel: "Burnout",
    questions: BURNOUT_QUESTIONS, 
    color: "text-rose-600",
    bgColor: "bg-rose-50",
    icon: Target,
    description: "Identifies work-related stress and emotional exhaustion patterns"
  },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function AssessmentPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [stage, setStage] = useState<Stage | "intro">("intro");
  const [submitting, setSubmitting] = useState(false);
  const [daysSinceLast, setDaysSinceLast] = useState<number | null>(null);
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
      const phqAnswers = answers.phq.map((a, i) => ({ questionIndex: i, answer: Math.max(0, a) }));
      const gadAnswers = answers.gad.map((a, i) => ({ questionIndex: i, answer: Math.max(0, a) }));
      await Promise.allSettled([
        api.post("/assessment/submit", { type: "PHQ9", answers: phqAnswers }),
        api.post("/assessment/submit", { type: "GAD7", answers: gadAnswers }),
      ]);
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

  const handleStart = () => {
    if (daysSinceLast !== null && daysSinceLast < 14) {
      setShowCooldownModal(true);
    } else {
      setStage("phq"); 
      setIdx(0);
    }
  };

  const currentAnswer = currentStage ? answers[currentStage.key][idx] : -1;
  const isLastQuestion = !!(currentStage && idx === currentStage.questions.length - 1 && stageIdx === STAGES.length - 1);

  // Enhanced progress calculation
  const totalQuestions = STAGES.reduce((s, st) => s + st.questions.length, 0);
  const answeredQuestions = STAGES.slice(0, stageIdx).reduce((s, st) => s + st.questions.length, 0) + idx;
  const overallProgress = Math.round((answeredQuestions / totalQuestions) * 100);
  const stageProgress = currentStage ? Math.round(((idx + 1) / currentStage.questions.length) * 100) : 0;

  return (
    <AuthGuard>
      <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20 pb-16">
        <Navbar />
        
        {/* Crisis Support Banner */}
        <div className="bg-white border-b border-slate-200">
          <PageContainer>
            <div className="py-4">
              <CrisisBanner variant="info" className="mb-0" />
            </div>
          </PageContainer>
        </div>

        <PageContainer>
          <div className="mx-auto max-w-2xl py-8">

            {/* Enhanced Introduction - Lazy Loaded */}
            {stage === "intro" && (
              <AssessmentIntro
                stages={STAGES}
                totalQuestions={totalQuestions}
                daysSinceLast={daysSinceLast}
                onStart={handleStart}
              />
            )}

            {/* Enhanced Question Interface - Lazy Loaded */}
            {stage !== "intro" && currentStage && (
              <QuestionCard
                currentStage={currentStage}
                stageIdx={stageIdx}
                totalStages={STAGES.length}
                idx={idx}
                currentAnswer={currentAnswer}
                overallProgress={overallProgress}
                stageProgress={stageProgress}
                answeredQuestions={answeredQuestions}
                totalQuestions={totalQuestions}
                isLastQuestion={isLastQuestion}
                submitting={submitting}
                onAnswer={setAnswer}
                onBack={handleBack}
                onNext={handleNext}
              />
            )}

            {/* Trust Bar */}
            <div className="mt-8">
              <TrustBar variant="compact" />
            </div>
          </div>
        </PageContainer>

        {/* Enhanced Cooldown Modal - Lazy Loaded */}
        {showCooldownModal && daysSinceLast !== null && (
          <CooldownModal
            daysSinceLast={daysSinceLast}
            onClose={() => setShowCooldownModal(false)}
            onContinue={() => {
              setShowCooldownModal(false);
              setStage("phq");
              setIdx(0);
            }}
          />
        )}
      </main>
    </AuthGuard>
  );
}
