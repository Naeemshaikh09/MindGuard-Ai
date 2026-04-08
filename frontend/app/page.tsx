"use client";

import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle2, Star, Shield, Brain, Heart, Stethoscope, MessageSquare, BarChart2, Sparkles } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";

const STATS = [
  { value: "10,000+", label: "Users Supported" },
  { value: "50+", label: "Verified Therapists" },
  { value: "8", label: "Indian Languages" },
  { value: "4.8★", label: "Average Rating" },
];

const FEATURES = [
  { icon: Brain, title: "AI Mental Health Support", desc: "Chat in Hindi, Marathi, English or Hinglish. Crisis detection, mood tracking, PHQ-9 & GAD-7 assessments.", color: "bg-violet-50 text-violet-600" },
  { icon: Stethoscope, title: "Verified Therapists", desc: "3-layer verified mental health professionals. Book sessions, get AI-generated summaries, track progress.", color: "bg-emerald-50 text-emerald-600" },
  { icon: BarChart2, title: "Smart Care Path", desc: "AI analyzes your assessments and recommends the right level of care — from self-help to urgent support.", color: "bg-blue-50 text-blue-600" },
  { icon: Heart, title: "Guided Recovery", desc: "Structured 7-day programs for exam stress, anxiety, burnout, sleep recovery, and more.", color: "bg-rose-50 text-rose-600" },
  { icon: Shield, title: "100% Private & Secure", desc: "Anonymous by default. DPDP Act 2023 compliant. AES-256 encrypted. No real name needed.", color: "bg-amber-50 text-amber-600" },
  { icon: MessageSquare, title: "Community Support", desc: "Anonymous peer support groups, community forum, and group chat rooms — you're not alone.", color: "bg-sky-50 text-sky-600" },
];

const TESTIMONIALS = [
  { text: "MindGuard helped me understand my anxiety and find the right therapist. The Hindi support made it so much easier.", name: "Priya S.", role: "Student, Mumbai", avatar: "🐱" },
  { text: "The AI chat is available at 2am when I need it most. It actually understands Hinglish!", name: "Rahul M.", role: "Software Engineer, Bangalore", avatar: "🦊" },
  { text: "As a therapist, the AI intake summaries save me 20 minutes per session. My patients love it too.", name: "Dr. Ananya K.", role: "Psychologist, Chennai", avatar: "🦉" },
];

