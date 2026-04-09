"use client";

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  CheckCircle2, IndianRupee, Shield, Users, BarChart2,
  Video, MessageSquare, Phone, Star, Zap, Clock
} from "lucide-react";

const PLANS = [
  {
    name: "Starter",
    subtitle: "For new practitioners",
    commission: "25%",
    net: "75%",
    monthly: "Free",
    color: "border-slate-200",
    badge: null,
    features: [
      "Up to 20 sessions/month",
      "Basic profile listing",
      "Video, audio & chat sessions",
      "Patient intake forms",
      "SOAP notes",
      "Monthly payout (NEFT/UPI)",
      "Email support",
    ],
    cta: "Get Started",
    ctaHref: "/doctors/register",
    ctaStyle: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  },
  {
    name: "Professional",
    subtitle: "For established therapists",
    commission: "20%",
    net: "80%",
    monthly: "Free",
    color: "border-primary/30 ring-2 ring-primary/10",
    badge: "Most Popular",
    features: [
      "Unlimited sessions",
      "Priority profile placement",
      "Video, audio & chat sessions",
      "AI patient intake summaries",
      "SOAP notes + session history",
      "Bi-weekly payout",
      "Risk-flagged patient alerts",
      "Analytics dashboard",
      "Priority support",
    ],
    cta: "Apply Now",
    ctaHref: "/doctors/register",
    ctaStyle: "gradient-brand border-0 shadow-brand text-white hover:opacity-90",
  },
  {
    name: "Enterprise",
    subtitle: "For clinics & institutions",
    commission: "Custom",
    net: "Custom",
    monthly: "Contact us",
    color: "border-slate-200",
    badge: null,
    features: [
      "Multi-doctor accounts",
      "Custom commission structure",
      "Dedicated account manager",
      "White-label options",
      "API access",
      "Custom reporting",
      "SLA support",
      "Compliance & audit logs",
    ],
    cta: "Contact Sales",
    ctaHref: "/for-institutions",
    ctaStyle: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  },
];

const FEATURES = [
  { icon: Video, label: "Multi-mode Sessions", desc: "Video, audio, and chat — patients choose what's comfortable" },
  { icon: Shield, label: "Verified Badge", desc: "3-layer credential verification builds patient trust" },
  { icon: IndianRupee, label: "Transparent Payouts", desc: "Clear commission structure, bi-weekly NEFT/UPI payouts" },
  { icon: Users, label: "Patient Management", desc: "Intake forms, SOAP notes, risk flags, session history" },
  { icon: BarChart2, label: "Earnings Analytics", desc: "Monthly statements, CSV export, payout tracking" },
  { icon: Zap, label: "AI Intake Summaries", desc: "AI-generated patient context before each session" },
];

