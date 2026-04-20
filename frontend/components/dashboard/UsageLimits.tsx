"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  MessageSquare, 
  BookOpen, 
  Crown, 
  ArrowRight, 
  Zap,
  AlertTriangle,
  CheckCircle2,
  Sparkles
} from "lucide-react";

interface UsageLimitsProps {
  subscription: {
    plan: string;
    status: string;
    usageLimits: {
      dailyMessages: {
        used: number;
        limit: number;
        percentage: number;
      };
      monthlyJournals: {
        used: number;
        limit: number;
        percentage: number;
      };
    };
  };
  className?: string;
}

export default function UsageLimits({ subscription, className = "" }: UsageLimitsProps) {
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  
  const { plan, usageLimits } = subscription;
  const { dailyMessages, monthlyJournals } = usageLimits;

  // Don't show for paid plans
  if (plan !== 'free') {
    return (
      <div className={`rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50/50 p-6 shadow-sm ${className}`}>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500">
            <Crown className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm text-emerald-900 capitalize" style={{ fontWeight: 800 }}>
              {plan} Plan Active
            </p>
            <p className="text-xs text-emerald-700">Unlimited access to all features</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 text-xs text-emerald-600">
          <CheckCircle2 className="h-4 w-4" />
          <span>Unlimited AI chats</span>
          <CheckCircle2 className="h-4 w-4" />
          <span>Unlimited journal entries</span>
        </div>
      </div>
    );
  }

  // Calculate warning states
  const messagesWarning = dailyMessages.percentage >= 80;
  const journalsWarning = monthlyJournals.percentage >= 80;
  const messagesLimitReached = dailyMessages.used >= dailyMessages.limit;
  const journalsLimitReached = monthlyJournals.used >= monthlyJournals.limit;

  return (
    <>
      <div className={`rounded-2xl border-2 border-slate-200/60 bg-white p-6 shadow-lg ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-50 to-purple-50 border border-violet-100">
              <Zap className="h-5 w-5 text-violet-600" />
            </div>
            <div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>Free Plan Usage</p>
              <p className="text-xs text-slate-500">Track your daily and monthly limits</p>
            </div>
          </div>
          
          <Button
            onClick={() => setShowUpgradeModal(true)}
            size="sm"
            className="h-8 rounded-xl px-3 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5"
            style={{ fontWeight: 700 }}
          >
            <Crown className="h-3 w-3" />
            Upgrade
          </Button>
        </div>

        {/* Usage Meters */}
        <div className="space-y-4">
          {/* Daily Messages */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-violet-600" />
                <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>
                  AI Messages Today
                </span>
                {messagesWarning && (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {dailyMessages.used}/{dailyMessages.limit}
              </span>
            </div>
            
            <div className="relative">
              <Progress 
                value={dailyMessages.percentage} 
                className="h-2"
                style={{
                  background: messagesLimitReached ? '#fee2e2' : messagesWarning ? '#fef3c7' : '#f1f5f9'
                }}
              />
              <div 
                className={`absolute top-0 left-0 h-2 rounded-full transition-all duration-500 ${
                  messagesLimitReached ? 'bg-red-500' : 
                  messagesWarning ? 'bg-amber-500' : 
                  'bg-gradient-to-r from-violet-500 to-purple-600'
                }`}
                style={{ width: `${Math.min(dailyMessages.percentage, 100)}%` }}
              />
            </div>
            
            {messagesLimitReached ? (
              <p className="text-xs text-red-600" style={{ fontWeight: 600 }}>
                Daily limit reached. Resets at midnight IST.
              </p>
            ) : messagesWarning ? (
              <p className="text-xs text-amber-600" style={{ fontWeight: 600 }}>
                {dailyMessages.limit - dailyMessages.used} messages remaining today
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Resets daily at midnight IST
              </p>
            )}
          </div>

          {/* Monthly Journals */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-sky-600" />
                <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>
                  Journal Entries This Month
                </span>
                {journalsWarning && (
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                )}
              </div>
              <span className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {monthlyJournals.used}/{monthlyJournals.limit}
              </span>
            </div>
            
            <div className="relative">
              <Progress 
                value={monthlyJournals.percentage} 
                className="h-2"
                style={{
                  background: journalsLimitReached ? '#fee2e2' : journalsWarning ? '#fef3c7' : '#f1f5f9'
                }}
              />
              <div 
                className={`absolute top-0 left-0 h-2 rounded-full transition-all duration-500 ${
                  journalsLimitReached ? 'bg-red-500' : 
                  journalsWarning ? 'bg-amber-500' : 
                  'bg-gradient-to-r from-sky-500 to-cyan-600'
                }`}
                style={{ width: `${Math.min(monthlyJournals.percentage, 100)}%` }}
              />
            </div>
            
            {journalsLimitReached ? (
              <p className="text-xs text-red-600" style={{ fontWeight: 600 }}>
                Monthly limit reached. Resets on 1st of next month.
              </p>
            ) : journalsWarning ? (
              <p className="text-xs text-amber-600" style={{ fontWeight: 600 }}>
                {monthlyJournals.limit - monthlyJournals.used} entries remaining this month
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Resets monthly on the 1st
              </p>
            )}
          </div>
        </div>

        {/* Upgrade CTA */}
        {(messagesWarning || journalsWarning || messagesLimitReached || journalsLimitReached) && (
          <div className="mt-5 p-4 bg-gradient-to-r from-violet-50 to-purple-50 rounded-2xl border border-violet-200">
            <div className="flex items-start gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-500 shrink-0">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm text-violet-900 mb-1" style={{ fontWeight: 700 }}>
                  Upgrade to Plus for unlimited access
                </p>
                <p className="text-xs text-violet-700 mb-3">
                  Unlimited AI chats, journal entries, priority support, and more
                </p>
                <Button
                  onClick={() => setShowUpgradeModal(true)}
                  size="sm"
                  className="h-7 rounded-lg px-3 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1.5"
                  style={{ fontWeight: 700 }}
                >
                  <Crown className="h-3 w-3" />
                  Upgrade Now
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Upgrade Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <div className="text-center mb-6">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600">
                <Crown className="h-8 w-8 text-white" />
              </div>
              <h3 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                Upgrade to Plus
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Get unlimited access to all features and priority support
              </p>
            </div>
            
            <div className="space-y-3 mb-6">
              {[
                "Unlimited AI conversations",
                "Unlimited journal entries", 
                "Priority AI response (<2 sec)",
                "Advanced analytics dashboard",
                "PDF reports & exports",
                "Email support (24h response)"
              ].map((feature, index) => (
                <div key={index} className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                  <span className="text-sm text-slate-700">{feature}</span>
                </div>
              ))}
            </div>
            
            <div className="space-y-3">
              <Link href="/upgrade">
                <Button 
                  className="w-full h-12 rounded-2xl gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2" 
                  style={{ fontWeight: 700 }}
                  onClick={() => setShowUpgradeModal(false)}
                >
                  <Crown className="h-5 w-5" />
                  Upgrade to Plus - ₹299/month
                </Button>
              </Link>
              
              <Button 
                variant="outline" 
                onClick={() => setShowUpgradeModal(false)}
                className="w-full h-10 rounded-xl border-slate-200"
                style={{ fontWeight: 600 }}
              >
                Maybe Later
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}