const PLANS = [
  { name: "Free", price: "₹0", period: "forever", features: ["20 AI chats/day", "Mood tracking", "PHQ-9 & GAD-7", "Community forum", "Crisis resources"], cta: "Get Started Free", href: "/onboarding", highlight: false },
  { name: "Plus", price: "₹299", period: "month", features: ["Unlimited AI chat", "Advanced analytics", "Weekly AI reports", "All meditation sessions", "Priority support"], cta: "Start Plus", href: "/upgrade", highlight: true },
  { name: "Care", price: "₹999", period: "month", features: ["Everything in Plus", "1 therapy session/month", "Session AI summaries", "Doctor matching AI", "Crisis support 24/7"], cta: "Start Care", href: "/upgrade", highlight: false },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-20">
        {/* Background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-violet-50/80 via-white to-blue-50/50 pointer-events-none" />
        <div className="absolute top-0 right-0 h-[500px] w-[500px] rounded-full bg-primary/5 blur-3xl pointer-events-none" />

        <PageContainer>
          <div className="relative mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-xs text-primary" style={{ fontWeight: 600 }}>
              <Sparkles className="h-3.5 w-3.5" />
              India's Mental Wellness Platform · DPDP Act 2023 Compliant
            </div>
            <h1 className="mb-5 text-4xl sm:text-5xl text-slate-900 leading-tight tracking-tight" style={{ fontWeight: 900 }}>
              Mental health support<br />
              <span className="bg-gradient-to-r from-[#6c63ff] to-[#8b5cf6] bg-clip-text text-transparent">in your language.</span>
            </h1>
            <p className="mb-8 text-lg text-slate-500 max-w-xl mx-auto leading-relaxed">
              AI-powered support in Hindi, Marathi, English & Hinglish. Verified therapists. Anonymous. Free to start.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/onboarding">
                <Button size="lg" className="h-12 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  Start Free Today <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/doctors">
                <Button size="lg" variant="outline" className="h-12 rounded-xl px-8 text-sm border-slate-200 hover:border-slate-300" style={{ fontWeight: 600 }}>
                  Find a Therapist
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">No credit card · No real name needed · Start in 60 seconds</p>
          </div>

          {/* Stats */}
          <div className="relative mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-2xl mx-auto">
            {STATS.map(s => (
              <div key={s.label} className="rounded-2xl border border-slate-100 bg-white p-4 text-center shadow-xs">
                <p className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5" style={{ fontWeight: 500 }}>{s.label}</p>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Features */}
      <section className="py-16 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>Everything you need</p>
            <h2 className="text-2xl sm:text-3xl text-slate-900" style={{ fontWeight: 800 }}>Built for India. Built for you.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(f => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-slate-100 bg-white p-5 hover:shadow-md transition-shadow">
                  <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${f.color}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-sm text-slate-900 mb-1.5" style={{ fontWeight: 700 }}>{f.title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* Testimonials */}
      <section className="py-16">
        <PageContainer>
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>What people say</p>
            <h2 className="text-2xl sm:text-3xl text-slate-900" style={{ fontWeight: 800 }}>Real stories, real impact.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 max-w-4xl mx-auto">
            {TESTIMONIALS.map(t => (
              <div key={t.name} className="rounded-2xl border border-slate-100 bg-white p-5">
                <div className="flex gap-0.5 mb-3">
                  {[1,2,3,4,5].map(i => <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-lg">{t.avatar}</div>
                  <div>
                    <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{t.name}</p>
                    <p className="text-[10px] text-slate-400">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Pricing */}
      <section className="py-16 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>Simple pricing</p>
            <h2 className="text-2xl sm:text-3xl text-slate-900" style={{ fontWeight: 800 }}>Start free. Upgrade when ready.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 max-w-3xl mx-auto">
            {PLANS.map(p => (
              <div key={p.name} className={`rounded-2xl border p-5 ${p.highlight ? "border-primary/30 bg-white shadow-brand" : "border-slate-100 bg-white"}`}>
                {p.highlight && (
                  <div className="mb-3 text-center">
                    <span className="rounded-full gradient-brand px-3 py-1 text-[10px] text-white" style={{ fontWeight: 700 }}>Most Popular</span>
                  </div>
                )}
                <p className="text-base text-slate-900 mb-0.5" style={{ fontWeight: 800 }}>{p.name}</p>
                <div className="flex items-baseline gap-1 mb-4">
                  <span className="text-2xl text-slate-900" style={{ fontWeight: 900 }}>{p.price}</span>
                  <span className="text-xs text-slate-400">/{p.period}</span>
                </div>
                <ul className="space-y-2 mb-5">
                  {p.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />{f}
                    </li>
                  ))}
                </ul>
                <Link href={p.href}>
                  <Button className={`w-full h-9 rounded-xl text-xs ${p.highlight ? "gradient-brand border-0 shadow-brand hover:opacity-90" : "border-slate-200"}`}
                    variant={p.highlight ? "default" : "outline"} style={{ fontWeight: 700 }}>
                    {p.cta}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* CTA */}
      <section className="py-16 bg-slate-900">
        <PageContainer>
          <div className="text-center max-w-xl mx-auto">
            <h2 className="text-2xl sm:text-3xl text-white mb-3" style={{ fontWeight: 800 }}>Your mental health matters.</h2>
            <p className="text-slate-400 text-sm mb-7">Join thousands of Indians taking care of their mental wellness. Free, anonymous, and in your language.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/onboarding">
                <Button size="lg" className="h-11 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  Start Free Today <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/doctors">
                <Button size="lg" variant="outline" className="h-11 rounded-xl px-8 text-sm border-slate-700 text-slate-300 hover:bg-slate-800" style={{ fontWeight: 600 }}>
                  Find a Therapist
                </Button>
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white py-8">
        <PageContainer>
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <span className="text-xl">🧠</span>
              <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>MindGuard AI</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
              <Link href="/doctors" className="hover:text-slate-600">Find Therapist</Link>
              <Link href="/pricing" className="hover:text-slate-600">Pricing</Link>
              <Link href="/for-institutions" className="hover:text-slate-600">For Orgs</Link>
              <Link href="/for-doctors" className="hover:text-slate-600">For Doctors</Link>
              <Link href="/therapist" className="hover:text-slate-600">Resources</Link>
              <Link href="/settings" className="hover:text-slate-600">Privacy</Link>
              <Link href="/developer" className="hover:text-slate-600 opacity-30">Dev</Link>
            </div>
            <p className="text-xs text-slate-400">© 2026 MindGuard AI · DPDP Act 2023</p>
          </div>
        </PageContainer>
      </footer>
    </main>
  );
}
