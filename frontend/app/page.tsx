"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import Navbar from "@/components/layout/Navbar";
import { Button } from "@/components/ui/button";
import {
  ArrowRight, CheckCircle2, Star, Shield, Brain,
  Heart, Stethoscope, MessageSquare, BarChart2, Lock
} from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import api from "@/lib/api";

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

const TESTIMONIALS = [
  { text: "MindGuard helped me understand my anxiety and find the right therapist. The Hindi support made it so much easier.", name: "Priya S.", role: "Student, Mumbai", avatar: "https://api.dicebear.com/9.x/avataaars/svg?seed=Priya&backgroundColor=ffd5dc&clotheType=BlazerSweater&hairColor=BrownDark&topType=LongHairStraight" },
  { text: "The AI chat is available at 2am when I need it most. It actually understands Hinglish!", name: "Rahul M.", role: "Software Engineer, Bangalore", avatar: "https://api.dicebear.com/9.x/avataaars/svg?seed=Rahul&backgroundColor=b6e3f4&clotheType=Hoodie&hairColor=Black&facialHairType=BeardLight" },
  { text: "As a therapist, the AI intake summaries save me 20 minutes per session. My patients love it too.", name: "Dr. Ananya K.", role: "Psychologist, Chennai", avatar: "https://api.dicebear.com/9.x/avataaars/svg?seed=Ananya&backgroundColor=c1f0c8&clotheType=BlazerShirt&hairColor=BrownDark&topType=LongHairCurvy&accessoriesType=Prescription01" },
];

const TRUST_BADGES = [
  { icon: <Lock className="h-4 w-4" />, label: "AES-256 Encrypted" },
  { icon: <Shield className="h-4 w-4" />, label: "DPDP Act 2023" },
  { icon: <CheckCircle2 className="h-4 w-4" />, label: "Anonymous by Default" },
  { icon: <Star className="h-4 w-4" />, label: "RCI Verified Doctors" },
];

