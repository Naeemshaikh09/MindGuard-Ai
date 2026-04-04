"use client";

import { ShieldCheck, HeartHandshake, Sparkles, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

type WelcomeCardProps = { onNext: () => void };

const FEATURES = [
  { icon: ShieldCheck, color: "bg-violet-50 text-violet-600", title: "100% Anonymous", desc: "No real name needed. Your identity stays private." },
  { icon: HeartHandshake, color: "bg-rose-50 text-rose-600", title: "AI + Human Care", desc: "AI for 24/7 support. Verified therapists when you need more." },
  { icon: Sparkles, color: "bg-amber-50 text-amber-600", title: "8 Indian Languages", desc: "Hindi, Marathi, Tamil, Telugu, Bengali & more." },
];

export default function WelcomeCard({ onNext }: WelcomeCardProps) {
  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-8 md:p-10">
        <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-primary/8 px-3 py-1.5 text-xs text-primary" style={{ fontWeight: 600 }}>
          <Sparkles className="h-3.5 w-3.5" />
          India&apos;s Mental Wellness Platform
        </div>

        <h1 className="mb-3 text-2xl text-slate-900 md:text-3xl" style={{ fontWeight: 800 }}>
          Welcome to MindGuard AI
        </h1>
        <p className="mb-8 text-sm leading-relaxed text-slate-500">
          A safe, private space to reflect on your emotions, get AI-guided support, and connect with verified therapists — all in your language.
        </p>

        <div className="mb-8 space-y-3">
          {FEATURES.map(f => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${f.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{f.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <Button onClick={onNext} data-testid="begin-journey-btn" className="w-full h-11 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
          Begin Your Journey <ArrowRight className="h-4 w-4" />
        </Button>

        <p className="mt-4 text-center text-xs text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:underline" style={{ fontWeight: 600 }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
