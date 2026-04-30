"use client";

import { Brain, TrendingUp, Info } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface MatchScoreProps {
  score: number; // 0-100
  confidence?: number; // 0-100
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  showConfidence?: boolean;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function MatchScore({
  score,
  confidence,
  size = "md",
  showLabel = true,
  showConfidence = true,
  className = "",
}: MatchScoreProps) {
  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-700 bg-green-100 border-green-200";
    if (score >= 80) return "text-emerald-700 bg-emerald-100 border-emerald-200";
    if (score >= 70) return "text-blue-700 bg-blue-100 border-blue-200";
    if (score >= 60) return "text-yellow-700 bg-yellow-100 border-yellow-200";
    return "text-slate-700 bg-slate-100 border-slate-200";
  };

  const getScoreLabel = (score: number) => {
    if (score >= 90) return "Excellent Match";
    if (score >= 80) return "Great Match";
    if (score >= 70) return "Good Match";
    if (score >= 60) return "Fair Match";
    return "Basic Match";
  };

  const getConfidenceLabel = (confidence: number) => {
    if (confidence >= 90) return "Very High";
    if (confidence >= 80) return "High";
    if (confidence >= 70) return "Good";
    if (confidence >= 60) return "Moderate";
    return "Low";
  };

  const sizeClasses = {
    sm: {
      container: "text-xs",
      score: "text-lg font-bold",
      progress: "h-1.5",
      icon: "w-3 h-3",
    },
    md: {
      container: "text-sm",
      score: "text-xl font-bold",
      progress: "h-2",
      icon: "w-4 h-4",
    },
    lg: {
      container: "text-base",
      score: "text-2xl font-bold",
      progress: "h-3",
      icon: "w-5 h-5",
    },
  };

  const classes = sizeClasses[size];
  const scoreColorClass = getScoreColor(score);

  return (
    <div className={`${classes.container} ${className}`}>
      {/* Main Score Display */}
      <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border ${scoreColorClass}`}>
        <Brain className={classes.icon} />
        <div className="flex items-baseline gap-1">
          <span className={classes.score}>{score}%</span>
          {showLabel && (
            <span className="font-medium">Match</span>
          )}
        </div>
      </div>

      {/* Score Progress Bar */}
      <div className="mt-2">
        <div className={`w-full bg-slate-200 rounded-full ${classes.progress}`}>
          <div
            className={`${classes.progress} rounded-full transition-all duration-500 ${
              score >= 90 ? 'bg-green-500' :
              score >= 80 ? 'bg-emerald-500' :
              score >= 70 ? 'bg-blue-500' :
              score >= 60 ? 'bg-yellow-500' :
              'bg-slate-400'
            }`}
            style={{ width: `${Math.min(score, 100)}%` }}
          />
        </div>
      </div>

      {/* Labels */}
      <div className="mt-1 flex items-center justify-between">
        {showLabel && (
          <span className="font-medium text-slate-700">
            {getScoreLabel(score)}
          </span>
        )}
        
        {showConfidence && confidence !== undefined && (
          <div className="flex items-center gap-1 text-slate-600">
            <TrendingUp className="w-3 h-3" />
            <span className="text-xs">
              {getConfidenceLabel(confidence)} confidence
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Detailed Match Score Component ───────────────────────────────────────────
interface DetailedMatchScoreProps {
  score: number;
  confidence: number;
  breakdown?: {
    assessmentMatch: number;
    specializationMatch: number;
    languageMatch: number;
    availabilityScore: number;
    ratingScore: number;
    budgetMatch: number;
    experienceScore: number;
  };
  reasons: string[];
  className?: string;
}

export function DetailedMatchScore({
  score,
  confidence,
  breakdown,
  reasons,
  className = "",
}: DetailedMatchScoreProps) {
  const breakdownItems = breakdown ? [
    { label: "Assessment Match", value: breakdown.assessmentMatch, weight: "30%" },
    { label: "Specialization", value: breakdown.specializationMatch, weight: "25%" },
    { label: "Language", value: breakdown.languageMatch, weight: "15%" },
    { label: "Availability", value: breakdown.availabilityScore, weight: "10%" },
    { label: "Rating", value: breakdown.ratingScore, weight: "10%" },
    { label: "Budget", value: breakdown.budgetMatch, weight: "5%" },
    { label: "Experience", value: breakdown.experienceScore, weight: "5%" },
  ] : [];

  return (
    <div className={`bg-white rounded-lg border border-slate-200 p-6 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-slate-900">Match Analysis</h3>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Info className="w-4 h-4" />
          <span>AI-powered matching</span>
        </div>
      </div>

      {/* Main Score */}
      <div className="text-center mb-6">
        <MatchScore
          score={score}
          confidence={confidence}
          size="lg"
          showLabel={true}
          showConfidence={true}
        />
      </div>

      {/* Match Reasons */}
      {reasons.length > 0 && (
        <div className="mb-6">
          <h4 className="font-medium text-slate-900 mb-3">Why this is a good match:</h4>
          <ul className="space-y-2">
            {reasons.map((reason, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-slate-700">
                <span className="text-green-600 mt-1">✓</span>
                {reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Detailed Breakdown */}
      {breakdown && (
        <div>
          <h4 className="font-medium text-slate-900 mb-3">Score Breakdown:</h4>
          <div className="space-y-3">
            {breakdownItems.map((item, index) => (
              <div key={index} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-slate-700">{item.label}</span>
                  <span className="text-xs text-slate-500">({item.weight})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-20 bg-slate-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
                      style={{ width: `${item.value}%` }}
                    />
                  </div>
                  <span className="text-sm font-medium text-slate-900 w-10 text-right">
                    {item.value}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Algorithm Note */}
      <div className="mt-6 p-3 bg-purple-50 border border-purple-100 rounded-lg text-xs text-purple-700">
        <strong>How it works:</strong> Our AI analyzes your assessment results, preferences, 
        and needs to calculate compatibility with each therapist. Higher scores indicate 
        better alignment with your specific requirements.
      </div>
    </div>
  );
}