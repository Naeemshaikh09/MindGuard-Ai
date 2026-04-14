"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle2, ArrowRight, ArrowLeft, Brain, Clock, AlertTriangle, X, 
  Shield, Award, Heart, Zap, TrendingUp, BarChart3, Activity, Target
} from "lucide-react";
import {
  PHQ9_QUESTIONS, GAD7_QUESTIONS, STRESS_QUESTIONS, SLEEP_QUESTIONS, BURNOUT_QUESTIONS,
  ASSESSMENT_OPTIONS,
} from "@/lib/assessment-data";
import { useLanguage } from "@/context/LanguageContext";
import TrustBar from "@/components/shared/TrustBar";
import CrisisBanner from "@/components/shared/CrisisBanner";

type Stage = "phq" | "gad" | "stress" | "sleep" | "burnout";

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

            {/* Enhanced Introduction */}
            {stage === "intro" && (
              <div data-testid="assessment-intro" className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg">
                {/* Header */}
                <div className="text-center mb-8">
                  <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
                    <Brain className="h-10 w-10 text-primary" />
                  </div>
                  <h1 className="text-3xl text-slate-900 mb-3" style={{ fontWeight: 900 }}>
                    Mental Health Assessment
                  </h1>
                  <p className="text-lg text-slate-600 leading-relaxed">
                    Get personalized insights with clinically validated screening tools
                  </p>
                </div>

                {/* Trust Indicators */}
                <div className="mb-8 p-6 bg-gradient-to-r from-emerald-50 to-green-50/50 rounded-2xl border border-emerald-200">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 shrink-0">
                      <Award className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <h3 className="text-base text-emerald-900 mb-2" style={{ fontWeight: 800 }}>
                        Clinically Validated Tools
                      </h3>
                      <p className="text-sm text-emerald-800 leading-relaxed">
                        These assessments are used by mental health professionals worldwide. 
                        Your responses are completely private, encrypted, and DPDP Act 2023 compliant.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Assessment Overview */}
                <div className="mb-8">
                  <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>
                    What You'll Complete
                  </h3>
                  <div className="grid gap-4">
                    {STAGES.map((stage, index) => {
                      const IconComponent = stage.icon;
                      return (
                        <div key={stage.key} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 hover:bg-slate-100 transition-colors">
                          <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${stage.bgColor} shrink-0`}>
                            <IconComponent className={`h-6 w-6 ${stage.color}`} />
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                                {stage.shortLabel}
                              </h4>
                              <span className="bg-slate-200 text-slate-600 px-2 py-0.5 rounded-lg text-xs" style={{ fontWeight: 600 }}>
                                {stage.questions.length} questions
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {stage.description}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-slate-500">~{Math.ceil(stage.questions.length * 0.3)} min</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Benefits */}
                <div className="mb-8 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { icon: BarChart3, title: "Instant Results", desc: "Get your scores immediately after completion" },
                    { icon: Target, title: "Care Path", desc: "Personalized recommendations based on your results" },
                    { icon: Shield, title: "100% Private", desc: "Your data is encrypted and never shared" },
                  ].map((benefit) => {
                    const IconComponent = benefit.icon;
                    return (
                      <div key={benefit.title} className="text-center p-4 bg-white rounded-2xl border border-slate-200">
                        <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                          <IconComponent className="h-5 w-5 text-primary" />
                        </div>
                        <h4 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                          {benefit.title}
                        </h4>
                        <p className="text-xs text-slate-600">{benefit.desc}</p>
                      </div>
                    );
                  })}
                </div>

                {/* Time Estimate */}
                <div className="mb-8 flex items-center justify-center gap-2 p-4 bg-blue-50 rounded-2xl border border-blue-200">
                  <Clock className="h-5 w-5 text-blue-600" />
                  <span className="text-sm text-blue-900" style={{ fontWeight: 600 }}>
                    Total time: ~5 minutes • {totalQuestions} questions
                  </span>
                </div>

                {/* Cooldown Warning */}
                {daysSinceLast !== null && daysSinceLast < 14 && (
                  <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-2xl">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5" />
                      <div>
                        <h4 className="text-sm text-amber-900 mb-1" style={{ fontWeight: 700 }}>
                          Recent Assessment Detected
                        </h4>
                        <p className="text-sm text-amber-800">
                          You completed an assessment {daysSinceLast === 0 ? "today" : `${daysSinceLast} day${daysSinceLast === 1 ? "" : "s"} ago`}. 
                          PHQ-9 and GAD-7 are most accurate when taken at least 14 days apart for tracking changes.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Success Indicator */}
                {daysSinceLast !== null && daysSinceLast >= 14 && (
                  <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      <span className="text-sm text-emerald-800" style={{ fontWeight: 600 }}>
                        Good time to retake — last assessment was {daysSinceLast} days ago
                      </span>
                    </div>
                  </div>
                )}

                {/* Start Button */}
                <Button 
                  onClick={() => {
                    if (daysSinceLast !== null && daysSinceLast < 14) {
                      setShowCooldownModal(true);
                    } else {
                      setStage("phq"); 
                      setIdx(0);
                    }
                  }}
                  className="w-full h-14 rounded-2xl text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3 group" 
                  style={{ fontWeight: 700 }}
                >
                  <Brain className="h-5 w-5" />
                  Start Assessment
                  <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>

                <p className="mt-4 text-center text-xs text-slate-500">
                  By continuing, you agree that this assessment is for informational purposes only and does not replace professional medical advice.
                </p>

                {/* Enhanced Cooldown Modal */}
                {showCooldownModal && (
                  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
                    <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
                      <div className="text-center mb-6">
                        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50">
                          <AlertTriangle className="h-8 w-8 text-amber-500" />
                        </div>
                        <h3 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                          Assessment Timing
                        </h3>
                        <p className="text-sm text-slate-600 leading-relaxed">
                          PHQ-9 and GAD-7 are most accurate when taken at least 14 days apart. 
                          You last completed this assessment{" "}
                          <span className="text-slate-900" style={{ fontWeight: 700 }}>
                            {daysSinceLast === 0 ? "today" : `${daysSinceLast} day${daysSinceLast === 1 ? "" : "s"} ago`}
                          </span>.
                        </p>
                      </div>
                      
                      <div className="space-y-3">
                        <Button 
                          variant="outline" 
                          onClick={() => setShowCooldownModal(false)}
                          className="w-full h-12 rounded-xl border-slate-200"
                          style={{ fontWeight: 600 }}
                        >
                          Wait {14 - (daysSinceLast ?? 0)} more days
                        </Button>
                        <Button 
                          onClick={() => { 
                            setShowCooldownModal(false); 
                            setStage("phq"); 
                            setIdx(0); 
                          }}
                          className="w-full h-12 rounded-xl gradient-brand border-0 shadow-brand hover:opacity-90" 
                          style={{ fontWeight: 700 }}
                        >
                          Continue Anyway
                        </Button>
                      </div>
                      
                      <button 
                        onClick={() => setShowCooldownModal(false)} 
                        className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Enhanced Question Interface */}
            {stage !== "intro" && currentStage && (
              <div data-testid="assessment-question-card" className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg">
                
                {/* Enhanced Progress Header */}
                <div className="mb-8">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${currentStage.bgColor}`}>
                        <currentStage.icon className={`h-5 w-5 ${currentStage.color}`} />
                      </div>
                      <div>
                        <h2 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                          {currentStage.shortLabel}
                        </h2>
                        <p className="text-sm text-slate-600">
                          Question {idx + 1} of {currentStage.questions.length}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                        {overallProgress}% Complete
                      </p>
                      <p className="text-xs text-slate-500">
                        Stage {stageIdx + 1} of {STAGES.length}
                      </p>
                    </div>
                  </div>

                  {/* Enhanced Progress Bars */}
                  <div className="space-y-3">
                    {/* Overall Progress */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>Overall Progress</span>
                        <span className="text-xs text-slate-500">{answeredQuestions}/{totalQuestions}</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div 
                          className="h-full rounded-full bg-gradient-to-r from-primary to-purple-500 transition-all duration-500" 
                          style={{ width: `${overallProgress}%` }} 
                        />
                      </div>
                    </div>

                    {/* Stage Progress */}
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>Current Stage</span>
                        <span className="text-xs text-slate-500">{idx + 1}/{currentStage.questions.length}</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                        <div 
                          className={`h-full rounded-full transition-all duration-300 ${currentStage.color.replace('text-', 'bg-')}`}
                          style={{ width: `${stageProgress}%` }} 
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stage Indicators */}
                  <div className="mt-4 flex items-center gap-2">
                    {STAGES.map((s, i) => (
                      <div 
                        key={s.key} 
                        className={`h-2 flex-1 rounded-full transition-all duration-300 ${
                          i < stageIdx ? "bg-primary" : 
                          i === stageIdx ? "bg-primary/60" : 
                          "bg-slate-200"
                        }`} 
                      />
                    ))}
                  </div>
                </div>

                {/* Question */}
                <div className="mb-8">
                  <p className="text-sm text-slate-500 mb-3" style={{ fontWeight: 600 }}>
                    Over the last 2 weeks, how often have you been bothered by:
                  </p>
                  <h3 className="text-xl text-slate-900 leading-relaxed" style={{ fontWeight: 700 }}>
                    {currentStage.questions[idx]}
                  </h3>
                </div>

                {/* Enhanced Answer Options */}
                <div className="space-y-3 mb-8">
                  {ASSESSMENT_OPTIONS.map((opt, index) => (
                    <button 
                      key={opt.value} 
                      onClick={() => setAnswer(opt.value)}
                      data-testid={`answer-option-${opt.value}`}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:scale-105 ${
                        currentAnswer === opt.value
                          ? "border-primary bg-gradient-to-r from-primary/5 to-purple-500/5 shadow-lg"
                          : "border-slate-200 bg-white hover:border-primary hover:bg-primary/5"
                      }`} 
                      style={{ fontWeight: currentAnswer === opt.value ? 700 : 600 }}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`flex h-8 w-8 items-center justify-center rounded-xl text-sm ${
                          currentAnswer === opt.value 
                            ? "bg-primary text-white" 
                            : "bg-slate-100 text-slate-600"
                        }`} style={{ fontWeight: 700 }}>
                          {index}
                        </div>
                        <span className="text-sm text-slate-900">{opt.label}</span>
                      </div>
                      {currentAnswer === opt.value && (
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      )}
                    </button>
                  ))}
                </div>

                {/* Navigation */}
                <div className="flex gap-4">
                  <Button 
                    variant="outline" 
                    onClick={handleBack}
                    data-testid="assessment-back-btn"
                    className="h-12 flex-1 rounded-xl border-slate-200 gap-2" 
                    style={{ fontWeight: 600 }}
                  >
                    <ArrowLeft className="h-4 w-4" /> 
                    Back
                  </Button>
                  <Button 
                    disabled={currentAnswer === -1 || submitting} 
                    onClick={handleNext}
                    data-testid="assessment-next-btn"
                    className="h-12 flex-1 rounded-xl gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2 disabled:opacity-50 disabled:scale-100" 
                    style={{ fontWeight: 700 }}
                  >
                    {isLastQuestion ? (
                      submitting ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <BarChart3 className="h-4 w-4" />
                          View Results
                        </>
                      )
                    ) : (
                      <>
                        Next Question
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* Trust Bar */}
            <div className="mt-8">
              <TrustBar variant="compact" />
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