export default function DoctorPricingPage() {
  return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <PageContainer>
        <div className="py-12 space-y-16">

          {/* Hero */}
          <div className="text-center max-w-2xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 mb-4">
              <Star className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs text-primary" style={{ fontWeight: 600 }}>For Mental Health Professionals</span>
            </div>
            <h1 className="text-3xl text-slate-900 mb-3" style={{ fontWeight: 900 }}>
              Grow your practice with <span className="gradient-text">MindGuard</span>
            </h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              Join India's trusted mental health platform. Set your own fees, manage your schedule, and reach patients who need you — with full clinical tools built in.
            </p>
          </div>

          {/* Stats bar */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 max-w-3xl mx-auto">
            {[
              { value: "500+", label: "Verified Doctors" },
              { value: "10,000+", label: "Patients Helped" },
              { value: "₹0", label: "Platform Fee" },
              { value: "80%", label: "You Keep" },
            ].map(s => (
              <div key={s.label} className="card p-4 text-center">
                <p className="text-2xl text-primary" style={{ fontWeight: 900 }}>{s.value}</p>
                <p className="text-xs text-slate-500 mt-0.5" style={{ fontWeight: 500 }}>{s.label}</p>
              </div>
            ))}
          </div>

          {/* Plans */}
          <div>
            <h2 className="text-center text-xl text-slate-900 mb-8" style={{ fontWeight: 800 }}>Commission Structure</h2>
            <div className="grid gap-5 md:grid-cols-3 max-w-5xl mx-auto">
              {PLANS.map(plan => (
                <div key={plan.name} className={`relative rounded-2xl border bg-white p-6 ${plan.color}`}>
                  {plan.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="rounded-full gradient-brand px-3 py-1 text-[10px] text-white" style={{ fontWeight: 700 }}>{plan.badge}</span>
                    </div>
                  )}
                  <div className="mb-5">
                    <p className="text-base text-slate-900" style={{ fontWeight: 800 }}>{plan.name}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{plan.subtitle}</p>
                  </div>

                  <div className="mb-5 rounded-xl bg-slate-50 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs text-slate-500">Platform commission</span>
                      <span className="text-sm text-slate-700" style={{ fontWeight: 700 }}>{plan.commission}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-500">You receive</span>
                      <span className="text-sm text-emerald-600" style={{ fontWeight: 800 }}>{plan.net}</span>
                    </div>
                    <div className="mt-3 pt-3 border-t border-slate-200 flex items-center justify-between">
                      <span className="text-xs text-slate-500">Monthly fee</span>
                      <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{plan.monthly}</span>
                    </div>
                  </div>

                  <ul className="space-y-2 mb-6">
                    {plan.features.map(f => (
                      <li key={f} className="flex items-start gap-2 text-xs text-slate-600">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Link href={plan.ctaHref}>
                    <Button className={`w-full h-10 rounded-xl text-sm ${plan.ctaStyle}`} style={{ fontWeight: 700 }}>
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Platform features */}
          <div className="max-w-4xl mx-auto">
            <h2 className="text-center text-xl text-slate-900 mb-8" style={{ fontWeight: 800 }}>Everything you need to practice online</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(f => {
                const Icon = f.icon;
                return (
                  <div key={f.label} className="card p-5">
                    <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10">
                      <Icon className="h-4.5 w-4.5 text-primary" />
                    </div>
                    <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{f.label}</p>
                    <p className="text-xs text-slate-500 leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* How payouts work */}
          <div className="max-w-3xl mx-auto">
            <h2 className="text-center text-xl text-slate-900 mb-8" style={{ fontWeight: 800 }}>How payouts work</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { step: "1", icon: Clock, title: "Session completed", desc: "Patient pays at booking. Funds held securely." },
                { step: "2", icon: IndianRupee, title: "Commission deducted", desc: "Platform commission (20%) is deducted automatically." },
                { step: "3", icon: CheckCircle2, title: "Payout released", desc: "Your 80% is transferred via NEFT/UPI bi-weekly." },
              ].map(s => {
                const Icon = s.icon;
                return (
                  <div key={s.step} className="card p-5 text-center">
                    <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full gradient-brand text-white text-sm" style={{ fontWeight: 800 }}>
                      {s.step}
                    </div>
                    <Icon className="h-5 w-5 text-primary mx-auto mb-2" />
                    <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{s.title}</p>
                    <p className="text-xs text-slate-500">{s.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* CTA */}
          <div className="max-w-xl mx-auto text-center rounded-2xl gradient-brand p-8 text-white">
            <h2 className="text-xl mb-2" style={{ fontWeight: 800 }}>Ready to join MindGuard?</h2>
            <p className="text-sm opacity-80 mb-6">Registration is free. Get verified and start accepting patients within 2–3 business days.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link href="/doctors/register">
                <Button className="h-11 rounded-xl px-8 text-sm bg-white text-primary hover:bg-slate-50" style={{ fontWeight: 700 }}>
                  Register as Doctor
                </Button>
              </Link>
              <Link href="/doctor-login">
                <Button variant="outline" className="h-11 rounded-xl px-8 text-sm border-white/30 text-white hover:bg-white/10" style={{ fontWeight: 600 }}>
                  Already registered? Sign in
                </Button>
              </Link>
            </div>
          </div>

        </div>
      </PageContainer>
    </main>
  );
}
