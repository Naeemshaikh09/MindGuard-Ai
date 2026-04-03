"use client";

import { useState } from "react";
import { Lock, Eye, AlertCircle, Shield, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

type ConsentCardProps = { onNext: () => void; onBack: () => void };

const ITEMS = [
  { icon: Lock, color: "bg-violet-50 text-violet-600", title: "Your data stays private", desc: "Anonymous by default. You control what you share." },
  { icon: Eye, color: "bg-sky-50 text-sky-600", title: "AI transparency", desc: "AI provides supportive guidance — not clinical diagnosis." },
  { icon: AlertCircle, color: "bg-amber-50 text-amber-600", title: "Not a replacement", desc: "For emergencies, please contact iCall: 9152987821 or 112." },
  { icon: Shield, color: "bg-emerald-50 text-emerald-600", title: "You stay in control", desc: "Delete your data anytime from Settings." },
];

export default function ConsentCard({ onNext, onBack }: ConsentCardProps) {
  const [checked, setChecked] = useState(false);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="card p-8 md:p-10">
        <h2 className="mb-2 text-2xl text-slate-900" style={{ fontWeight: 800 }}>Before we begin</h2>
        <p className="mb-6 text-sm text-slate-500">Please read and agree to continue.</p>

        <div className="mb-6 grid gap-3 sm:grid-cols-2">
          {ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{item.title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mb-6 flex items-start gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <Checkbox id="consent" checked={checked} onCheckedChange={v => setChecked(Boolean(v))} className="mt-0.5 h-4 w-4" />
          <label htmlFor="consent" className="text-xs leading-relaxed text-slate-700 cursor-pointer" style={{ fontWeight: 500 }}>
            I understand MindGuard AI is an emotional wellness support platform, not a replacement for licensed care. I consent to continue with a privacy-aware, AI-assisted experience.
          </label>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onBack} className="h-11 flex-1 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>Back</Button>
          <Button onClick={onNext} disabled={!checked} className="h-11 flex-1 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
            Continue <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
