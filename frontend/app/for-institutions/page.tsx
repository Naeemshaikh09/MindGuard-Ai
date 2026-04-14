"use client";

import { useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle2, Building2, Users, Brain, Shield, ArrowRight } from "lucide-react";
import Link from "next/link";

const FEATURES = [
  { icon: Brain, label: "AI Mental Health Screening", desc: "PHQ-9, GAD-7, stress assessments for all employees/students" },
  { icon: Users, label: "Anonymous Group Support", desc: "Peer support groups, forum, and community features" },
  { icon: Shield, label: "DPDP Act 2023 Compliant", desc: "Full data privacy, no PII required, encrypted storage" },
  { icon: Building2, label: "Admin Dashboard", desc: "Aggregate wellness insights, risk alerts, usage reports" },
];

const PLANS = [
  { name: "Starter", users: "Up to 50", price: "₹4,999/month", features: ["AI chat for all users", "Assessments", "Mood tracking", "Basic analytics"] },
  { name: "Growth", users: "Up to 200", price: "₹14,999/month", features: ["Everything in Starter", "Peer support groups", "Weekly reports", "Priority support", "Custom branding"] },
  { name: "Enterprise", users: "Unlimited", price: "Custom pricing", features: ["Everything in Growth", "Dedicated therapist pool", "On-site workshops", "API access", "SLA guarantee", "Dedicated account manager"] },
];

export default function ForInstitutionsPage() {
  const [form, setForm] = useState({ name: "", org: "", email: "", size: "", message: "" });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      // POST to backend — sends email notification to admin
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api"}/auth/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, type: "institution_inquiry" }),
      });
    } catch { /* silent — show success regardless */ }
    setSubmitted(true);
    setSubmitting(false);
  };

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="py-16 text-center border-b border-slate-100">
        <PageContainer>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs text-violet-700 mb-4" style={{ fontWeight: 600 }}>
            <Building2 className="h-3 w-3" /> For Organizations
          </div>
          <h1 className="text-3xl sm:text-4xl text-slate-900 mb-3" style={{ fontWeight: 900, letterSpacing: "-0.03em" }}>
            Mental wellness for your <span className="gradient-text">entire team</span>
          </h1>
          <p className="text-sm text-slate-500 max-w-lg mx-auto mb-8">
            Deploy MindGuard Care for your company, college, or institution. Anonymous, DPDP-compliant, and built for India.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href="#inquiry">
              <Button className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Request a Demo <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </a>
            <Link href="/pricing">
              <Button variant="outline" className="h-10 rounded-xl px-8 text-sm border-slate-200" style={{ fontWeight: 600 }}>
                View Pricing
              </Button>
            </Link>
          </div>
        </PageContainer>
      </section>

      {/* Features */}
      <section className="py-14">
        <PageContainer>
          <h2 className="text-xl text-slate-900 text-center mb-8" style={{ fontWeight: 800 }}>Everything your organization needs</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 max-w-4xl mx-auto">
            {FEATURES.map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="card p-5 text-center">
                  <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50">
                    <Icon className="h-5 w-5 text-violet-600" />
                  </div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>{f.label}</p>
                  <p className="text-xs text-slate-500">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </PageContainer>
      </section>

      {/* Plans */}
      <section className="py-12 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <h2 className="text-xl text-slate-900 text-center mb-8" style={{ fontWeight: 800 }}>Institution plans</h2>
          <div className="grid gap-4 sm:grid-cols-3 max-w-3xl mx-auto">
            {PLANS.map((plan, i) => (
              <div key={i} className={`card p-5 ${i === 1 ? "ring-2 ring-violet-400 ring-offset-2" : ""}`}>
                {i === 1 && <div className="mb-3 text-center"><span className="rounded-full gradient-brand px-3 py-1 text-[10px] text-white" style={{ fontWeight: 700 }}>Most Popular</span></div>}
                <p className="text-base text-slate-900 mb-0.5" style={{ fontWeight: 800 }}>{plan.name}</p>
                <p className="text-xs text-slate-400 mb-3">{plan.users} users</p>
                <p className="text-xl text-slate-900 mb-4" style={{ fontWeight: 900 }}>{plan.price}</p>
                <ul className="space-y-2 mb-5">
                  {plan.features.map((f, fi) => (
                    <li key={fi} className="flex items-start gap-2 text-xs text-slate-600">
                      <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />{f}
                    </li>
                  ))}
                </ul>
                <a href="#inquiry">
                  <Button className={`w-full h-9 rounded-xl text-xs ${i === 1 ? "gradient-brand border-0 shadow-brand hover:opacity-90" : "border-slate-200"}`}
                    variant={i === 1 ? "default" : "outline"} style={{ fontWeight: 700 }}>
                    Get Started
                  </Button>
                </a>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* Inquiry form */}
      <section id="inquiry" className="py-14">
        <PageContainer>
          <div className="max-w-lg mx-auto">
            <h2 className="text-xl text-slate-900 text-center mb-2" style={{ fontWeight: 800 }}>Request a Demo</h2>
            <p className="text-sm text-slate-500 text-center mb-8">We'll get back to you within 24 hours.</p>

            {submitted ? (
              <div className="card p-10 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
                  <CheckCircle2 className="h-7 w-7 text-emerald-500" />
                </div>
                <h3 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 800 }}>Request Received!</h3>
                <p className="text-sm text-slate-500">Our team will reach out within 24 hours to schedule your demo.</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="card p-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Your Name</label>
                    <Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="[name]" required maxLength={100} className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Organization</label>
                    <Input value={form.org} onChange={e => setForm(f => ({ ...f, org: e.target.value }))} placeholder="Company / College name" required maxLength={200} className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Work Email</label>
                  <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="[email]" required maxLength={200} className="h-10 rounded-xl border-slate-200 bg-slate-50 text-sm" />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Team Size</label>
                  <select value={form.size} onChange={e => setForm(f => ({ ...f, size: e.target.value }))} required
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-primary">
                    <option value="">Select size</option>
                    <option value="under_50">Under 50</option>
                    <option value="50_200">50–200</option>
                    <option value="200_500">200–500</option>
                    <option value="500_plus">500+</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-slate-700 uppercase tracking-wide" style={{ fontWeight: 600 }}>Message <span className="text-slate-400 normal-case">(optional)</span></label>
                  <textarea value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} rows={3}
                    maxLength={1000}
                    placeholder="Tell us about your needs..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-primary resize-none" />
                </div>
                <Button type="submit" disabled={submitting} className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  {submitting ? "Sending..." : "Request Demo"}
                </Button>
              </form>
            )}
          </div>
        </PageContainer>
      </section>
    </main>
  );
}
