"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type AssessmentResultProps = {
  phqScore: number;
  gadScore: number;
  phqSeverity: string;
  gadSeverity: string;
  wellnessScore: number;
};

function getWellnessTone(score: number) {
  if (score >= 75) {
    return {
      label: "Stable support zone",
      description:
        "Your current responses suggest a relatively steady emotional state, though reflection and continued self-care can still be helpful.",
    };
  }
  if (score >= 50) {
    return {
      label: "Needs gentle support",
      description:
        "Your responses suggest that some areas may benefit from closer reflection, supportive tools, and consistent emotional check-ins.",
    };
  }
  if (score >= 25) {
    return {
      label: "Higher support recommended",
      description:
        "Your responses suggest meaningful emotional strain. The platform will guide you toward supportive resources and more attentive follow-up.",
    };
  }
  return {
    label: "Immediate support sensitivity",
    description:
      "Your responses suggest a higher level of emotional difficulty. The platform should respond carefully and make supportive resources easy to access.",
    };
  }


export default function AssessmentResult({
  phqScore,
  gadScore,
  phqSeverity,
  gadSeverity,
  wellnessScore,
}: AssessmentResultProps) {
  const router = useRouter();
  const tone = getWellnessTone(wellnessScore);

  return (
    <div className="mx-auto max-w-4xl rounded-[2.5rem] border border-slate-200 bg-white p-10 shadow-xl shadow-slate-200/50 md:p-14">
      <div className="mb-8 inline-flex rounded-full bg-primary/10 px-5 py-2.5 text-sm font-bold text-primary">
        Assessment reflection summary
      </div>

      <h2 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
        Here is a gentle summary of your check-in
      </h2>

      <p className="mt-6 max-w-3xl text-lg leading-relaxed text-muted-foreground md:text-xl">
        These results are not a diagnosis. They are simply a reflection of the answers you
        shared, intended to support awareness and guide the next steps in a responsible way.
      </p>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        <div className="rounded-[2rem] border border-slate-100 bg-slate-50/50 p-8 transition-all hover:bg-white hover:shadow-md">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-400">PHQ-9 inspired</p>
          <h3 className="mt-4 text-5xl font-black text-slate-900">{phqScore}</h3>
          <p className="mt-3 text-lg font-bold text-primary">{phqSeverity}</p>
        </div>

        <div className="rounded-[2rem] border border-slate-100 bg-slate-50/50 p-8 transition-all hover:bg-white hover:shadow-md">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-400">GAD-7 inspired</p>
          <h3 className="mt-4 text-5xl font-black text-slate-900">{gadScore}</h3>
          <p className="mt-3 text-lg font-bold text-primary">{gadSeverity}</p>
        </div>

        <div className="rounded-[2rem] border-2 border-primary/10 bg-primary/5 p-8 transition-all hover:bg-white hover:shadow-md">
          <p className="text-sm font-bold uppercase tracking-wider text-primary/60">Wellness score</p>
          <h3 className="mt-4 text-5xl font-black text-primary">{wellnessScore}<span className="text-2xl opacity-50">/100</span></h3>
          <p className="mt-3 text-lg font-bold text-slate-900">{tone.label}</p>
        </div>
      </div>

      <div className="mt-10 space-y-6">
        <div className="rounded-[2rem] border border-slate-100 bg-white p-8 shadow-sm">
          <h3 className="text-xl font-bold text-slate-900">What this may mean</h3>
          <p className="mt-4 text-lg leading-relaxed text-slate-500">
            {tone.description}
          </p>
        </div>

        <div className="rounded-[2rem] border-2 border-indigo-100 bg-indigo-50/30 p-8">
          <h3 className="text-xl font-bold text-indigo-900">Recommended next step</h3>
          <p className="mt-4 text-lg leading-relaxed text-indigo-700/80">
            Continue to your dashboard to explore AI support, mood tracking, journaling,
            and guided resources tailored to your current emotional state.
          </p>
        </div>
      </div>

      <div className="mt-12 flex justify-end pt-8 border-t border-slate-100">
        <Button
          onClick={() => router.push("/dashboard")}
          size="lg"
          className="h-16 w-full rounded-2xl px-12 text-lg font-bold shadow-xl shadow-primary/20 md:w-auto"
        >
          Go to My Dashboard
        </Button>
      </div>
    </div>
  );
}