"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { Star, Sparkles, TrendingUp, CheckCircle2, ArrowRight, Brain } from "lucide-react";

type Doctor = {
  _id: string;
  name: string;
  category: string;
  specializations: string[];
  degree: string;
  yearsOfExperience: number;
  bio: string;
  languages: string[];
  sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  rating: number;
  reviewCount: number;
  photo?: string;
  matchScore?: number;
  matchReasons?: string[];
};

type SmartMatchData = {
  doctors: Doctor[];
  recommendedCategory: string;
  recommendedSpecializations?: string[];
  matchReason: string;
  assessmentSummary?: {
    phq9Score: number;
    gad7Score: number;
    severity: string;
  };
  isGenericMatch?: boolean;
};

export default function SmartMatch() {
  const [matchData, setMatchData] = useState<SmartMatchData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const loadMatches = async () => {
      try {
        // Try to get user's latest assessment scores
        const assessmentRes = await api.get('/assessments/latest').catch(() => null);
        const phq9Score = assessmentRes?.data?.data?.phq9Score || 0;
        const gad7Score = assessmentRes?.data?.data?.gad7Score || 0;

        // Get user's language preference
        const userRes = await api.get('/auth/me').catch(() => null);
        const language = userRes?.data?.data?.language || 'english';

        // Get matched doctors
        const res = await api.get('/doctors/match', {
          params: { phq9Score, gad7Score, language, budget: 1000 },
        });

        setMatchData(res.data.data);
      } catch (err) {
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    loadMatches();
  }, []);

  if (loading) {
    return (
      <div className="mb-8 rounded-3xl border-2 border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50 p-8 animate-pulse">
        <div className="flex items-start gap-6">
          <div className="h-16 w-16 bg-violet-200 rounded-2xl" />
          <div className="flex-1 space-y-3">
            <div className="h-6 bg-violet-200 rounded-xl w-1/3" />
            <div className="h-4 bg-violet-200 rounded-lg w-2/3" />
            <div className="h-4 bg-violet-200 rounded-lg w-1/2" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !matchData) {
    return null; // Silently fail - not critical feature
  }

  const { doctors, matchReason, assessmentSummary, isGenericMatch } = matchData;

  if (doctors.length === 0) {
    return null;
  }

  return (
    <div className="mb-8 rounded-3xl border-2 border-violet-200 bg-gradient-to-r from-violet-50 via-purple-50 to-pink-50 p-8 shadow-lg">
      {/* Header */}
      <div className="flex items-start gap-6 mb-6">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shrink-0 shadow-lg">
          <Brain className="h-8 w-8" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h2 className="text-2xl text-violet-900" style={{ fontWeight: 900 }}>
              AI-Recommended Therapists
            </h2>
            <div className="flex items-center gap-1 bg-violet-100 text-violet-700 px-3 py-1 rounded-full text-xs" style={{ fontWeight: 700 }}>
              <Sparkles className="h-3 w-3" />
              Smart Match
            </div>
          </div>
          <p className="text-sm text-violet-700 mb-3" style={{ fontWeight: 500 }}>
            {matchReason}
          </p>
          
          {/* Assessment Summary */}
          {assessmentSummary && !isGenericMatch && (
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-2 bg-white/60 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-violet-200">
                <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                <span className="text-xs text-violet-900" style={{ fontWeight: 600 }}>
                  PHQ-9: {assessmentSummary.phq9Score}
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white/60 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-violet-200">
                <TrendingUp className="h-3.5 w-3.5 text-violet-600" />
                <span className="text-xs text-violet-900" style={{ fontWeight: 600 }}>
                  GAD-7: {assessmentSummary.gad7Score}
                </span>
              </div>
              <div className="flex items-center gap-2 bg-white/60 backdrop-blur-sm px-3 py-1.5 rounded-xl border border-violet-200 capitalize">
                <span className="text-xs text-violet-900" style={{ fontWeight: 600 }}>
                  Severity: {assessmentSummary.severity.replace('-', ' ')}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Doctor Cards - Horizontal Scroll */}
      <div className="flex gap-4 overflow-x-auto pb-4 -mx-2 px-2 scrollbar-hide">
        {doctors.slice(0, 3).map((doctor) => (
          <div
            key={doctor._id}
            className="flex-shrink-0 w-80 bg-white rounded-2xl border-2 border-violet-200 p-5 hover:border-violet-400 hover:shadow-xl transition-all duration-300"
          >
            {/* Doctor Header */}
            <div className="flex items-start gap-3 mb-4">
              <div className="relative">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
                  {doctor.photo && (doctor.photo.startsWith("http://") || doctor.photo.startsWith("https://")) ? (
                    <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xl text-slate-400" style={{ fontWeight: 800 }}>
                      {doctor.name.charAt(0)}
                    </span>
                  )}
                </div>
                {doctor.matchScore && doctor.matchScore >= 70 && (
                  <div className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
                    <CheckCircle2 className="h-3.5 w-3.5 text-white" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>
                  Dr. {doctor.name}
                </p>
                <p className="text-xs text-slate-500 capitalize truncate">
                  {doctor.category.replace('_', ' ')}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                  <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
                    {doctor.rating}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    ({doctor.reviewCount})
                  </span>
                </div>
              </div>
            </div>

            {/* Match Score */}
            {doctor.matchScore && (
              <div className="mb-3 p-3 bg-gradient-to-r from-emerald-50 to-green-50 rounded-xl border border-emerald-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-emerald-900" style={{ fontWeight: 700 }}>
                    Match Score
                  </span>
                  <span className="text-lg text-emerald-600" style={{ fontWeight: 900 }}>
                    {doctor.matchScore}%
                  </span>
                </div>
                <div className="h-2 bg-emerald-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-green-500 rounded-full transition-all duration-500"
                    style={{ width: `${doctor.matchScore}%` }}
                  />
                </div>
              </div>
            )}

            {/* Match Reasons */}
            {doctor.matchReasons && doctor.matchReasons.length > 0 && (
              <div className="mb-4 space-y-1.5">
                {doctor.matchReasons.slice(0, 3).map((reason, i) => (
                  <div key={i} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span style={{ fontWeight: 500 }}>{reason}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Specializations */}
            <div className="mb-4 flex flex-wrap gap-1">
              {doctor.specializations.slice(0, 2).map((spec, i) => (
                <span
                  key={i}
                  className="text-[10px] bg-violet-50 text-violet-700 px-2 py-1 rounded-full border border-violet-200"
                  style={{ fontWeight: 600 }}
                >
                  {spec}
                </span>
              ))}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <div>
                <p className="text-[10px] text-slate-400">Starting from</p>
                <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>
                  ₹{doctor.sessionFees.thirtyMin}
                  <span className="text-[10px] text-slate-400 font-normal">/30min</span>
                </p>
              </div>
              <Link href={`/doctors/${doctor._id}/book`}>
                <Button
                  size="sm"
                  className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand gap-1.5"
                  style={{ fontWeight: 700 }}
                >
                  Book Now
                  <ArrowRight className="h-3 w-3" />
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* View All Link */}
      {doctors.length > 3 && (
        <div className="mt-4 text-center">
          <Link href="/doctors?sort=relevance">
            <Button
              variant="outline"
              size="sm"
              className="h-9 rounded-xl px-6 text-sm border-violet-300 text-violet-700 hover:bg-violet-50"
              style={{ fontWeight: 600 }}
            >
              View All {doctors.length} Recommended Therapists
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </Link>
        </div>
      )}
    </div>
  );
}
