"use client";

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Check, Sparkles, Shield, Zap, Heart } from "lucide-react";

const PLANS = [
  {
    name: "Free",
    price: 0,
    period: "forever",
    description: "Start your mental wellness journey",
    icon: Heart,
    color: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200",
    features: [
      "AI chat (20 messages/day)",
      "Mood tracking",
      "Basic journal (5 entries)",
      "PHQ-9 & GAD-7 assessments",
      "Community forum access",
      "Guided meditation (3 sessions)",
    ],
    cta: "Get Started Free",
    ctaHref: "/onboarding",
    ctaStyle: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    popular: false,
  },
  {
    name: "Plus",
    price: 299,
    period: "month",
    description: "For consistent mental wellness",
    icon: Zap,
    color: "text-violet-600",
    bg: "bg-violet-50",
    border: "border-violet-200",
    features: [
      "Unlimited AI chat",
      "Advanced mood analytics",
      "Unlimited journal entries",
      "Weekly AI insights report",
      "Vent mode (unlimited)",
      "All meditation sessions",
      "Peer support groups",
      "Data export (DPDP compliant)",
      "Priority support",
    ],
    cta: "Start Plus",
    ctaHref: "/upgrade",
    ctaStyle: "gradient-brand border-0 text-white shadow-brand hover:opacity-90",
    popular: true,
  },
  {
    name: "Care",
    price: 999,
    period: "month",
    description: "Full therapy + AI support",
    icon: Shield,
    color: "text-sky-600",
    bg: "bg-sky-50",
    border: "border-sky-200",
    features: [
      "Everything in Plus",
      "1 therapy session/month included",
      "Session AI summaries",
      "Doctor matching AI",
      "Progress tracking across sessions",
      "Crisis support (24/7)",
      "Family account (2 members)",
      "Dedicated care manager",
    ],
    cta: "Start Care",
    ctaHref: "/upgrade",
    ctaStyle: "border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100",
    popular: false,
  },
];

const FAQS = [
  { q: "Can I cancel anytime?", a: "Yes. No contracts, no lock-ins. Cancel from your settings page anytime." },
  { q: "Is my data private?", a: "Absolutely. We follow DPDP Act 2023 guidelines. Your data is encrypted and never sold." },
  { q: "Are the therapists verified?", a: "All therapists on MindGuard are RCI/MCI registered and manually verified by our team." },
  { q: "What payment methods are accepted?", a: "UPI, credit/debit cards, net banking, and wallets via Razorpay." },
  { q: "Is there a student discount?", a: "Yes — students get 40% off Plus with a valid .edu email. Contact support." },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="pt-16 pb-10 text-center">
        <PageContainer>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs text-violet-700 mb-4" style={{ fontWeight: 600 }}>
            <Sparkles className="h-3 w-3" /> Simple, transparent pricing
          </div>
          <h1 className="text-3xl sm:text-4xl text-slate-900 mb-3" style={{ fontWeight: 900, letterSpacing: "-0.03em" }}>
            Invest in your{" "}
            <span className="gradient-text">mental health</span>
          </h1>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Start free. Upgrade when you need more. No hidden fees, no surprises.
          </p>
        </PageContainer>
      </section>

      {/* Plans */}
      <section className="pb-16">
        <PageContainer>
          <div className="grid gap-5 sm:grid-cols-3 max-w-4xl mx-auto">
            {PLANS.map((plan) => {
              const Icon = plan.icon;
              return (
                <div key={plan.name}
                  className={`relative card p-6 flex flex-col ${plan.popular ? "ring-2 ring-violet-400 ring-offset-2" : ""}`}>
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <span className="rounded-full gradient-brand px-3 py-1 text-[10px] text-white" style={{ fontWeight: 700 }}>
                        Most Popular
                      </span>
                    </div>
                  )}

                  <div className={`mb-4 inline-flex h-9 w-9 items-center justify-center rounded-xl ${plan.bg}`}>
                    <Icon className={`h-4.5 w-4.5 ${plan.color}`} />
                  </div>

                  <p className="text-base text-slate-900 mb-0.5" style={{ fontWeight: 800 }}>{plan.name}</p>
                  <p className="text-xs text-slate-400 mb-4">{plan.description}</p>

                  <div className="mb-5">
                    {plan.price === 0 ? (
                      <p className="text-3xl text-slate-900" style={{ fontWeight: 900 }}>Free</p>
                    ) : (
                      <p className="text-3xl text-slate-900" style={{ fontWeight: 900 }}>
                        ₹{plan.price}
                        <span className="text-sm text-slate-400 ml-1" style={{ fontWeight: 400 }}>/{plan.period}</span>
                      </p>
                    )}
                  </div>

                  <ul className="space-y-2.5 mb-6 flex-1">
                    {plan.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                        <Check className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <Link href={plan.ctaHref}>
                    <Button className={`w-full h-9 rounded-xl text-sm ${plan.ctaStyle}`} style={{ fontWeight: 700 }}>
                      {plan.cta}
                    </Button>
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Annual note */}
          <p className="text-center text-xs text-slate-400 mt-5">
            Save 20% with annual billing · GST included in all prices
          </p>
        </PageContainer>
      </section>

      {/* FAQ */}
      <section className="py-12 bg-slate-50/60 border-t border-slate-100">
        <PageContainer>
          <h2 className="text-xl text-slate-900 text-center mb-8" style={{ fontWeight: 800 }}>Frequently asked questions</h2>
          <div className="max-w-2xl mx-auto space-y-4">
            {FAQS.map((faq, i) => (
              <div key={i} className="card p-5">
                <p className="text-sm text-slate-900 mb-1.5" style={{ fontWeight: 700 }}>{faq.q}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </PageContainer>
      </section>

      {/* CTA */}
      <section className="py-14">
        <PageContainer>
          <div className="max-w-lg mx-auto text-center">
            <h2 className="text-2xl text-slate-900 mb-3" style={{ fontWeight: 900 }}>Ready to start?</h2>
            <p className="text-sm text-slate-500 mb-6">Join thousands of people taking care of their mental health with MindGuard.</p>
            <Link href="/onboarding">
              <Button className="h-10 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                Get Started Free
              </Button>
            </Link>
          </div>
        </PageContainer>
      </section>
    </main>
  );
}
