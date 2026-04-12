"use client";

/**
 * Stepper — per design.md shared components spec
 * Multi-step progress indicator.
 * variant="bar"      — segmented progress bar (default)
 * variant="dots"     — dot indicators
 * variant="numbered" — numbered circles with labels
 */

interface StepperProps {
  steps: string[];
  currentStep: number; // 1-indexed
  variant?: "bar" | "dots" | "numbered";
  className?: string;
}

export default function Stepper({
  steps,
  currentStep,
  variant = "bar",
  className = "",
}: StepperProps) {
  const total = steps.length;

  if (variant === "dots") {
    return (
      <div
        data-testid="stepper-dots"
        className={`flex items-center justify-center gap-2 ${className}`}
        role="progressbar"
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Step ${currentStep} of ${total}: ${steps[currentStep - 1]}`}
      >
        {steps.map((_, i) => (
          <div
            key={i}
            className={`rounded-full transition-all duration-300 ${
              i + 1 < currentStep
                ? "h-2 w-2 bg-primary"
                : i + 1 === currentStep
                ? "h-2.5 w-2.5 bg-primary ring-2 ring-primary/30"
                : "h-2 w-2 bg-slate-200"
            }`}
          />
        ))}
      </div>
    );
  }

  if (variant === "numbered") {
    return (
      <div
        data-testid="stepper-numbered"
        className={`flex items-center ${className}`}
        role="progressbar"
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-label={`Step ${currentStep} of ${total}: ${steps[currentStep - 1]}`}
      >
        {steps.map((label, i) => {
          const stepNum = i + 1;
          const isDone = stepNum < currentStep;
          const isActive = stepNum === currentStep;
          return (
            <div key={i} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-1">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs transition-all ${
                    isDone
                      ? "bg-primary text-white"
                      : isActive
                      ? "bg-primary text-white ring-4 ring-primary/20"
                      : "bg-slate-100 text-slate-400 border border-slate-200"
                  }`}
                  style={{ fontWeight: 700 }}
                >
                  {isDone ? "✓" : stepNum}
                </div>
                <span
                  className={`hidden sm:block text-[10px] text-center max-w-[64px] leading-tight ${
                    isActive ? "text-primary" : isDone ? "text-slate-600" : "text-slate-400"
                  }`}
                  style={{ fontWeight: isActive ? 700 : 500 }}
                >
                  {label}
                </span>
              </div>
              {i < total - 1 && (
                <div
                  className={`mx-1 h-0.5 flex-1 rounded-full transition-all ${
                    stepNum < currentStep ? "bg-primary" : "bg-slate-200"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  }

  // bar (default)
  return (
    <div
      data-testid="stepper-bar"
      className={`space-y-1.5 ${className}`}
      role="progressbar"
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label={`Step ${currentStep} of ${total}: ${steps[currentStep - 1]}`}
    >
      <div className="flex items-center gap-1.5">
        {steps.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
              i + 1 < currentStep
                ? "bg-primary"
                : i + 1 === currentStep
                ? "bg-primary/50"
                : "bg-slate-200"
            }`}
          />
        ))}
      </div>
      <p className="text-xs text-slate-400">
        Step {currentStep} of {total} —{" "}
        <span style={{ fontWeight: 600 }}>{steps[currentStep - 1]}</span>
      </p>
    </div>
  );
}