// Featured therapists — loads from API
function FeaturedTherapists() {
  const [doctors, setDoctors] = useState<any[]>([]);
  useEffect(() => {
    api.get("/doctors?sort=rating&limit=3").then(r => setDoctors(r.data.data.doctors?.slice(0, 3) || [])).catch(() => {});
  }, []);
  if (doctors.length === 0) return null;
  return (
    <section className="py-14 bg-slate-50/60 border-t border-slate-100">
      <PageContainer>
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>Verified professionals</p>
          <h2 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>Meet our top therapists</h2>
          <p className="text-sm text-slate-500 mt-2">All professionals are identity-verified and credential-checked by our team.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3 max-w-3xl mx-auto">
          {doctors.map(doc => (
            <div key={doc._id} className="rounded-2xl border border-slate-100 bg-white p-5 text-center">
              <div className="relative mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 overflow-hidden">
                {doc.photo ? (
                  <img src={doc.photo} alt={doc.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-2xl text-slate-400" style={{ fontWeight: 800 }}>{doc.name?.charAt(0)}</span>
                )}
                {doc.isVerified && (
                  <div className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
                    <CheckCircle2 className="h-3 w-3 text-white" />
                  </div>
                )}
              </div>
              <p className="text-sm text-slate-900 mb-0.5" style={{ fontWeight: 700 }}>{doc.name}</p>
              <p className="text-xs text-slate-500 capitalize mb-2">{doc.category?.replace("_", " ")}</p>
              <div className="flex items-center justify-center gap-1 mb-3">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>{doc.rating}</span>
                <span className="text-[10px] text-slate-400">({doc.reviewCount})</span>
              </div>
              <div className="flex flex-wrap justify-center gap-1 mb-3">
                {doc.specializations?.slice(0, 2).map((s: string) => (
                  <span key={s} className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] text-primary" style={{ fontWeight: 600 }}>{s}</span>
                ))}
              </div>
              <p className="text-xs text-slate-500 mb-3">Starting ₹{doc.sessionFees?.thirtyMin}/30min</p>
              <Link href={`/doctors/${doc._id}`}>
                <Button size="sm" variant="outline" className="w-full h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                  View Profile
                </Button>
              </Link>
            </div>
          ))}
        </div>
        <div className="text-center mt-6">
          <Link href="/doctors">
            <Button variant="outline" className="h-10 rounded-xl px-8 text-sm border-slate-200 gap-2" style={{ fontWeight: 600 }}>
              View All Therapists <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </PageContainer>
    </section>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden pt-16 pb-20 border-b border-slate-100">
        <div className="absolute inset-0 bg-gradient-to-br from-violet-50/60 via-white to-blue-50/40 pointer-events-none" />
        <PageContainer>
          <div className="relative mx-auto max-w-2xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs text-primary" style={{ fontWeight: 600 }}>
              India's Mental Wellness Platform · DPDP Act 2023 Compliant
            </div>
            <h1 className="mb-4 text-4xl sm:text-5xl text-slate-900 leading-tight tracking-tight" style={{ fontWeight: 900 }}>
              Mental health support<br />
              <span className="bg-gradient-to-r from-[#6c63ff] to-[#8b5cf6] bg-clip-text text-transparent">in your language.</span>
            </h1>
            <p className="mb-8 text-base text-slate-500 max-w-lg mx-auto leading-relaxed">
              AI-powered support in Hindi, Marathi, English & Hinglish. Verified therapists. Anonymous. Free to start.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/onboarding">
                <Button size="lg" className="h-11 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  Start Free Today <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/doctors">
                <Button size="lg" variant="outline" className="h-11 rounded-xl px-8 text-sm border-slate-200 hover:border-slate-300" style={{ fontWeight: 600 }}>
                  Find a Therapist
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-400">No credit card · No real name needed · Start in 60 seconds</p>
          </div>

          {/* Stats */}
          <div className="relative mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 max-w-xl mx-auto">
            {STATS.map(s => (
              <div key={s.label} className="rounded-2xl border border-slate-100 bg-white p-4 text-center shadow-xs">
                <p className="text-xl text-slate-900" style={{ fontWeight: 900 }}>{s.value}</p>
                <p className="text-[10px] text-slate-400 mt-0.5" style={{ fontWeight: 500 }}>{s.label}</p>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* How it works */}
      <section className="py-16">
        <PageContainer>
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>Simple process</p>
            <h2 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>How MindGuard works</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 max-w-4xl mx-auto">
            {HOW_IT_WORKS.map(step => {
              const Icon = step.icon;
              return (
                <div key={step.step} className="relative rounded-2xl border border-slate-100 bg-white p-5">
                  <div className="mb-3 flex items-center gap-3">
                    <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${step.color}`}>
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <span className="text-xs text-slate-300" style={{ fontWeight: 800 }}>{step.step}</span>
                  </div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{step.title}</p>
                  <p className="text-xs text-slate-500 leading-relaxed">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* Features */}
      <section className="py-14 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="text-center mb-10">
            <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>Everything you need</p>
            <h2 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>Built for India. Built for you.</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map(f => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="rounded-2xl border border-slate-100 bg-white p-5">
                  <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl ${f.color}`}>
                    <Icon className="h-4.5 w-4.5" />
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
      <section className="py-14">
        <PageContainer>
          <div className="text-center mb-10">
            <h2 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>What people are saying</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3 max-w-4xl mx-auto">
            {TESTIMONIALS.map(t => (
              <div key={t.name} className="rounded-2xl border border-slate-100 bg-white p-5">
                <div className="flex mb-3">
                  {[1,2,3,4,5].map(i => <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
                </div>
                <p className="text-sm text-slate-600 leading-relaxed mb-4 italic">&ldquo;{t.text}&rdquo;</p>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 overflow-hidden">
                    <img src={t.avatar} alt={t.name} className="h-full w-full" loading="lazy" />
                  </div>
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

      {/* Featured Therapists */}
      <FeaturedTherapists />

      {/* Trust section */}
      <section className="py-12 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="max-w-2xl mx-auto text-center">
            <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>Your privacy is our foundation</h2>
            <p className="text-sm text-slate-500 mb-8">MindGuard is built with privacy-first architecture. No real name required, ever.</p>
            <div className="flex flex-wrap justify-center gap-3">
              {TRUST_BADGES.map(b => (
                <div key={b.label} className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs text-slate-600" style={{ fontWeight: 600 }}>
                  <span className="text-emerald-500">{b.icon}</span>
                  {b.label}
                </div>
              ))}
            </div>
          </div>
        </PageContainer>
      </section>

      {/* CTA */}
      <section className="py-16">
        <PageContainer>
          <div className="max-w-lg mx-auto text-center">
            <h2 className="text-2xl text-slate-900 mb-3" style={{ fontWeight: 900 }}>Start your wellness journey today.</h2>
            <p className="text-sm text-slate-500 mb-6">Free forever. No credit card. No real name needed.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/onboarding">
                <Button className="h-11 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                  Get Started Free <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/for-doctors">
                <Button variant="outline" className="h-11 rounded-xl px-8 text-sm border-slate-200" style={{ fontWeight: 600 }}>
                  For Therapists
                </Button>
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-8">
        <PageContainer>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-lg">🧠</span>
              <span className="text-sm text-slate-700" style={{ fontWeight: 700 }}>MindGuard AI</span>
              <span className="text-xs text-slate-400">· India's Mental Wellness Platform</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <Link href="/pricing" className="hover:text-slate-600 transition-colors">Pricing</Link>
              <Link href="/for-doctors" className="hover:text-slate-600 transition-colors">For Doctors</Link>
              <Link href="/for-institutions" className="hover:text-slate-600 transition-colors">For Orgs</Link>
              <Link href="/resources" className="hover:text-slate-600 transition-colors">Resources</Link>
              <Link href="/therapist" className="hover:text-slate-600 transition-colors">Helplines</Link>
            </div>
            <p className="text-xs text-slate-400">© 2026 MindGuard AI · DPDP Act 2023</p>
          </div>
        </PageContainer>
      </footer>
    </main>
  );
}
