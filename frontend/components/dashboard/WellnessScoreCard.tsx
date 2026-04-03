"use client";

import { HeartPulse } from "lucide-react";
import { getWellnessLabel } from "@/lib/assessment-data";
import { useLanguage } from "@/context/LanguageContext";

type WellnessScoreCardProps = {
  score: number;
  riskLevel?: string;
  streak?: number;
};

export default function WellnessScoreCard({
  score,
  riskLevel = "moderate",
  streak = 0,
}: WellnessScoreCardProps) {
  const { t } = useLanguage();
  const result = getWellnessLabel(score);

  return (
    <div className="rounded-[2.5rem] border border-slate-200 bg-white p-10 shadow-sm md:p-12">
      <div className="flex flex-col items-start justify-between gap-8 md:flex-row">
        <div className="flex-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-5 py-2.5 text-sm font-bold text-primary">
            <HeartPulse className="h-4 w-4" />
            {t("dashboard.wellness")}
          </div>
          <h2 className="mt-6 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
            {t("dashboard.wellness")}
          </h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-slate-500">
            {result.description}
          </p>
        </div>

        <div className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-3xl bg-primary/10 text-primary md:h-40 md:w-40">
          <div className="text-center">
            <p className="text-4xl font-black md:text-5xl">{score}</p>
            <p className="mt-1 text-sm font-bold opacity-60 uppercase tracking-widest">/100</p>
          </div>
          <div className="absolute -bottom-2 -right-2 h-10 w-10 animate-bounce items-center justify-center rounded-full bg-white text-xl shadow-lg flex">
            {score >= 75 ? "✨" : score >= 50 ? "🌱" : "💙"}
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border-2 border-primary/10 bg-primary/5 p-6 transition-all hover:bg-white hover:shadow-md">
          <p className="text-sm font-bold uppercase tracking-wider text-primary/60">Current state</p>
          <p className="mt-3 text-xl font-black text-slate-900">{result.label}</p>
        </div>

        <div className="rounded-2xl border-2 border-slate-100 bg-slate-50/30 p-6 transition-all hover:bg-white hover:shadow-md">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-400">{t("dashboard.risk")}</p>
          <p className="mt-3 text-xl font-black capitalize text-slate-900">{riskLevel}</p>
        </div>

        <div className="rounded-2xl border-2 border-slate-100 bg-slate-50/30 p-6 transition-all hover:bg-white hover:shadow-md">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-400">{t("dashboard.streak")}</p>
          <p className="mt-3 text-xl font-black text-slate-900">{streak} day{streak !== 1 ? "s" : ""}</p>
        </div>
      </div>
    </div>
  );
}