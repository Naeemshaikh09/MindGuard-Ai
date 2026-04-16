"use client";

import { CheckCircle2, ArrowRight, ArrowLeft, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ASSESSMENT_OPTIONS } from "@/lib/assessment-data";

type Stage = {
  key: string;
  shortLabel: string;
  questions: string[];
  color: string;
  bgColor: string;
  icon: React.ComponentType<any>;
};

export function QuestionCard({
  currentStage,
  stageIdx,
  totalStages,
  idx,
  currentAnswer,
  overallProgress,
  stageProgress,
  answeredQuestions,
  totalQuestions,
  isLastQuestion,
  submitting,
  onAnswer,
  onBack,
  onNext,
}: {
  currentStage: Stage;
  stageIdx: number;
  totalStages: number;
  idx: number;
  currentAnswer: number;
  overallProgress: number;
  stageProgress: number;
  answeredQuestions: number;
  totalQuestions: number;
  isLastQuestion: boolean;
  submitting: boolean;
  onAnswer: (value: number) => void;
  onBack: () => void;
  onNext: () => void;
}) {
  const IconComponent = currentStage.icon;

  return (
    <div data-testid="assessment-question-card" className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg">
      
      {/* Enhanced Progress Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${currentStage.bgColor}`}>
              <IconComponent className={`h-5 w-5 ${currentStage.color}`} />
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
              Stage {stageIdx + 1} of {totalStages}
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
            onClick={() => onAnswer(opt.value)}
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
          onClick={onBack}
          data-testid="assessment-back-btn"
          className="h-12 flex-1 rounded-xl border-slate-200 gap-2" 
          style={{ fontWeight: 600 }}
        >
          <ArrowLeft className="h-4 w-4" /> 
          Back
        </Button>
        <Button 
          disabled={currentAnswer === -1 || submitting} 
          onClick={onNext}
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
  );
}
