"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, CheckCircle2, Star, Shield, Brain,
  Heart, Stethoscope, MessageSquare, BarChart2
} from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import TrustBar from "@/components/common/TrustBar";

// ============================================================================
// DYNAMIC IMPORTS - Lazy load below-fold content
// ============================================================================

// Testimonials section - loads when scrolled into view
const TestimonialsSection = dynamic(
  () => import("@/components/landing/TestimonialsSection"),
  {
    loading: () => (
      <section className="py-20 lg:py-28">
        <PageContainer>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-3xl border-2 border-slate-200 bg-white p-8 animate-pulse">
                <div className="h-5 bg-slate-200 rounded w-20 mb-5" />
                <div className="space-y-2 mb-6">
                  <div className="h-4 bg-slate-200 rounded w-full" />
                  <div className="h-4 bg-slate-200 rounded w-5/6" />
                  <div className="h-4 bg-slate-200 rounded w-4/6" />
                </div>
                <div className="flex items-center gap-4 pt-4 border-t border-slate-100">
                  <div className="h-12 w-12 bg-slate-200 rounded-2xl" />
                  <div className="space-y-2">
                    <div className="h-3 bg-slate-200 rounded w-24" />
                    <div className="h-3 bg-slate-200 rounded w-32" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>
    ),
    ssr: true // Keep SSR for SEO
  }
);

// Featured therapists - loads when scrolled into view
const FeaturedTherapistsSection = dynamic(
  () => import("@/components/landing/FeaturedTherapistsSection"),
  {
    loading: () => (
      <section className="py-14 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="text-center mb-8">
            <div className="h-4 bg-slate-200 rounded w-48 mx-auto mb-2" />
            <div className="h-8 bg-slate-200 rounded w-64 mx-auto mb-2" />
            <div className="h-4 bg-slate-200 rounded w-96 mx-auto" />
          </div>
          <div className="grid gap-4 sm:grid-cols-3 max-w-3xl mx-auto">
            {[1,2,3].map(i => (
              <div key={i} className="rounded-2xl border border-slate-100 bg-white p-5 animate-pulse">
                <div className="h-16 w-16 bg-slate-200 rounded-2xl mx-auto mb-3" />
                <div className="h-4 bg-slate-200 rounded w-32 mx-auto mb-2" />
                <div className="h-3 bg-slate-200 rounded w-24 mx-auto mb-3" />
                <div className="h-8 bg-slate-200 rounded w-full" />
              </div>
            ))}
          </div>
        </PageContainer>
      </section>
    ),
    ssr: true // Keep SSR for SEO
  }
);

