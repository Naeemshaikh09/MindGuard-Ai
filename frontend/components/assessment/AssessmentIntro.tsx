"use client";

import { ClipboardList, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

type AssessmentIntroProps = {
  onStart: () => void;
};

export default function AssessmentIntro({ onStart }: AssessmentIntroProps) {
  return (
    <div className="mx-auto max-w-4xl rounded-[2.5rem] border border-slate-200 bg-white p-10 shadow-xl shadow-slate-200/50 md:p-14">
      <div className="mb-8 inline-flex items-center gap-2 rounded-full bg-primary/10 px-5 py-2.5 text-sm font-bold text-primary">
        <ClipboardList className="h-4 w-4" />
        Gentle self-assessment
      </div>

      <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
        Let’s begin with a calm check-in
      </h1>

      <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">
        This short assessment is designed to help the platform better understand your
        recent emotional experience. It is not a diagnosis. It is simply a structured
        and gentle way to support reflection and guide the next steps responsibly.
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-[2rem] border border-slate-100 bg-slate-50/50 p-7 transition-all hover:bg-white hover:shadow-md">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
            <Sparkles className="h-6 w-6" />
          </div>
          <h3 className="mb-3 text-lg font-bold text-slate-900">Few minutes</h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            The experience is broken into small steps so it feels manageable and calm.
          </p>
        </div>

        <div className="rounded-[2rem] border border-slate-100 bg-slate-50/50 p-7 transition-all hover:bg-white hover:shadow-md">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h3 className="mb-3 text-lg font-bold text-slate-900">Private</h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            Your responses are used to personalize support in a privacy-aware way.
          </p>
        </div>

        <div className="rounded-[2rem] border border-slate-100 bg-slate-50/50 p-7 transition-all hover:bg-white hover:shadow-md">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <ClipboardList className="h-6 w-6" />
          </div>
          <h3 className="mb-3 text-lg font-bold text-slate-900">Supportive</h3>
          <p className="text-base leading-relaxed text-muted-foreground">
            Questions are presented clearly, without pressure or clinical harshness.
          </p>
        </div>
      </div>

      <div className="mt-12 rounded-[2rem] border-2 border-primary/10 bg-primary/5 p-7">
        <p className="text-lg font-medium leading-relaxed text-slate-700">
          You can pause mentally at any time. There is no “right” answer here — only what
          best reflects how you’ve been feeling recently.
        </p>
      </div>

      <div className="mt-12 flex justify-end pt-8 border-t border-slate-100">
        <Button
          onClick={onStart}
          size="lg"
          className="h-14 w-full rounded-2xl px-12 text-lg font-bold shadow-lg shadow-primary/20 md:w-auto"
        >
          Start Assessment
        </Button>
      </div>
    </div>
  );
}