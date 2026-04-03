"use client";

import Link from "next/link";
import { ArrowRight, HeartHandshake, Shield, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageContainer from "../layout/PageContainer";
import { useLanguage } from "@/context/LanguageContext";

export default function HeroSection() {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      <PageContainer>
        <div className="grid items-center gap-14 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex flex-col gap-8">
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/15 bg-white/70 px-4 py-2 text-sm text-muted-foreground soft-shadow">
              <Shield className="h-4 w-4 text-primary" />
              Privacy-first emotional wellness support
            </div>

            <div className="space-y-6">
              <h1 className="max-w-4xl text-4xl font-semibold leading-tight tracking-tight text-foreground md:text-6xl">
                {t("hero.title")}
              </h1>

              <p className="max-w-2xl text-lg leading-8 text-muted-foreground md:text-xl">
                {t("hero.description")}
              </p>
            </div>

            <div className="flex flex-col gap-5 sm:flex-row">
              <Link href="/onboarding">
                <Button size="lg" className="h-16 rounded-[2rem] px-10 text-lg font-bold shadow-xl shadow-primary/20 transition-all hover:scale-[1.02] active:scale-[0.98]">
                  {t("hero.cta.start")}
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>

              <Link href="/login">
                <Button size="lg" variant="outline" className="h-16 rounded-[2rem] border-2 border-slate-200 px-10 text-lg font-bold transition-all hover:bg-slate-50 hover:text-primary active:scale-[0.98]">
                  {t("hero.cta.login")}
                </Button>
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-border/70 bg-white/80 p-4 soft-shadow">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">Emotion-Aware AI</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  Sensitive support responses shaped by emotional context.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-white/80 p-4 soft-shadow">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/10 text-secondary">
                  <Shield className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">Ethical & Private</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  Anonymous-first design with clear consent and visibility.
                </p>
              </div>

              <div className="rounded-2xl border border-border/70 bg-white/80 p-4 soft-shadow">
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <h3 className="mb-1 text-sm font-semibold">Crisis-Aware Support</h3>
                <p className="text-sm leading-6 text-muted-foreground">
                  Guidance and escalation pathways when users need more help.
                </p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="hero-glow rounded-[2rem] border border-white/50 bg-white/70 p-5 backdrop-blur-xl">
              <div className="rounded-[1.5rem] bg-gradient-to-br from-primary/10 via-white to-secondary/10 p-6">
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">MindGuard Session</p>
                    <h3 className="text-2xl font-semibold tracking-tight">How are you feeling today?</h3>
                  </div>
                  <div className="rounded-full bg-white px-3 py-1 text-xs font-medium text-primary soft-shadow">
                    Safe mode active
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="ml-auto max-w-sm rounded-3xl rounded-br-md bg-primary px-5 py-4 text-sm leading-7 text-primary-foreground">
                    I have been feeling overwhelmed lately and I’m not sure how to explain it.
                  </div>

                  <div className="max-w-md rounded-3xl rounded-bl-md bg-white px-5 py-4 text-sm leading-7 text-foreground soft-shadow">
                    Thank you for sharing that. It sounds like things have been feeling heavy for you.
                    We can take this one step at a time, at your pace.
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-border/70 bg-white p-4">
                      <p className="text-xs text-muted-foreground">Detected emotional tone</p>
                      <p className="mt-2 text-sm font-medium">Anxious • Moderate intensity</p>
                    </div>
                    <div className="rounded-2xl border border-border/70 bg-white p-4">
                      <p className="text-xs text-muted-foreground">Suggested next step</p>
                      <p className="mt-2 text-sm font-medium">Gentle breathing + reflection prompt</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -right-4 -top-5 hidden rounded-2xl border border-white/50 bg-white/80 px-4 py-3 text-sm text-muted-foreground soft-shadow md:block">
              Anonymous • Ethical • Supportive
            </div>
          </div>
        </div>
      </PageContainer>
    </section>
  );
}