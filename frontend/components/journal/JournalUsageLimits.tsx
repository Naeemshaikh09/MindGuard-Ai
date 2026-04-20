"use client";

import { useState, useEffect } from "react";
import { 
  FileText, 
  Zap, 
  Crown,
  Calendar,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Loader2
} from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";

interface UsageStats {
  plan: string;
  monthlyUsed: number;
  monthlyLimit: number;
  totalEntries: number;
  canCreate: boolean;
  upgradeRequired: boolean;
}

interface JournalUsageLimitsProps {
  onUsageUpdate?: (stats: UsageStats) => void;
  className?: string;
}

export default function JournalUsageLimits({ onUsageUpdate, className = "" }: JournalUsageLimitsProps) {
  const [stats, setStats] = useState<UsageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadUsageStats();
  }, []);

  const loadUsageStats = async () => {
    try {
      setLoading(true);
      const res = await api.get('/journal/usage-stats');
      if (res.data.success) {
        const usageStats = res.data.data;
        setStats(usageStats);
        onUsageUpdate?.(usageStats);
      }
    } catch (err: any) {
      setError('Failed to load usage statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="ml-2 text-sm text-slate-600">Loading usage stats...</span>
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className={`rounded-2xl border border-red-200 bg-red-50 p-4 ${className}`}>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-red-500" />
          <p className="text-sm text-red-700">{error || 'Unable to load usage stats'}</p>
        </div>
      </div>
    );
  }

  const isFreePlan = stats.plan === 'free';
  const usagePercentage = isFreePlan ? (stats.monthlyUsed / stats.monthlyLimit) * 100 : 0;
  const isNearLimit = usagePercentage >= 80;
  const isAtLimit = stats.upgradeRequired;

  if (!isFreePlan) {
    // Plus/Care plan - show unlimited status
    return (
      <div className={`rounded-2xl border border-emerald-200 bg-emerald-50 p-4 ${className}`}>
        <div className="flex items-center gap-3">
          <Crown className="h-6 w-6 text-emerald-600" />
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-emerald-900">Unlimited Journaling</h3>
              <span className="rounded-full bg-emerald-200 px-2 py-0.5 text-xs font-semibold text-emerald-800 capitalize">
                {stats.plan} Plan
              </span>
            </div>
            <p className="text-xs text-emerald-700 mt-1">
              You have unlimited journal entries • {stats.totalEntries} entries total
            </p>
          </div>
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        </div>
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}>
      <div className="flex items-start gap-3">
        <FileText className="h-6 w-6 text-primary mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-bold text-slate-900">Journal Usage</h3>
            <span className="text-xs font-semibold text-slate-500">
              {stats.monthlyUsed}/{stats.monthlyLimit} this month
            </span>
          </div>

          {/* Progress Bar */}
          <div className="mb-3">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
              <span>Monthly Limit</span>
              <span>{Math.round(usagePercentage)}%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-300 ${
                  isAtLimit ? 'bg-red-500' : 
                  isNearLimit ? 'bg-amber-500' : 
                  'bg-primary'
                }`}
                style={{ width: `${Math.min(usagePercentage, 100)}%` }}
              />
            </div>
          </div>

          {/* Status Message */}
          {isAtLimit ? (
            <div className="flex items-start gap-2 p-3 bg-red-50 rounded-xl border border-red-200 mb-3">
              <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-red-900">Monthly limit reached</p>
                <p className="text-xs text-red-700 mt-0.5">
                  You've used all 5 journal entries for this month. Upgrade to Plus for unlimited entries.
                </p>
              </div>
            </div>
          ) : isNearLimit ? (
            <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-xl border border-amber-200 mb-3">
              <Zap className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-900">Almost at limit</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  You have {stats.monthlyLimit - stats.monthlyUsed} entries left this month.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-600 mb-3">
              <Calendar className="h-4 w-4" />
              <span>{stats.monthlyLimit - stats.monthlyUsed} entries remaining this month</span>
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
            <div className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3" />
              <span>{stats.totalEntries} total entries</span>
            </div>
            <span className="capitalize">{stats.plan} plan</span>
          </div>

          {/* Upgrade CTA */}
          {(isAtLimit || isNearLimit) && (
            <div className="flex gap-2">
              <Link href="/upgrade" className="flex-1">
                <button className="w-full rounded-xl gradient-brand px-4 py-2 text-xs font-bold text-white hover:opacity-90 transition-opacity">
                  Upgrade to Plus
                </button>
              </Link>
              {!isAtLimit && (
                <button 
                  onClick={loadUsageStats}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Refresh
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}