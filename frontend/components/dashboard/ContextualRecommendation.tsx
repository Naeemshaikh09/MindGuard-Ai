"use client";

/**
 * ContextualRecommendation — per design.md §5 User Dashboard
 * Shown when no upcoming session. Suggests AI chat or doctor booking
 * based on onboarding preferences stored in localStorage.
 */

import Link from "next/link";
import { Brain, Stethoscope, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";

interface ContextualRecommendationProps {
  phq9Severity?: string | null;
  gad7Severity?: string | null;
}

export default function ContextualRecommendation({
  phq9Severity,
  gad7Severity,
}: ContextualRecommendationProps) {
  const [intent, setIntent] = useState<"ai" | "doctor" | "both" | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("onboarding_progress");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed.intent) setIntent(parsed.intent);
      }
    } catch { /* ignore */ }
  }, []);

  // Derive recommendation from severity if no onboarding intent
  const hasSevere = [phq9Severity, gad7Severity].some(
    s => s === "severe" || s === "moderately_severe" || s === "moderate"
  );

  const showDoctor = intent === "doctor" || intent === "both" || hasSevere;
  const showAI = intent === "ai" || intent === "both" || !hasSevere;

  return (
    <div
      data-testid="contextual-recommendation"
      className="rounded-2xl border border-slate-200 bg-white p-5"
    >
      <p className="text-xs text-slate-400 uppercase tracking-wider mb-3" style={{ fontWeight: 600 }}>
        Recommended for you
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {showAI && (
          <Link href="/chat">
            <div className="flex items-center gap-3 rounded-xl border border-violet-100 bg-violet-50 p-3 hover:border-violet-200 hover:bg-violet-100/60 transition-all cursor-pointer">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-violet-100">
                <Brain className="h-4.5 w-4.5 text-violet-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>Talk to AI</p>
                <p className="text-[10px] text-slate-500">Available 24/7 · Free</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </div>
          </Link>
        )}
        {showDoctor && (
          <Link href="/doctors">
            <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 hover:border-emerald-200 hover:bg-emerald-100/60 transition-all cursor-pointer">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100">
                <Stethoscope className="h-4.5 w-4.5 text-emerald-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>Book a Therapist</p>
                <p className="text-[10px] text-slate-500">Verified professionals</p>
              </div>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
            </div>
          </Link>
        )}
      </div>
      {!showAI && !showDoctor && (
        <div className="flex gap-2">
          <Link href="/chat" className="flex-1">
            <Button size="sm" className="w-full h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand" style={{ fontWeight: 700 }}>
              Talk to AI
            </Button>
          </Link>
          <Link href="/doctors" className="flex-1">
            <Button size="sm" variant="outline" className="w-full h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
              Find Therapist
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
