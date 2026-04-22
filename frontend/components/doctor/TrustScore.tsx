"use client";

import { Shield, CheckCircle2, Star, Award, Clock } from "lucide-react";

type TrustScoreProps = {
  score: number; // 0-100
  isVerified: boolean;
  rating: number;
  reviewCount: number;
  yearsOfExperience: number;
  completedSessions?: number;
};

export default function TrustScore({
  score,
  isVerified,
  rating,
  reviewCount,
  yearsOfExperience,
  completedSessions = 0,
}: TrustScoreProps) {
  // Determine score level and color
  const getScoreLevel = (score: number) => {
    if (score >= 90) return { level: 'Excellent', color: 'emerald', bgColor: 'from-emerald-500 to-green-500' };
    if (score >= 75) return { level: 'Very Good', color: 'blue', bgColor: 'from-blue-500 to-indigo-500' };
    if (score >= 60) return { level: 'Good', color: 'violet', bgColor: 'from-violet-500 to-purple-500' };
    return { level: 'Fair', color: 'slate', bgColor: 'from-slate-500 to-gray-500' };
  };

  const { level, color, bgColor } = getScoreLevel(score);

  const trustFactors = [
    {
      icon: <Shield className="h-4 w-4" />,
      label: 'Identity Verified',
      value: isVerified,
      color: 'emerald',
    },
    {
      icon: <Star className="h-4 w-4" />,
      label: 'High Rating',
      value: rating >= 4.0,
      color: 'amber',
    },
    {
      icon: <Award className="h-4 w-4" />,
      label: 'Experienced',
      value: yearsOfExperience >= 5,
      color: 'blue',
    },
    {
      icon: <CheckCircle2 className="h-4 w-4" />,
      label: 'Active Practice',
      value: completedSessions >= 10,
      color: 'violet',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg text-slate-900 mb-4 flex items-center gap-2" style={{ fontWeight: 800 }}>
        <Shield className="h-5 w-5 text-primary" />
        Trust Score
      </h3>

      {/* Score Display */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-4xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
              {score}
              <span className="text-xl text-slate-400">/100</span>
            </p>
            <p className={`text-sm text-${color}-600`} style={{ fontWeight: 700 }}>
              {level} Trust Level
            </p>
          </div>
          <div className={`flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br ${bgColor} text-white shadow-lg`}>
            <Shield className="h-10 w-10" />
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className={`h-full bg-gradient-to-r ${bgColor} rounded-full transition-all duration-1000`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {/* Trust Factors */}
      <div className="space-y-3">
        <p className="text-xs text-slate-500 mb-3" style={{ fontWeight: 600 }}>
          Trust factors:
        </p>
        {trustFactors.map((factor, index) => (
          <div
            key={index}
            className={`flex items-center justify-between p-3 rounded-xl transition-colors ${
              factor.value
                ? `bg-${factor.color}-50 border border-${factor.color}-200`
                : 'bg-slate-50 border border-slate-200'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  factor.value
                    ? `bg-${factor.color}-100 text-${factor.color}-600`
                    : 'bg-slate-200 text-slate-400'
                }`}
              >
                {factor.icon}
              </div>
              <span
                className={`text-sm ${
                  factor.value ? 'text-slate-900' : 'text-slate-500'
                }`}
                style={{ fontWeight: factor.value ? 600 : 500 }}
              >
                {factor.label}
              </span>
            </div>
            {factor.value && (
              <CheckCircle2 className={`h-5 w-5 text-${factor.color}-600`} />
            )}
          </div>
        ))}
      </div>

      {/* Additional Stats */}
      <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-3 gap-4">
        <div className="text-center">
          <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>
            {rating}
          </p>
          <p className="text-xs text-slate-500">Rating</p>
        </div>
        <div className="text-center">
          <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>
            {reviewCount}
          </p>
          <p className="text-xs text-slate-500">Reviews</p>
        </div>
        <div className="text-center">
          <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 800 }}>
            {yearsOfExperience}+
          </p>
          <p className="text-xs text-slate-500">Years</p>
        </div>
      </div>

      {/* Trust Badge */}
      <div className="mt-4 p-3 bg-gradient-to-r from-primary/10 to-purple-500/10 rounded-xl border border-primary/20">
        <p className="text-xs text-primary text-center" style={{ fontWeight: 600 }}>
          🛡️ Verified by MindGuard Care's 3-Layer Verification System
        </p>
      </div>
    </div>
  );
}
