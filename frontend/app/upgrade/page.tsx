"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { Check, Zap, Shield, Sparkles, ArrowLeft, RefreshCw } from "lucide-react";
import { toast } from "@/lib/toast";
import CouponInput from "@/components/common/CouponInput";

type Sub = { plan: string; status: string; endDate?: string; billingCycle?: string; amount?: number };

const PLANS = [
  {
    id: "plus",
    name: "Plus",
    monthlyPrice: 299,
    annualPrice: 2872, // 299*12*0.8
    icon: Zap,
    color: "text-violet-600",
    bg: "bg-violet-50",
    border: "border-violet-200",
    ring: "ring-violet-400",
    features: [
      "Unlimited AI chat",
      "Advanced mood analytics",
      "Unlimited journal entries",
      "Weekly AI insights report",
      "Vent mode (unlimited)",
      "All meditation sessions",
      "Peer support groups",
      "Data export",
      "Priority support",
    ],
  },
  {
    id: "care",
    name: "Care",
    monthlyPrice: 999,
    annualPrice: 9590, // 999*12*0.8
    icon: Shield,
    color: "text-sky-600",
    bg: "bg-sky-50",
    border: "border-sky-200",
    ring: "ring-sky-400",
    features: [
      "Everything in Plus",
      "1 therapy session/month included",
      "Session AI summaries",
      "Doctor matching AI",
      "Progress tracking",
      "Crisis support (24/7)",
      "Family account (2 members)",
      "Dedicated care manager",
    ],
  },
];

