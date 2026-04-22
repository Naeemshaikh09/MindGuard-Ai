"use client";

import { Star } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface RatingStarsProps {
  rating: number;
  maxRating?: number;
  size?: "sm" | "md" | "lg";
  showValue?: boolean;
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function RatingStars({
  rating,
  maxRating = 5,
  size = "md",
  showValue = false,
  interactive = false,
  onRatingChange,
  className = "",
}: RatingStarsProps) {
  const sizeClasses = {
    sm: "w-3 h-3",
    md: "w-4 h-4",
    lg: "w-5 h-5",
  };

  const starSize = sizeClasses[size];

  const handleStarClick = (starRating: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(starRating);
    }
  };

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {/* Stars */}
      <div className="flex items-center">
        {Array.from({ length: maxRating }, (_, index) => {
          const starNumber = index + 1;
          const isFilled = starNumber <= rating;
          const isPartiallyFilled = rating > index && rating < starNumber;

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleStarClick(starNumber)}
              disabled={!interactive}
              className={`${
                interactive 
                  ? "cursor-pointer hover:scale-110 transition-transform" 
                  : "cursor-default"
              }`}
            >
              <div className="relative">
                <Star
                  className={`${starSize} ${
                    isFilled
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-slate-300"
                  }`}
                />
                {/* Partial fill for decimal ratings */}
                {isPartiallyFilled && (
                  <div
                    className="absolute inset-0 overflow-hidden"
                    style={{ width: `${(rating - index) * 100}%` }}
                  >
                    <Star className={`${starSize} fill-yellow-400 text-yellow-400`} />
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Rating Value */}
      {showValue && (
        <span className={`font-medium text-slate-700 ${
          size === "sm" ? "text-xs" : size === "lg" ? "text-base" : "text-sm"
        }`}>
          {rating.toFixed(1)}
        </span>
      )}
    </div>
  );
}

// ─── Rating Display Component ─────────────────────────────────────────────────
interface RatingDisplayProps {
  rating: number;
  reviewCount: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function RatingDisplay({
  rating,
  reviewCount,
  size = "md",
  className = "",
}: RatingDisplayProps) {
  const textSizes = {
    sm: "text-xs",
    md: "text-sm",
    lg: "text-base",
  };

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <RatingStars rating={rating} size={size} />
      <span className={`font-medium text-slate-700 ${textSizes[size]}`}>
        {rating.toFixed(1)}
      </span>
      <span className={`text-slate-500 ${textSizes[size]}`}>
        ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
      </span>
    </div>
  );
}

// ─── Rating Summary Component ─────────────────────────────────────────────────
interface RatingSummaryProps {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: { [key: number]: number };
  className?: string;
}

export function RatingSummary({
  averageRating,
  totalReviews,
  ratingDistribution,
  className = "",
}: RatingSummaryProps) {
  const getPercentage = (count: number) => {
    return totalReviews > 0 ? (count / totalReviews) * 100 : 0;
  };

  return (
    <div className={`bg-white rounded-lg border border-slate-200 p-6 ${className}`}>
      {/* Overall Rating */}
      <div className="text-center mb-6">
        <div className="text-4xl font-bold text-slate-900 mb-2">
          {averageRating.toFixed(1)}
        </div>
        <RatingStars rating={averageRating} size="lg" className="justify-center mb-2" />
        <div className="text-sm text-slate-600">
          Based on {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
        </div>
      </div>

      {/* Rating Distribution */}
      <div className="space-y-2">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = ratingDistribution[stars] || 0;
          const percentage = getPercentage(count);

          return (
            <div key={stars} className="flex items-center gap-3">
              <div className="flex items-center gap-1 w-12">
                <span className="text-sm font-medium text-slate-700">{stars}</span>
                <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
              </div>
              <div className="flex-1 bg-slate-200 rounded-full h-2">
                <div
                  className="bg-yellow-400 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${percentage}%` }}
                />
              </div>
              <div className="text-sm text-slate-600 w-8 text-right">
                {count}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}