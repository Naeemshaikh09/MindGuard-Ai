"use client";

import Navbar from "@/components/layout/Navbar";
import HeroSection from "@/components/landing/HeroSection";
import TrustSection from "@/components/landing/TrustSection";
import FeaturePreview from "@/components/landing/FeaturePreview";
import EthicsSection from "@/components/landing/EthicsSection";
import LanguageSelector from "@/components/landing/LanguageSelector";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";

const PRICING = [
  {
    name: "Free",
    price: "₹0",
    period: "forever",
    desc: "Start your wellness journey",
    features: ["AI chat support", "PHQ-9 & GAD-7 screening", "Mood tracking", "Crisis resources", "8 Indian languages"],
    cta: "Get Started Free",
    href: "/onboarding",
    highlight: false,
  },
  {
    name: "Plus",
    price: "₹149",
    period: "per month",
    desc: "For deeper support",
    features: ["Everything in Free", "Unlimited AI sessions", "Full session reports", "Voice assistant", "Guided meditation", "Priority support"],
    cta: "Start Plus",
    href: "/onboarding",
    highlight: true,
  },
  {
    name: "Care",
    price: "₹499",
    period: "per month",
    desc: "AI + Human therapy",
    features: ["Everything in Plus", "Discounted therapist sessions", "Priority booking", "Session summaries", "Progress tracking", "WhatsApp reports"],
    cta: "Start Care",
    href: "/onboarding",
    highlight: false,
  },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <LanguageSelector />
      <Navbar />
      <HeroSection />
      <TrustSection />
      <FeaturePreview />
      <EthicsSection />

      {/* Pricing */}
      <section id="pricing" className="py-16">
        <PageContainer>
          <div className="mb-10 text-center">
            <p className="text-xs uppercase tracking-widest text-primary mb-3" style={{ fontWeight: 600 }}>Pricing</p>
            <h2 className="text-3xl text-slate-900 md:text-4xl" style={{ fontWeight: 800 }}>
              Affordable mental wellness for India
            </h2>
            <p className="mt-3 text-slate-500">Start free. Upgrade when you need more.</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3 max-w-4xl mx-auto">
            {PRICING.map(p => (
              <div key={p.name} className={`card p-6 relative ${p.highlight ? "border-primary/30 shadow-brand" : ""}`}>
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="rounded-full gradient-brand px-3 py-1 text-xs text-white" style={{ fontWeight: 700 }}>Most Popular</span>
                  </div>
                )}
                <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 600 }}>{p.name}</p>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="text-3xl text-slate-900" style={{ fontWeight: 900 }}>{p.price}</span>
                  <span className="text-xs text-slate-400">/{p.period}</span>
                </div>
                <p className="text-xs text-slate-500 mb-5">{p.desc}</p>
                <ul className="space-y-2 mb-6">
                  {p.features.map(f => (
                    <li key={f} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link href={p.href}>
                  <Button className={`w-full h-9 rounded-lg text-xs ${p.highlight ? "gradient-brand border-0 shadow-brand hover:opacity-90" : "border-slate-200"}`}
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
          <div className="text-center">
            <h2 className="text-3xl text-white md:text-4xl mb-4" style={{ fontWeight: 800 }}>
              Your mental health matters.
            </h2>
            <p className="text-slate-400 mb-8 max-w-lg mx-auto">
              Join thousands of Indians who are taking care of their mental wellness with MindGuard AI.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link href="/onboarding">
                <Button size="lg" className="h-11 gap-2 rounded-xl px-8 text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                  Start Free Today <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/therapist">
                <Button size="lg" variant="outline" className="h-11 rounded-xl px-8 text-sm border-slate-700 text-slate-300 hover:bg-slate-800 hover:border-slate-600" style={{ fontWeight: 600 }}>
                  <Phone className="mr-2 h-4 w-4" />
                  Find a Therapist
                </Button>
              </Link>
            </div>
          </div>
        </PageContainer>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-100 bg-white py-10">
        <PageContainer>
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg gradient-brand">
                <span className="text-xs text-white" style={{ fontWeight: 800 }}>M</span>
              </div>
              <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>MindGuard AI</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-400">
              <Link href="/therapist" className="hover:text-slate-600 transition-colors">Therapist</Link>
              <Link href="/pricing" className="hover:text-slate-600 transition-colors">Pricing</Link>
              <Link href="/for-institutions" className="hover:text-slate-600 transition-colors">For Institutions</Link>
              <Link href="/for-doctors" className="hover:text-slate-600 transition-colors">For Doctors</Link>
              <Link href="/resources" className="hover:text-slate-600 transition-colors">Resources</Link>
              <Link href="/settings" className="hover:text-slate-600 transition-colors">Privacy</Link>
              <Link href="/admin" className="hover:text-slate-600 transition-colors">Admin</Link>
            </div>
            <p className="text-xs text-slate-400">© 2026 MindGuard AI. DPDP Act 2023 Compliant.</p>
          </div>
        </PageContainer>
      </footer>
    </main>
  );
}
