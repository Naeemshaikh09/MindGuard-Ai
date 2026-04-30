"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Star, Brain, Clock, MapPin, Languages, Award, ArrowRight, Loader2, RefreshCw } from "lucide-react";
import Link from "next/link";
import api from "@/lib/api";
import { RatingDisplay } from "@/components/reviews/RatingStars";
import MatchScore from "./MatchScore";

// ─── Types ────────────────────────────────────────────────────────────────────
interface DoctorMatch {
  doctorId: string;
  doctor: {
    _id: string;
    name: string;
    photo?: string;
    specializations: string[];
    languages: string[];
    rating: number;
    reviewCount: number;
    experience: number;
    sessionFees: {
      thirtyMin: number;
      fortyFiveMin: number;
      sixtyMin: number;
    };
    category: string;
  };
  matchScore: number;
  confidence: number;
  reasons: string[];
}

interface RecommendedDoctorsProps {
  maxResults?: number;
  showMatchScore?: boolean;
  onDoctorSelect?: (doctorId: string) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function RecommendedDoctors({
  maxResults = 6,
  showMatchScore = true,
  onDoctorSelect,
}: RecommendedDoctorsProps) {
  const [matches, setMatches] = useState<DoctorMatch[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generatedAt, setGeneratedAt] = useState<Date | null>(null);

  useEffect(() => {
    loadSmartMatches();
  }, []);

  const loadSmartMatches = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/doctors/smart-match');
      if (response.data.success) {
        setMatches(response.data.data.matches.slice(0, maxResults));
        setGeneratedAt(new Date(response.data.data.generatedAt));
      } else {
        setError(response.data.message || 'Failed to load recommendations');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load recommendations');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const formatPrice = (price: number) => {
    return `₹${price.toLocaleString('en-IN')}`;
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8">
        <div className="flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          <span className="ml-3 text-slate-600">Finding your perfect match...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8">
        <div className="text-center">
          <div className="text-red-600 mb-4">
            <Brain className="w-12 h-12 mx-auto mb-2" />
            <p className="font-medium">Unable to load recommendations</p>
            <p className="text-sm text-slate-600 mt-1">{error}</p>
          </div>
          <Button onClick={loadSmartMatches} variant="outline">
            <RefreshCw className="w-4 h-4 mr-2" />
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  if (matches.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-8">
        <div className="text-center">
          <Brain className="w-12 h-12 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-medium text-slate-900 mb-2">
            No recommendations available
          </h3>
          <p className="text-slate-600 mb-4">
            Complete an assessment to get personalized doctor recommendations
          </p>
          <Link href="/assessment">
            <Button>Take Assessment</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Brain className="w-6 h-6 text-purple-600" />
            Recommended for You
          </h2>
          <p className="text-slate-600">
            AI-powered matches based on your mental health profile
          </p>
          {generatedAt && (
            <p className="text-xs text-slate-500 mt-1">
              Updated {generatedAt.toLocaleTimeString()}
            </p>
          )}
        </div>
        <Button
          onClick={loadSmartMatches}
          variant="outline"
          size="sm"
          disabled={loading}
        >
          <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Doctor Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {matches.map((match, index) => (
          <div
            key={match.doctorId}
            className="bg-white rounded-xl border border-slate-200 p-6 hover:shadow-lg transition-shadow relative overflow-hidden"
          >
            {/* Match Rank Badge */}
            {index < 3 && (
              <div className={`absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-bold ${
                index === 0 ? 'bg-yellow-500' : index === 1 ? 'bg-slate-400' : 'bg-amber-600'
              }`}>
                {index + 1}
              </div>
            )}

            {/* Doctor Info */}
            <div className="flex items-start gap-4 mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center flex-shrink-0">
                {match.doctor.photo ? (
                  <img
                    src={match.doctor.photo}
                    alt={match.doctor.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span className="text-white font-semibold text-lg">
                    {getInitials(match.doctor.name)}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-slate-900 truncate">
                  {match.doctor.name}
                </h3>
                <p className="text-sm text-slate-600 mb-1">
                  {match.doctor.category}
                </p>
                <RatingDisplay
                  rating={match.doctor.rating}
                  reviewCount={match.doctor.reviewCount}
                  size="sm"
                />
              </div>
            </div>

            {/* Match Score */}
            {showMatchScore && (
              <div className="mb-4">
                <MatchScore
                  score={match.matchScore}
                  confidence={match.confidence}
                  size="sm"
                />
              </div>
            )}

            {/* Match Reasons */}
            <div className="mb-4">
              <h4 className="text-sm font-medium text-slate-900 mb-2">
                Why this match?
              </h4>
              <ul className="space-y-1">
                {match.reasons.slice(0, 3).map((reason, idx) => (
                  <li key={idx} className="text-xs text-slate-600 flex items-start gap-1">
                    <span className="text-green-600 mt-0.5">•</span>
                    {reason}
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick Info */}
            <div className="space-y-2 mb-4 text-xs text-slate-600">
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{match.doctor.experience}+ years experience</span>
              </div>
              <div className="flex items-center gap-1">
                <Languages className="w-3 h-3" />
                <span>{match.doctor.languages.slice(0, 2).join(', ')}</span>
              </div>
              <div className="flex items-center gap-1">
                <Award className="w-3 h-3" />
                <span>{match.doctor.specializations.slice(0, 2).join(', ')}</span>
              </div>
            </div>

            {/* Pricing */}
            <div className="mb-4 p-3 bg-slate-50 rounded-lg">
              <div className="text-xs text-slate-600 mb-1">Session fees</div>
              <div className="flex justify-between text-sm">
                <span>30 min</span>
                <span className="font-medium">
                  {formatPrice(match.doctor.sessionFees.thirtyMin)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span>60 min</span>
                <span className="font-medium">
                  {formatPrice(match.doctor.sessionFees.sixtyMin)}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Link
                href={`/doctors/${match.doctorId}`}
                className="flex-1"
              >
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                >
                  View Profile
                </Button>
              </Link>
              <Link
                href={`/doctors/${match.doctorId}/book`}
                className="flex-1"
              >
                <Button
                  size="sm"
                  className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                  onClick={() => onDoctorSelect?.(match.doctorId)}
                >
                  Book Now
                  <ArrowRight className="w-3 h-3 ml-1" />
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* View All Link */}
      {matches.length >= maxResults && (
        <div className="text-center">
          <Link href="/doctors?smart_match=true">
            <Button variant="outline">
              View All Recommendations
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      )}

      {/* Algorithm Info */}
      <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 text-sm">
        <h4 className="font-medium text-purple-900 mb-2">How we match you</h4>
        <p className="text-purple-700">
          Our AI analyzes your assessment results, preferences, and needs to recommend 
          the most suitable therapists. Match scores consider specialization, experience, 
          availability, ratings, and budget compatibility.
        </p>
      </div>
    </div>
  );
}