"use client";

import { useEffect, useState } from "react";
import { Wind } from "lucide-react";
import { Button } from "@/components/ui/button";

const phases = [
  { label: "Breathe in", seconds: 4 },
  { label: "Hold", seconds: 4 },
  { label: "Breathe out", seconds: 6 },
];

export default function BreathingExercise() {
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(phases[0].seconds);

  useEffect(() => {
    if (!isRunning) return;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev > 1) return prev - 1;

        const nextPhase = (phaseIndex + 1) % phases.length;
        setPhaseIndex(nextPhase);
        return phases[nextPhase].seconds;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isRunning, phaseIndex]);

  const currentPhase = phases[phaseIndex];

  const toggleExercise = () => {
    if (!isRunning) {
      setPhaseIndex(0);
      setSecondsLeft(phases[0].seconds);
    }
    setIsRunning((prev) => !prev);
  };

  return (
    <div className="rounded-[2rem] border border-border/70 bg-white/85 p-6 soft-shadow">
      <div className="mb-5 inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm text-accent-foreground">
        <Wind className="h-4 w-4" />
        Guided breathing
      </div>

      <h3 className="text-xl font-semibold tracking-tight">
        A gentle breathing reset
      </h3>

      <p className="mt-3 text-sm leading-7 text-muted-foreground">
        This exercise is designed to slow the pace and help settle your attention. You can
        follow the rhythm visually and breathe without trying to force anything.
      </p>

      <div className="mt-8 flex flex-col items-center">
        <div
          className={`flex h-44 w-44 items-center justify-center rounded-full bg-gradient-to-br from-primary/15 to-secondary/15 text-center transition-all duration-700 ${
            isRunning
              ? currentPhase.label === "Breathe in"
                ? "scale-110"
                : currentPhase.label === "Hold"
                ? "scale-100"
                : "scale-90"
              : "scale-100"
          }`}
        >
          <div>
            <p className="text-sm text-muted-foreground">{currentPhase.label}</p>
            <p className="mt-2 text-4xl font-semibold text-foreground">{secondsLeft}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-center">
        <Button onClick={toggleExercise} className="rounded-full px-6">
          {isRunning ? "Pause Exercise" : "Start Exercise"}
        </Button>
      </div>
    </div>
  );
}