"use client";

import { Button } from "@/components/ui/button";
import ProgressSoftBar from "./ProgressSoftBar";

type Option = {
  value: number;
  label: string;
};

type QuestionStepperProps = {
  title: string;
  description: string;
  question: string;
  currentStep: number;
  totalSteps: number;
  options: Option[];
  selectedValue: number | null;
  onSelect: (value: number) => void;
  onNext: () => void;
  onBack: () => void;
  onFinish?: () => void;
  loading?: boolean;
};

export default function QuestionStepper({
  title,
  description,
  question,
  currentStep,
  totalSteps,
  options,
  selectedValue,
  onSelect,
  onNext,
  onBack,
  onFinish,
  loading,
}: QuestionStepperProps) {
  const progress = (currentStep / totalSteps) * 100;
  const isLastStep = currentStep === totalSteps;

  const handleNext = () => {
    if (isLastStep && onFinish) {
      onFinish();
    } else {
      onNext();
    }
  };

  return (
    <div className="rounded-[2.5rem] border border-slate-200 bg-white p-10 shadow-xl shadow-slate-200/50 md:p-14">
      <div className="mb-10 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex rounded-full bg-primary/10 px-5 py-2.5 text-sm font-bold text-primary">
            {title}
          </span>
          <span className="text-base font-bold text-slate-400">
            Question {currentStep} of {totalSteps}
          </span>
        </div>

        <ProgressSoftBar value={progress} />
      </div>

      <div className="space-y-6">
        <p className="text-lg font-medium text-slate-500">{description}</p>
        <h2 className="text-3xl font-bold leading-tight tracking-tight text-slate-900 md:text-5xl">
          {question}
        </h2>
      </div>

      <div className="mt-12 space-y-4">
        {options.map((option) => {
          const isSelected = selectedValue === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              className={`w-full rounded-[2rem] border-2 px-8 py-6 text-left transition-all ${
                isSelected
                  ? "border-primary bg-primary/5 ring-4 ring-primary/10"
                  : "border-slate-100 bg-slate-50/30 hover:bg-white hover:shadow-md"
              }`}
            >
              <div className="flex items-center justify-between gap-6">
                <span className={`text-lg font-bold ${isSelected ? "text-primary" : "text-slate-700"}`}>
                  {option.label}
                </span>
                <div
                  className={`h-6 w-6 rounded-full border-2 transition-all ${
                    isSelected
                      ? "border-primary bg-primary"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {isSelected && (
                    <div className="m-1 h-2 w-2 rounded-full bg-white" />
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-12 flex flex-col items-center justify-between gap-6 border-t border-slate-100 pt-10 md:flex-row">
        <Button variant="ghost" onClick={onBack} size="lg" className="h-14 rounded-2xl px-10 text-lg font-bold">
          Back
        </Button>
        <Button
          onClick={handleNext}
          disabled={selectedValue === null || selectedValue === -1 || loading}
          size="lg"
          className="h-14 w-full rounded-2xl px-12 text-lg font-bold shadow-lg shadow-primary/20 md:w-auto"
        >
          {loading ? "Saving..." : isLastStep ? "Complete Section" : "Next Question"}
        </Button>
      </div>
    </div>
  );
}