export default function UpgradePage() {
  const [current, setCurrent] = useState<Sub | null>(null);
  const [billing, setBilling] = useState<"monthly" | "annual">("monthly");
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    finalAmount: number;
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/subscription/my");
        setCurrent(res.data.data.subscription);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const handleUpgrade = async () => {
    if (!selected) return;
    setUpgrading(true);
    try {
      const selectedPlan = PLANS.find(p => p.id === selected);
      const baseAmount = billing === "annual" ? selectedPlan?.annualPrice : selectedPlan?.monthlyPrice;
      const finalAmount = appliedCoupon ? appliedCoupon.finalAmount : baseAmount;
      
      await api.post("/subscription/upgrade", { 
        plan: selected, 
        billingCycle: billing,
        couponCode: appliedCoupon?.code,
        amount: finalAmount
      });
      setSuccess(true);
      const res = await api.get("/subscription/my");
      setCurrent(res.data.data.subscription);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Upgrade failed. Please try again.");
    } finally {
      setUpgrading(false);
    }
  };

  const handleCancel = async () => {
    try {
      await api.post("/subscription/cancel", { reason: "User requested" });
      const res = await api.get("/subscription/my");
      setCurrent(res.data.data.subscription);
      toast.success("Subscription cancelled. Access continues until end of billing period.");
      setShowCancelConfirm(false);
    } catch { toast.error("Failed to cancel. Please try again."); }
  };

  if (success) return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50">
        <Navbar />
        <PageContainer>
          <div className="flex min-h-[70vh] items-center justify-center">
            <div className="card p-10 text-center max-w-sm w-full">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl gradient-brand shadow-brand">
                <Sparkles className="h-7 w-7 text-white" />
              </div>
              <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>You're all set!</h2>
              <p className="text-sm text-slate-500 mb-6">
                Welcome to <span className="text-primary capitalize" style={{ fontWeight: 700 }}>{current?.plan}</span>. Your new features are now active.
              </p>
              <div className="flex flex-col gap-3">
                <Link href="/dashboard">
                  <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    Go to Dashboard
                  </Button>
                </Link>
                <Link href="/profile">
                  <Button variant="outline" className="w-full h-10 rounded-xl text-sm border-slate-200" style={{ fontWeight: 600 }}>
                    Manage Subscription
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-2xl mx-auto">
            <Link href="/profile" className="mb-5 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700 transition-colors">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Settings
            </Link>

            <div className="mb-6 text-center">
              <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>Upgrade your plan</h1>
              <p className="text-sm text-slate-500">Unlock more features for your mental wellness journey</p>
            </div>

            {/* Current plan badge */}
            {!loading && current && (
              <div className="mb-5 flex items-center justify-center gap-2">
                <span className="text-xs text-slate-500">Current plan:</span>
                <span className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs text-violet-700 capitalize" style={{ fontWeight: 700 }}>
                  {current.plan}
                </span>
                {current.status === "cancelled" && (
                  <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] text-red-600" style={{ fontWeight: 600 }}>Cancelled</span>
                )}
              </div>
            )}

            {/* Billing toggle */}
            <div className="mb-6 flex items-center justify-center gap-3">
              <button onClick={() => setBilling("monthly")}
                className={`rounded-full px-4 py-1.5 text-xs transition-all ${billing === "monthly" ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600"}`}
                style={{ fontWeight: billing === "monthly" ? 700 : 500 }}>
                Monthly
              </button>
              <button onClick={() => setBilling("annual")}
                className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs transition-all ${billing === "annual" ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600"}`}
                style={{ fontWeight: billing === "annual" ? 700 : 500 }}>
                Annual
                <span className={`rounded-full px-1.5 py-0.5 text-[9px] ${billing === "annual" ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700"}`} style={{ fontWeight: 700 }}>
                  Save 20%
                </span>
              </button>
            </div>

            {/* Plan cards */}
            <div className="grid gap-4 sm:grid-cols-2 mb-6">
              {PLANS.map(plan => {
                const Icon = plan.icon;
                const price = billing === "annual" ? plan.annualPrice : plan.monthlyPrice;
                const isActive = current?.plan === plan.id && current?.status === "active";
                const isSelected = selected === plan.id;

                return (
                  <button key={plan.id} onClick={() => !isActive && setSelected(plan.id)}
                    disabled={isActive}
                    className={`card p-5 text-left transition-all ${isActive ? "opacity-60 cursor-default" : "cursor-pointer card-hover"} ${isSelected ? `ring-2 ${plan.ring} ring-offset-2` : ""}`}>
                    <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl ${plan.bg}`}>
                      <Icon className={`h-4.5 w-4.5 ${plan.color}`} />
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-base text-slate-900" style={{ fontWeight: 800 }}>{plan.name}</p>
                      {isActive && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 700 }}>Active</span>}
                    </div>
                    <p className="text-2xl text-slate-900 mb-4" style={{ fontWeight: 900 }}>
                      ₹{price.toLocaleString()}
                      <span className="text-xs text-slate-400 ml-1" style={{ fontWeight: 400 }}>/{billing === "annual" ? "year" : "month"}</span>
                    </p>
                    <ul className="space-y-2">
                      {plan.features.map((f, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-600">
                          <Check className="h-3.5 w-3.5 mt-0.5 text-emerald-500 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            {/* Feature comparison */}
            <div className="card p-5 mb-4">
              <p className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>What's included</p>
              <div className="space-y-2">
                {[
                  { feature: "AI Chat", free: "20/day", plus: "Unlimited", care: "Unlimited" },
                  { feature: "Mood Tracking", free: "✓", plus: "✓ Advanced", care: "✓ Advanced" },
                  { feature: "Journal Entries", free: "5", plus: "Unlimited", care: "Unlimited" },
                  { feature: "Assessments", free: "✓", plus: "✓", care: "✓" },
                  { feature: "Therapy Sessions", free: "—", plus: "Book separately", care: "1 included/mo" },
                  { feature: "Session AI Summaries", free: "—", plus: "—", care: "✓" },
                  { feature: "Crisis Support", free: "Resources only", plus: "Resources only", care: "24/7" },
                ].map(row => (
                  <div key={row.feature} className="grid grid-cols-4 gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs">
                    <span className="text-slate-700" style={{ fontWeight: 600 }}>{row.feature}</span>
                    <span className="text-center text-slate-400">{row.free}</span>
                    <span className="text-center text-violet-600" style={{ fontWeight: 600 }}>{row.plus}</span>
                    <span className="text-center text-sky-600" style={{ fontWeight: 600 }}>{row.care}</span>
                  </div>
                ))}
                <div className="grid grid-cols-4 gap-2 px-3 py-1 text-[10px] text-slate-400">
                  <span></span>
                  <span className="text-center">Free</span>
                  <span className="text-center text-violet-500" style={{ fontWeight: 600 }}>Plus</span>
                  <span className="text-center text-sky-500" style={{ fontWeight: 600 }}>Care</span>
                </div>
              </div>
            </div>

            {/* Coupon Input */}
            {selected && (
              <div className="card p-5 mb-4">
                <CouponInput
                  amount={billing === "annual" ? PLANS.find(p => p.id === selected)?.annualPrice || 0 : PLANS.find(p => p.id === selected)?.monthlyPrice || 0}
                  type="subscription"
                  onCouponApplied={(discount, finalAmount, code) => {
                    setAppliedCoupon({ code, discount, finalAmount });
                  }}
                  onCouponRemoved={() => {
                    setAppliedCoupon(null);
                  }}
                  appliedCoupon={appliedCoupon}
                />
              </div>
            )}

            {/* CTA */}
            <Button
              onClick={handleUpgrade}
              disabled={!selected || upgrading}
              className="w-full h-11 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90 disabled:opacity-40"
              style={{ fontWeight: 700 }}>
              {upgrading ? (
                <><RefreshCw className="h-4 w-4 mr-2 animate-spin" /> Processing...</>
              ) : selected ? (
                (() => {
                  const selectedPlan = PLANS.find(p => p.id === selected);
                  const basePrice = billing === "annual" ? selectedPlan?.annualPrice : selectedPlan?.monthlyPrice;
                  const finalPrice = appliedCoupon ? appliedCoupon.finalAmount : basePrice;
                  const period = billing === "annual" ? "yr" : "mo";
                  
                  return appliedCoupon ? (
                    <>
                      Upgrade to {selectedPlan?.name} — 
                      <span className="line-through text-white/70 mx-1">₹{basePrice?.toLocaleString()}</span>
                      ₹{finalPrice?.toLocaleString()}/{period}
                    </>
                  ) : (
                    `Upgrade to ${selectedPlan?.name} — ₹${basePrice?.toLocaleString()}/${period}`
                  );
                })()
              ) : (
                "Select a plan to continue"
              )}
            </Button>

            <p className="text-center text-xs text-slate-400 mt-3">
              Cancel anytime · GST included · Secure payment via Razorpay
            </p>

            {/* Cancel current */}
            {current && current.plan !== "free" && current.status === "active" && (
              <div className="mt-6 text-center">
                <button onClick={() => setShowCancelConfirm(true)} className="text-xs text-slate-400 hover:text-red-500 transition-colors underline underline-offset-2">
                  Cancel current subscription
                </button>
              </div>
            )}

            {/* Inline cancel confirmation */}
            {showCancelConfirm && (
              <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 px-4 pb-4 sm:pb-0">
                <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
                  <div className="mb-4">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                      <span className="text-xl">💳</span>
                    </div>
                    <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 800 }}>Cancel subscription?</p>
                    <p className="text-xs text-slate-500">You'll keep access until the end of your current billing period. No refund for unused time.</p>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={handleCancel} className="flex-1 h-9 rounded-xl text-xs bg-red-500 hover:bg-red-600 text-white border-0" style={{ fontWeight: 700 }}>
                      Yes, Cancel
                    </Button>
                    <Button variant="outline" onClick={() => setShowCancelConfirm(false)} className="flex-1 h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                      Keep Plan
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
