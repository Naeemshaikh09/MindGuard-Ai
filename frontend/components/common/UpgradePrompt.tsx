"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { Zap, Shield, Heart, X, ExternalLink, Sparkles } from "lucide-react";

type UpgradePromptProps = {
  feature: string;
  currentPlan: string;
  requiredPlan: string;
  onClose?: () => void;
  inline?: boolean;
  compact?: boolean;
};

const PLAN_CONFIG: Record<string, { name: string; icon: React.ComponentType<{ className?: string }>; color: string; bg: string; border: string; price?: string }> = {
  free: {
    name: "Free",
    icon: Heart,
    color: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200"
  },
  plus: {
    name: "Plus",
    icon: Zap,
    color: "text-violet-600",
    bg: "bg-violet-50",
    border: "border-violet-200",
    price: "₹299/month"
  },
  care: {
    name: "Care",
    icon: Shield,
    color: "text-sky-600",
    bg: "bg-sky-50",
    border: "border-sky-200",
    price: "₹999/month"
  }
};

const FEATURE_MESSAGES = {
  "AI Chat": {
    title: "Daily message limit reached",
    description: "You've used all 20 free messages today. Upgrade for unlimited AI conversations.",
    benefits: ["Unlimited AI chat messages", "Advanced conversation insights", "Priority response times"]
  },
  "Journal Entry": {
    title: "Monthly journal limit reached",
    description: "You've used all 5 free journal entries this month. Upgrade for unlimited journaling.",
    benefits: ["Unlimited journal entries", "Advanced mood analytics", "Export your journal data"]
  },
  "Assessment": {
    title: "Monthly assessment limit reached",
    description: "You've used all 3 free assessments this month. Upgrade for unlimited assessments.",
    benefits: ["Unlimited mental health assessments", "Progress tracking over time", "Professional PDF reports"]
  },
  "unlimited_chat": {
    title: "Unlimited chat required",
    description: "This feature requires unlimited AI chat access.",
    benefits: ["Unlimited AI conversations", "Advanced analytics", "Priority support"]
  },
  "session_summaries": {
    title: "Session summaries unavailable",
    description: "AI-powered session summaries are available with Care plan.",
    benefits: ["AI session summaries", "Progress tracking", "Share insights with therapists"]
  },
  "advanced_analytics": {
    title: "Advanced analytics required",
    description: "Detailed insights and analytics are available with Plus or Care plans.",
    benefits: ["Advanced mood analytics", "Progress tracking", "Personalized insights"]
  },
  "data_export": {
    title: "Data export unavailable",
    description: "Export your data in JSON or PDF format with Plus or Care plans.",
    benefits: ["Export all your data", "DPDP compliance", "Backup your progress"]
  },
  "crisis_support": {
    title: "24/7 crisis support required",
    description: "Round-the-clock crisis support is available with Care plan.",
    benefits: ["24/7 crisis support", "Emergency contact alerts", "Priority therapist access"]
  }
};

export default function UpgradePrompt({ 
  feature, 
  currentPlan, 
  requiredPlan, 
  onClose, 
  inline = false,
  compact = false 
}: UpgradePromptProps) {
  const featureConfig = FEATURE_MESSAGES[feature as keyof typeof FEATURE_MESSAGES] || {
    title: "Upgrade required",
    description: `${feature} requires ${requiredPlan} plan or higher.`,
    benefits: ["Access to premium features", "Enhanced functionality", "Priority support"]
  };

  const planConfig = PLAN_CONFIG[requiredPlan as keyof typeof PLAN_CONFIG];
  const PlanIcon = planConfig?.icon || Zap;

  if (compact) {
    return (
      <div className="rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-sky-50 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${planConfig?.bg || "bg-violet-50"}`}>
              <PlanIcon className={`h-4 w-4 ${planConfig?.color || "text-violet-600"}`} />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{featureConfig.title}</p>
              <p className="text-xs text-slate-600">Upgrade to {planConfig?.name} for unlimited access</p>
            </div>
          </div>
          <Link href="/upgrade">
            <Button size="sm" className="bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0">
              Upgrade
              <ExternalLink className="h-3 w-3 ml-1" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (inline) {
    return (
      <div className="rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-sky-50 p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-xl ${planConfig?.bg || "bg-violet-50"}`}>
              <PlanIcon className={`h-6 w-6 ${planConfig?.color || "text-violet-600"}`} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">{featureConfig.title}</h3>
              <p className="text-sm text-slate-600">{featureConfig.description}</p>
            </div>
          </div>
          {onClose && (
            <button 
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/50 transition-colors"
            >
              <X className="h-4 w-4 text-slate-400" />
            </button>
          )}
        </div>

        <div className="mb-4">
          <p className="text-sm font-semibold text-slate-700 mb-2">
            What you'll get with {planConfig?.name}:
          </p>
          <ul className="space-y-1">
            {featureConfig.benefits.map((benefit, index) => (
              <li key={index} className="flex items-center gap-2 text-sm text-slate-600">
                <Sparkles className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm text-slate-500">
            Starting at <span className="font-bold text-slate-700">{planConfig?.price || "₹299/month"}</span>
          </div>
          <Link href="/upgrade">
            <Button className="bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0">
              <Zap className="h-4 w-4 mr-2" />
              Upgrade Now
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Modal version
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <div className={`p-3 rounded-xl ${planConfig?.bg || "bg-violet-50"}`}>
              <PlanIcon className={`h-6 w-6 ${planConfig?.color || "text-violet-600"}`} />
            </div>
            {onClose && (
              <button 
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="h-4 w-4 text-slate-400" />
              </button>
            )}
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-2">{featureConfig.title}</h3>
          <p className="text-sm text-slate-600 mb-4">{featureConfig.description}</p>
        </div>

        <div className="mb-6">
          <p className="text-sm font-semibold text-slate-700 mb-3">
            Upgrade to {planConfig?.name} and get:
          </p>
          <ul className="space-y-2">
            {featureConfig.benefits.map((benefit, index) => (
              <li key={index} className="flex items-center gap-2 text-sm text-slate-600">
                <Sparkles className="h-3.5 w-3.5 text-violet-500 shrink-0" />
                {benefit}
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3">
          <Link href="/upgrade">
            <Button className="w-full bg-gradient-to-r from-violet-600 to-sky-600 hover:from-violet-700 hover:to-sky-700 text-white border-0">
              <Zap className="h-4 w-4 mr-2" />
              Upgrade to {planConfig?.name} - {planConfig?.price || "₹299/month"}
            </Button>
          </Link>
          <Link href="/pricing">
            <Button variant="outline" className="w-full">
              View All Plans
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}