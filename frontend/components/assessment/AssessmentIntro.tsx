"use client";

import { Brain, Award, BarChart3, Target, Shield, Clock, AlertTriangle, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

type Stage = {
  key: string;
  shortLabel: string;
  questions: string[];
  color: string;
  bgColor: string;
  icon: React.ComponentType<any>;
  description: string;
};

export function AssessmentIntro({
  stages,
  totalQuestions,
  daysSinceLast,
  onStart,
}: {
  stages: Stage[];
  totalQuestions: number;
  daysSinceLast: number | null;
  onStart: () => void;
}) {
  return (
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
          {stages.map((stage) => {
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
        onClick={onStart}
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
    </div>
  );
}
