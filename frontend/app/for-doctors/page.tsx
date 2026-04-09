"use client";

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Stethoscope, IndianRupee, Brain, Calendar, ArrowRight, Star } from "lucide-react";
import Link from "next/link";

const BENEFITS = [
  { icon: IndianRupee, label: "Earn ₹15,000–₹80,000/month", desc: "Set your own fees. Keep 80% of every session." },
  { icon: Brain, label: "AI-Assisted Notes", desc: "Auto-generated SOAP notes and session summaries after every session." },
  { icon: Calendar, label: "Flexible Scheduling", desc: "Set your own availability. Accept or decline bookings." },
  { icon: Star, label: "Build Your Reputation", desc: "Verified badge, patient reviews, and profile visibility." },
];

const SAAS_FEATURES = [
  "Verified doctor profile with badge",
  "AI-generated SOAP notes after each session",
  "Session summary reports for patients",
  "Earnings dashboard + payout tracking",
  "Availability calendar management",
  "Patient history and progress view",
  "Secure video/audio/chat sessions",
  "Crisis alert system",
  "WhatsApp + email notifications",
  "DPDP Act 2023 compliant platform",
];

export default function ForDoctorsPage() {
  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="py-16 text-center border-b border-slate-100">
        <PageContainer>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs text-emerald-700 mb-4" style={{ fontWeight: 600 }}>
            <Stethoscope className="h-3 w-3" /> For Mental Health Professionals
          </div>
          <h1 className="text-3xl sm:text-4xl text-slate-900 mb-3" style={{ fontWeight: 900, letterSpacing: "-0.03em" }}>
            Grow your practice with <span className="gradient-text">MindGuard Care</span>
          </h1>
          <p className="text-sm text-slate-500 max-w-lg mx-auto mb-8">
            Join India's fastest-growing mental health platform. Get verified, set your fees, and connect with patients who need you.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/doctors/register">
              <Button className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Register as Therapist <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </Link>
            <Link href="/doctor-pricing">
              <Button variant="outline" className="h-10 rounded-xl px-8 text-sm border-slate-200" style={{ fontWeight: 600 }}>
                View Pricing & Commission
              </Button>
            </Link>
            <Link href="/doctor-login">
              <Button variant="outline" className="h-10 rounded-xl px-8 text-sm border-slate-200" style={{ fontWeight: 600 }}>
                Doctor Sign In
              </Button>
            </Link>
          </div>
        </PageContainer>
      </section>

      {/* Benefits */}
      <section className="py-14">
        <PageContainer>
          <h2 className="text-xl text-slate-900 text-center mb-8" style={{ fontWeight: 800 }}>Why join MindGuard Care?</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 max-w-4xl mx-auto">
            {BENEFITS.map((b, i) => {
              const Icon = b.icon;
              return (
                <div key={i} className="card p-5 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50">
                    <Icon className="h-5 w-5 text-violet-600" />
                  </div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{b.label}</p>
                  <p className="text-xs text-slate-500">{b.desc}</p>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* SaaS Plan */}
      <section className="py-12 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <div className="max-w-lg mx-auto">
            <div className="card p-8">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xl text-slate-900" style={{ fontWeight: 900 }}>Doctor SaaS Plan</p>
                <span className="rounded-full gradient-brand px-3 py-1 text-xs text-white" style={{ fontWeight: 700 }}>Most Popular</span>
              </div>
              <p className="text-3xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                ₹999<span className="text-sm text-slate-400 ml-1" style={{ fontWeight: 400 }}>/month</span>
              </p>
              <p className="text-xs text-slate-500 mb-6">+ 20% platform commission on sessions. No hidden fees.</p>

              <ul className="space-y-2.5 mb-6">
                {SAAS_FEATURES.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />{f}
                  </li>
                ))}
              </ul>

              <Link href="/doctors/register">
                <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  Get Started — Register Now
                </Button>
              </Link>
              <p className="text-center text-xs text-slate-400 mt-3">
                Free during beta · Verification takes 2-3 business days
              </p>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* How it works */}
      <section className="py-14">
        <PageContainer>
          <h2 className="text-xl text-slate-900 text-center mb-8" style={{ fontWeight: 800 }}>How it works</h2>
          <div className="max-w-2xl mx-auto space-y-4">
            {[
              { step: "1", title: "Register & Submit Documents", desc: "Fill out your profile with degree, registration number, and specializations. Upload your certificates." },
              { step: "2", title: "Get Verified", desc: "Our team reviews your credentials within 2-3 business days. You'll receive a verified badge." },
              { step: "3", title: "Set Your Availability", desc: "Configure your schedule, fees, and session modes (video/audio/chat)." },
              { step: "4", title: "Start Seeing Patients", desc: "Patients book sessions, pay online, and join via secure video call. AI handles notes and summaries." },
            ].map((s, i) => (
              <div key={i} className="flex items-start gap-4 card p-5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl gradient-brand text-white text-sm" style={{ fontWeight: 800 }}>
                  {s.step}
                </div>
                <div>
                  <p className="text-sm text-slate-900 mb-0.5" style={{ fontWeight: 700 }}>{s.title}</p>
                  <p className="text-xs text-slate-500">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* CTA */}
      <section className="py-12 bg-slate-900">
        <PageContainer>
          <div className="text-center">
            <h2 className="text-2xl text-white mb-3" style={{ fontWeight: 800 }}>Ready to join?</h2>
            <p className="text-slate-400 text-sm mb-6">Join 50+ verified therapists already on MindGuard Care.</p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/doctors/register">
                <Button className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  Register as Therapist
                </Button>
              </Link>
              <Link href="/doctor-login">
                <Button variant="outline" className="h-10 rounded-xl px-8 text-sm border-slate-600 text-slate-300 hover:bg-slate-800" style={{ fontWeight: 600 }}>
                  Already registered? Sign In
                </Button>
              </Link>
            </div>
            <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-800 p-4 max-w-sm mx-auto">
              <p className="text-xs text-slate-400 mb-1" style={{ fontWeight: 600 }}>Try the demo doctor account</p>
              <p className="text-xs text-slate-500">Email: <span className="text-slate-300">demo.doctor@mindguard.care</span></p>
              <p className="text-xs text-slate-500">Password: <span className="text-slate-300">Demo@1234</span></p>
            </div>
          </div>
        </PageContainer>
      </section>
    </main>
  );
}
