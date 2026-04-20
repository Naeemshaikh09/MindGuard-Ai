"use client";

import Link from "next/link";
import { ArrowRight, HeartHandshake, Shield, Sparkles, Stethoscope } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageContainer from "../layout/PageContainer";

export default function HeroSection() {
  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      <PageContainer>
        <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col gap-8">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4 text-primary" />
              Privacy-first · DPDP Act 2023 Compliant
            </div>

            <div className="space-y-4">
              <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight text-foreground md:text-5xl">
                Mental wellness support in your language, completely anonymous.
              </h1>
              <p className="max-w-xl text-lg leading-8 text-muted-foreground">
                AI chat in Hindi, Marathi, English & Hinglish. PHQ-9/GAD-7 assessments. Verified Indian therapists. No real name needed.
              </p>
            </div>

            {/* Dual CTA — Patient + Doctor */}
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/onboarding">
                <Button size="lg" className="h-13 rounded-2xl px-8 text-base font-bold gradient-brand border-0 shadow-brand hover:opacity-90 gap-2">
                  I&apos;m a Patient
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/doctor-login">
                <Button size="lg" variant="outline" className="h-13 rounded-2xl border-2 border-slate-200 px-8 text-base font-bold hover:border-primary/30 hover:bg-primary/5 gap-2">
                  <Stethoscope className="h-4 w-4 text-primary" />
                  I&apos;m a Doctor
                </Button>
              </Link>
            </div>

            {/* Stats row */}
            <div className="flex flex-wrap gap-6 text-sm text-slate-500">
              {[
                { value: "50,000+", label: "Users" },
                { value: "500+", label: "Doctors" },
                { value: "8", label: "Languages" },
                { value: "4.9★", label: "Rating" },
              ].map(s => (
                <div key={s.label}>
                  <span className="text-slate-900 font-bold">{s.value}</span>{" "}{s.label}
                </div>
              ))}
            </div>

            {/* Feature cards */}
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">Emotion-Aware AI</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  Sensitive support shaped by emotional context.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">Ethical & Private</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  Anonymous-first design with clear consent.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-white/80 p-4">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">Crisis-Aware</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  Escalation pathways when users need more help.
                </p>
              </div>
            </div>
          </div>

          {/* Right — chat preview */}
          <div className="relative">
            <div className="rounded-[2rem] border border-white/50 bg-white/70 p-5 backdrop-blur-xl shadow-xl shadow-slate-200/50">
              <div className="rounded-[1.5rem] bg-gradient-to-br from-primary/10 via-white to-secondary/10 p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">MindGuard AI</p>
                    <h3 className="text-xl font-semibold tracking-tight">How are you feeling today?</h3>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-xs font-medium text-primary shadow-sm">
                    Safe mode active
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="ml-auto max-w-sm rounded-3xl rounded-br-md bg-primary px-5 py-4 text-sm leading-7 text-primary-foreground">
                    I have been feeling overwhelmed lately and I&apos;m not sure how to explain it.
                  </div>

                  <div className="max-w-md rounded-3xl rounded-bl-md bg-white px-5 py-4 text-sm leading-7 text-foreground shadow-sm">
                    Thank you for sharing that. It sounds like things have been feeling heavy for you.
                    We can take this one step at a time, at your pace. 💙
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-border/70 bg-white p-4">
                      <p className="text-xs text-muted-foreground">Detected emotional tone</p>
                      <p className="mt-2 text-sm font-medium">Anxious · Moderate intensity</p>
                    </div>
                    <div className="rounded-2xl border border-border/70 bg-white p-4">
                      <p className="text-xs text-muted-foreground">Suggested next step</p>
                      <p className="mt-2 text-sm font-medium">Gentle breathing + reflection</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -right-4 -top-5 hidden rounded-2xl border border-white/50 bg-white/80 px-4 py-3 text-sm text-muted-foreground shadow-sm md:block">
              Anonymous · Ethical · Supportive
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
