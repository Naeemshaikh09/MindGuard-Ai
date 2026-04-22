"use client";

import { Star, ThumbsUp, MessageSquare } from "lucide-react";
import { useState, useEffect } from "react";
import api from "@/lib/api";
import toast from "react-hot-toast";

interface Review {
  _id: string;
  userId: {
    displayName: string;
    avatar?: string;
  };
  rating: number;
  comment: string;
  createdAt: string;
  helpful: number;
}

export default function RecentReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      const res = await api.get("/doctor/reviews?limit=5");
      setReviews(res.data.data?.reviews || []);
    } catch (error) {
      console.error("Failed to load reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="card p-5">
        <div className="animate-pulse space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-slate-100 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  if (reviews.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Star className="h-12 w-12 text-slate-200 mx-auto mb-3" />
        <p className="text-sm text-slate-400">No reviews yet</p>
        <p className="text-xs text-slate-300 mt-1">
          Patient reviews will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
        <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
          Recent Reviews
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Latest feedback from patients
        </p>
      </div>

      <div className="divide-y divide-slate-50">
        {reviews.map((review) => (
          <div key={review._id} className="px-5 py-4">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                {review.userId?.avatar ? (
                  <span className="text-base">{review.userId.avatar}</span>
                ) : (
                  <span className="text-sm" style={{ fontWeight: 700 }}>
                    {review.userId?.displayName?.charAt(0) || "P"}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    {review.userId?.displayName || "Patient"}
                  </p>
                  <span className="text-xs text-slate-400">
                    {new Date(review.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>

                {/* Star Rating */}
                <div className="flex items-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3.5 w-3.5 ${
                        star <= review.rating
                          ? "fill-yellow-400 text-yellow-400"
                          : "text-slate-200"
                      }`}
                    />
                  ))}
                  <span className="ml-1 text-xs text-slate-500" style={{ fontWeight: 600 }}>
                    {review.rating.toFixed(1)}
                  </span>
                </div>

                {/* Comment */}
                {review.comment && (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {review.comment}
                  </p>
                )}

                {/* Helpful Count */}
                {review.helpful > 0 && (
                  <div className="flex items-center gap-1 mt-2 text-xs text-slate-400">
                    <ThumbsUp className="h-3 w-3" />
                    <span>{review.helpful} found helpful</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-center">
        <a
          href="/doctor-dashboard?tab=reviews"
          className="text-xs text-teal-600 hover:text-teal-700"
          style={{ fontWeight: 600 }}
        >
          View all reviews →
        </a>
      </div>
    </div>
  );
}