// Footer - loads when scrolled into view
const FooterSection = dynamic(
  () => import("@/components/landing/FooterSection"),
  {
    loading: () => (
      <footer className="border-t-2 border-slate-200/60 bg-slate-50 py-12">
        <PageContainer>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 mb-8 animate-pulse">
            {[1,2,3,4].map(i => (
              <div key={i}>
                <div className="h-6 bg-slate-200 rounded w-24 mb-4" />
                <div className="space-y-2.5">
                  {[1,2,3,4].map(j => (
                    <div key={j} className="h-4 bg-slate-200 rounded w-32" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </PageContainer>
      </footer>
    ),
    ssr: true // Keep SSR for SEO
  }
);

// ============================================================================
// CONSTANTS
// ============================================================================

const STATS = [
  { value: "10,000+", label: "Users Supported" },
  { value: "50+", label: "Verified Therapists" },
  { value: "8", label: "Indian Languages" },
  { value: "4.8★", label: "Average Rating" },
];

const HOW_IT_WORKS = [
  { step: "01", title: "Talk to AI", desc: "Chat in Hindi, Marathi, English or Hinglish. Available 24/7, no judgment.", icon: MessageSquare, color: "bg-violet-50 text-violet-600" },
  { step: "02", title: "Take Assessment", desc: "PHQ-9 & GAD-7 screening. Get a personalized care path recommendation.", icon: BarChart2, color: "bg-sky-50 text-sky-600" },
  { step: "03", title: "Book a Therapist", desc: "Connect with verified, RCI-registered professionals in your language.", icon: Stethoscope, color: "bg-emerald-50 text-emerald-600" },
  { step: "04", title: "Track Progress", desc: "Mood trends, session summaries, and AI insights — all in one place.", icon: Heart, color: "bg-rose-50 text-rose-600" },
];

const FEATURES = [
  { icon: Brain, title: "AI Mental Health Support", desc: "Multilingual AI chat with crisis detection, mood tracking, and PHQ-9/GAD-7 assessments.", color: "bg-violet-50 text-violet-600" },
  { icon: Stethoscope, title: "Verified Therapists", desc: "3-layer verified professionals. Book sessions, get AI-generated summaries, track progress.", color: "bg-emerald-50 text-emerald-600" },
  { icon: Shield, title: "100% Private & Secure", desc: "Anonymous by default. DPDP Act 2023 compliant. AES-256 encrypted. No real name needed.", color: "bg-amber-50 text-amber-600" },
  { icon: BarChart2, title: "Smart Care Path", desc: "AI analyzes your assessments and recommends the right level of care — from self-help to urgent support.", color: "bg-blue-50 text-blue-600" },
];

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero - Critical above-fold content */}
      <section className="relative overflow-hidden pt-20 pb-24 lg:pt-28 lg:pb-32">
        {/* Animated gradient background */}
        <div className="absolute inset-0 bg-gradient-to-br from-violet-50 via-purple-50/30 to-blue-50 pointer-events-none">
          <div className="absolute top-20 left-10 w-96 h-96 bg-purple-200/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-20 right-10 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }} />
        </div>
        
        <PageContainer>
          <div className="relative mx-auto max-w-4xl">
            {/* Trust badge */}
            <div className="mb-6 flex justify-center animate-fade-in">
              <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-emerald-500/20 bg-emerald-50/80 backdrop-blur-sm px-5 py-2.5 shadow-sm">
                <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500">
                  <Shield className="h-3 w-3 text-white" />
                </div>
                <span className="text-sm text-emerald-900" style={{ fontWeight: 700 }}>
                  India's #1 Mental Wellness Platform
                </span>
                <span className="text-xs text-emerald-700">·</span>
                <span className="text-xs text-emerald-700" style={{ fontWeight: 600 }}>
                  DPDP Act 2023 Compliant
                </span>
              </div>
            </div>

            {/* Main headline */}
            <div className="text-center mb-8 animate-fade-up">
              <h1 className="mb-5 text-5xl sm:text-6xl lg:text-7xl text-slate-900 leading-[1.1] tracking-tight" style={{ fontWeight: 900 }}>
                You don't have to<br />
                face this{" "}
                <span className="relative inline-block">
                  <span className="bg-gradient-to-r from-[#6c63ff] via-[#8b5cf6] to-[#a78bfa] bg-clip-text text-transparent">
                    alone
                  </span>
                  <svg className="absolute -bottom-2 left-0 w-full" height="12" viewBox="0 0 200 12" fill="none">
                    <path d="M2 10C60 4 140 4 198 10" stroke="url(#gradient)" strokeWidth="3" strokeLinecap="round"/>
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#6c63ff" />
                        <stop offset="50%" stopColor="#8b5cf6" />
                        <stop offset="100%" stopColor="#a78bfa" />
                      </linearGradient>
                    </defs>
                  </svg>
                </span>
              </h1>
              <p className="mb-10 text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed" style={{ fontWeight: 500 }}>
                Mental health support in <span className="text-slate-900 font-semibold">Hindi, Marathi, English & Hinglish</span>.
                <br className="hidden sm:block" />
                Talk to AI 24/7. Connect with verified therapists. <span className="text-slate-900 font-semibold">100% anonymous</span>.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-6">
                <Link href="/onboarding" className="w-full sm:w-auto">
                  <Button size="lg" className="w-full sm:w-auto h-14 rounded-2xl px-10 text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3 group" style={{ fontWeight: 700 }}>
                    Start Free Today
                    <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Link href="/chat" className="w-full sm:w-auto">
                  <Button size="lg" variant="outline" className="w-full sm:w-auto h-14 rounded-2xl px-10 text-base border-2 border-slate-300 hover:border-slate-400 hover:bg-slate-50 transition-all duration-300 gap-3" style={{ fontWeight: 600 }}>
                    <MessageSquare className="h-5 w-5" />
                    Try AI Chat Now
                  </Button>
                </Link>
              </div>

              {/* Trust indicators */}
              <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  No credit card required
                </span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  No real name needed
                </span>
                <span className="hidden sm:inline text-slate-300">•</span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Start in 60 seconds
                </span>
              </div>
            </div>

            {/* Stats */}
            <div className="relative mt-16 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-4xl mx-auto">
              {STATS.map((s, i) => (
                <div 
                  key={s.label} 
                  className="group rounded-2xl border-2 border-slate-200/60 bg-white/80 backdrop-blur-sm p-6 text-center shadow-sm hover:shadow-lg hover:border-primary/30 hover:-translate-y-1 transition-all duration-300"
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <p className="text-3xl lg:text-4xl bg-gradient-to-br from-slate-900 to-slate-700 bg-clip-text text-transparent mb-2" style={{ fontWeight: 900 }}>
                    {s.value}
                  </p>
                  <p className="text-xs text-slate-500" style={{ fontWeight: 600 }}>
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Trust bar */}
      <section className="py-8 bg-gradient-to-r from-emerald-50 via-blue-50 to-purple-50 border-y border-slate-200/60">
        <PageContainer>
          <TrustBar className="max-w-5xl mx-auto" />
        </PageContainer>
      </section>

      {/* How it works */}
      <section className="py-20 lg:py-28">
        <PageContainer>
          <div className="text-center mb-14">
            <p className="text-sm uppercase tracking-wider text-primary mb-3 flex items-center justify-center gap-2" style={{ fontWeight: 700 }}>
              <span className="h-px w-8 bg-primary/30" />
              Simple 4-Step Process
              <span className="h-px w-8 bg-primary/30" />
            </p>
            <h2 className="text-4xl lg:text-5xl text-slate-900 mb-4" style={{ fontWeight: 900 }}>
              How MindGuard works
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              From your first conversation to ongoing support, we're with you every step
            </p>
          </div>
          
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
            {HOW_IT_WORKS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div 
                  key={step.step} 
                  className="relative group"
                  style={{ animationDelay: `${index * 150}ms` }}
                >
                  {index < HOW_IT_WORKS.length - 1 && (
                    <div className="hidden lg:block absolute top-12 left-full w-full h-0.5 bg-gradient-to-r from-slate-200 to-transparent -translate-x-1/2 z-0" />
                  )}
                  
                  <div className="relative rounded-3xl border-2 border-slate-200/60 bg-white p-7 hover:border-primary/30 hover:shadow-xl hover:-translate-y-2 transition-all duration-300 z-10">
                    <div className="absolute -top-4 -right-4 flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-purple-600 text-white shadow-lg" style={{ fontWeight: 900 }}>
                      {index + 1}
                    </div>
                    
                    <div className="mb-5">
                      <div className={`inline-flex h-14 w-14 items-center justify-center rounded-2xl ${step.color} group-hover:scale-110 transition-transform duration-300`}>
                        <Icon className="h-7 w-7" />
                      </div>
                    </div>
                    
                    <h3 className="text-lg text-slate-900 mb-3" style={{ fontWeight: 800 }}>
                      {step.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="text-center mt-12">
            <Link href="/onboarding">
              <Button size="lg" className="h-12 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2" style={{ fontWeight: 700 }}>
                Get Started Now <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </PageContainer>
      </section>

      {/* Features */}
      <section className="py-20 lg:py-28 bg-gradient-to-b from-slate-50 to-white border-t border-slate-200/60">
        <PageContainer>
          <div className="text-center mb-14">
            <p className="text-sm uppercase tracking-wider text-primary mb-3" style={{ fontWeight: 700 }}>
              Everything You Need
            </p>
            <h2 className="text-4xl lg:text-5xl text-slate-900 mb-4" style={{ fontWeight: 900 }}>
              Built for India. Built for you.
            </h2>
            <p className="text-lg text-slate-600 max-w-2xl mx-auto">
              Comprehensive mental health support designed specifically for Indian users
            </p>
          </div>
          
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl mx-auto">
            {FEATURES.map((f, index) => {
              const Icon = f.icon;
              return (
                <div 
                  key={f.title} 
                  className="group relative rounded-3xl border-2 border-slate-200/60 bg-white p-7 hover:border-primary/30 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-primary/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  
                  <div className="relative">
                    <div className={`mb-5 inline-flex h-16 w-16 items-center justify-center rounded-2xl ${f.color} group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                      <Icon className="h-8 w-8" />
                    </div>
                    <h3 className="text-lg text-slate-900 mb-3" style={{ fontWeight: 800 }}>
                      {f.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {f.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* Testimonials - Lazy Loaded */}
      <TestimonialsSection />

      {/* Featured Therapists - Lazy Loaded */}
      <FeaturedTherapistsSection />

      {/* Trust section */}
      <section className="py-12 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>Your privacy is our foundation</h2>
            <p className="text-sm text-slate-500 mb-6">MindGuard is built with privacy-first architecture. No real name required, ever.</p>
            <TrustBar variant="compact" />
          </div>
        </PageContainer>
      </section>

      {/* CTA */}
      <section className="py-20 lg:py-28 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-purple-500/5 to-blue-500/5" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiM2YzYzZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PHBhdGggZD0iTTM2IDM0djItaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6bTAtNHYyaDJ2LTJoLTJ6Ii8+PC9nPjwvZz48L3N2Zz4=')] opacity-40" />
        
        <PageContainer>
          <div className="relative max-w-4xl mx-auto text-center">
            <div className="mb-8">
              <h2 className="text-4xl lg:text-5xl text-slate-900 mb-5 leading-tight" style={{ fontWeight: 900 }}>
                Ready to start your<br />
                <span className="bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                  wellness journey?
                </span>
              </h2>
              <p className="text-xl text-slate-600 max-w-2xl mx-auto" style={{ fontWeight: 500 }}>
                Join thousands of Indians who found support with MindGuard.
                <br />
                <span className="text-slate-900 font-semibold">Free forever. No credit card. No real name needed.</span>
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
              <Link href="/onboarding" className="w-full sm:w-auto">
                <Button size="lg" className="w-full sm:w-auto h-16 rounded-2xl px-12 text-lg gradient-brand border-0 shadow-brand hover:shadow-2xl hover:scale-105 transition-all duration-300 gap-3 group" style={{ fontWeight: 700 }}>
                  Get Started Free
                  <ArrowRight className="h-6 w-6 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/for-doctors" className="w-full sm:w-auto">
                <Button size="lg" variant="outline" className="w-full sm:w-auto h-16 rounded-2xl px-12 text-lg border-2 border-slate-300 hover:border-slate-400 hover:bg-white transition-all duration-300 gap-3" style={{ fontWeight: 600 }}>
                  <Stethoscope className="h-6 w-6" />
                  For Therapists
                </Button>
              </Link>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100">
                  <Shield className="h-4 w-4 text-emerald-600" />
                </div>
                <span style={{ fontWeight: 600 }}>DPDP Act 2023</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                </div>
                <span style={{ fontWeight: 600 }}>AES-256 Encrypted</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100">
                  <Heart className="h-4 w-4 text-purple-600" />
                </div>
                <span style={{ fontWeight: 600 }}>10,000+ Users</span>
              </div>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Footer - Lazy Loaded */}
      <FooterSection />
    </main>
  );
}
