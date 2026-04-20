"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { 
  MessageSquare, 
  Crown, 
  AlertTriangle, 
  Zap,
  ArrowRight,
  X
} from "lucide-react";
import api from "@/lib/api";

interface UsageCounterProps {
  className?: string;
}

interface UsageData {
  plan: string;
  dailyMessages: {
    used: number;
    limit: number;
    percentage: number;
  };
}

export default function UsageCounter({ className = "" }: UsageCounterProps) {
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);

  useEffect(() => {
    loadUsage();
  }, []);

  const loadUsage = async () => {
    try {
      const res = await api.get("/analytics/dashboard");
      if (res.data.success && res.data.data.subscription) {
        const sub = res.data.data.subscription;
        setUsage({
          plan: sub.plan,
          dailyMessages: sub.usageLimits.dailyMessages
        });
      }
    } catch (error) {
      console.error("Failed to load usage data:", error);
    } finally {
      setLoading(false);
    }
  };

  // Refresh usage after sending a message
  const refreshUsage = () => {
    loadUsage();
  };

  // Expose refresh function to parent
  useEffect(() => {
    (window as any).refreshChatUsage = refreshUsage;
    return () => {
      delete (window as any).refreshChatUsage;
    };
  }, []);

  if (loading) {
    return (
      <div className={`rounded-2xl border border-slate-200 bg-white p-4 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 bg-slate-200 rounded-xl animate-pulse" />
          <div className="flex-1">
            <div className="h-3 bg-slate-200 rounded animate-pulse mb-2" />
            <div className="h-2 bg-slate-200 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!usage || usage.plan !== 'free') {
    return (
      <div className={`rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 to-green-50/50 p-4 ${className}`}>
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500">
            <Crown className="h-4 w-4 text-white" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-emerald-900 capitalize" style={{ fontWeight: 700 }}>
              {usage?.plan || 'Plus'} Plan
            </p>
            <p className="text-xs text-emerald-700">Unlimited AI conversations</p>
          </div>
        </div>
      </div>
    );
  }

  const { dailyMessages } = usage;
  const isWarning = dailyMessages.percentage >= 80;
  const isLimitReached = dailyMessages.used >= dailyMessages.limit;

  return (
    <>
      <div className={`rounded-2xl border-2 ${
        isLimitReached ? 'border-red-200 bg-red-50' : 
        isWarning ? 'border-amber-200 bg-amber-50' : 
        'border-slate-200 bg-white'
      } p-4 shadow-sm ${className}`}>
        
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`flex h-8 w-8 items-center justify-center rounded-xl ${
              isLimitReached ? 'bg-red-500' : 
              isWarning ? 'bg-amber-500' : 
              'bg-violet-500'
            }`}>
              <MessageSquare className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                Daily Messages
              </p>
              <p className="text-xs text-slate-600">
                {dailyMessages.used}/{dailyMessages.limit} used today
              </p>
            </div>
          </div>
          
          {(isWarning || isLimitReached) && (
            <Button
              onClick={() => setShowUpgradePrompt(true)}
              size="sm"
              className="h-7 rounded-lg px-2 text-xs gradient-brand border-0 shadow-brand hover:opacity-90"
              style={{ fontWeight: 700 }}
            >
              <Crown className="h-3 w-3 mr-1" />
              Upgrade
            </Button>
          )}
        </div>

        {/* Progress Bar */}
        <div className="mb-2">
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div 
              className={`h-full rounded-full transition-all duration-500 ${
                isLimitReached ? 'bg-red-500' : 
                isWarning ? 'bg-amber-500' : 
                'bg-gradient-to-r from-violet-500 to-purple-600'
              }`}
              style={{ width: `${Math.min(dailyMessages.percentage, 100)}%` }}
            />
          </div>
        </div>

        {/* Status Message */}
        <div className="flex items-center gap-2">
          {isLimitReached && (
            <>
              <AlertTriangle className="h-3 w-3 text-red-500" />
              <p className="text-xs text-red-600" style={{ fontWeight: 600 }}>
                Daily limit reached. Resets at midnight IST.
              </p>
            </>
          )}
          {isWarning && !isLimitReached && (
            <>
              <AlertTriangle className="h-3 w-3 text-amber-500" />
              <p className="text-xs text-amber-600" style={{ fontWeight: 600 }}>
                {dailyMessages.limit - dailyMessages.used} messages remaining
              </p>
            </>
          )}
          {!isWarning && !isLimitReached && (
            <p className="text-xs text-slate-500">
              Resets daily at midnight IST
            </p>
          )}
        </div>

        {/* Upgrade CTA for high usage */}
        {isWarning && !showUpgradePrompt && (
          <div className="mt-3 p-3 bg-gradient-to-r from-violet-50 to-purple-50 rounded-xl border border-violet-200">
            <div className="flex items-center gap-2 mb-2">
              <Zap className="h-4 w-4 text-violet-600" />
              <p className="text-xs text-violet-900" style={{ fontWeight: 700 }}>
                Running low on messages?
              </p>
            </div>
            <p className="text-xs text-violet-700 mb-2">
              Upgrade to Plus for unlimited AI conversations
            </p>
            <Button
              onClick={() => setShowUpgradePrompt(true)}
              size="sm"
              className="h-6 rounded-lg px-2 text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-1"
              style={{ fontWeight: 700 }}
            >
              <Crown className="h-3 w-3" />
              Upgrade Now
            </Button>
          </div>
        )}
      </div>

      {/* Upgrade Modal */}
      {showUpgradePrompt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                Upgrade to Plus
              </h3>
              <button 
                onClick={() => setShowUpgradePrompt(false)}
                className="text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="text-center mb-6">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600">
                <Crown className="h-6 w-6 text-white" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Get unlimited AI conversations, priority support, and advanced features
              </p>
            </div>
            
            <div className="space-y-2 mb-6">
              {[
                "Unlimited AI conversations",
                "Priority response (<2 sec)",
                "Advanced analytics",
                "PDF reports & exports"
              ].map((feature, index) => (
                <div key={index} className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-violet-500" />
                  <span className="text-sm text-slate-700">{feature}</span>
                </div>
              ))}
            </div>
            
            <div className="space-y-3">
              <Link href="/upgrade">
                <Button 
                  className="w-full h-10 rounded-xl gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" 
                  style={{ fontWeight: 700 }}
                  onClick={() => setShowUpgradePrompt(false)}
                >
                  <Crown className="h-4 w-4" />
                  Upgrade - ₹299/month
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              
              <Button 
                variant="outline" 
                onClick={() => setShowUpgradePrompt(false)}
                className="w-full h-8 rounded-lg border-slate-200 text-xs"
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