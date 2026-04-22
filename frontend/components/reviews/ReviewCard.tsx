"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Star, ThumbsUp, Flag, MessageCircle, MoreHorizontal } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ReviewCardProps {
  review: {
    _id: string;
    rating: number;
    comment: string;
    isAnonymous: boolean;
    helpfulCount: number;
    helpfulBy: string[];
    doctorResponse?: string;
    doctorRespondedAt?: string;
    createdAt: string;
    user?: {
      displayName: string;
      photo?: string;
    };
  };
  currentUserId?: string;
  onHelpfulUpdate?: (reviewId: string, newCount: number, isHelpful: boolean) => void;
  onReport?: (reviewId: string) => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ReviewCard({
  review,
  currentUserId,
  onHelpfulUpdate,
  onReport,
}: ReviewCardProps) {
  const [isHelpful, setIsHelpful] = useState(
    currentUserId ? review.helpfulBy.includes(currentUserId) : false
  );
  const [helpfulCount, setHelpfulCount] = useState(review.helpfulCount);
  const [loading, setLoading] = useState(false);
  const [showReportDialog, setShowReportDialog] = useState(false);

  const handleHelpful = async () => {
    if (!currentUserId) return;

    setLoading(true);
    try {
      const response = await api.post(`/reviews/${review._id}/helpful`);
      if (response.data.success) {
        const newIsHelpful = response.data.data.isHelpful;
        const newCount = response.data.data.helpfulCount;
        
        setIsHelpful(newIsHelpful);
        setHelpfulCount(newCount);
        onHelpfulUpdate?.(review._id, newCount, newIsHelpful);
      }
    } catch (err) {
      console.error("Failed to mark helpful:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleReport = async (reason: string) => {
    try {
      await api.post(`/reviews/${review._id}/report`, { reason });
      onReport?.(review._id);
      setShowReportDialog(false);
    } catch (err) {
      console.error("Failed to report review:", err);
    }
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-3">
          {/* Avatar */}
          <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center flex-shrink-0">
            {review.user?.photo ? (
              <img
                src={review.user.photo}
                alt={review.user.displayName}
                className="w-full h-full rounded-full object-cover"
              />
            ) : (
              <span className="text-white font-semibold text-sm">
                {review.isAnonymous 
                  ? "A" 
                  : getInitials(review.user?.displayName || "Anonymous")
                }
              </span>
            )}
          </div>

          {/* User Info */}
          <div>
            <div className="font-medium text-slate-900">
              {review.isAnonymous ? "Anonymous" : review.user?.displayName || "Anonymous"}
            </div>
            <div className="text-sm text-slate-500">
              {formatDate(review.createdAt)}
            </div>
          </div>
        </div>

        {/* Actions Menu */}
        {currentUserId && (
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowReportDialog(true)}
              className="h-8 w-8 p-0"
            >
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Rating */}
      <div className="flex items-center gap-2">
        <div className="flex items-center">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={`w-4 h-4 ${
                star <= review.rating
                  ? "fill-yellow-400 text-yellow-400"
                  : "text-slate-300"
              }`}
            />
          ))}
        </div>
        <span className="text-sm font-medium text-slate-700">
          {review.rating}/5
        </span>
      </div>

      {/* Comment */}
      {review.comment && (
        <div className="text-slate-700 leading-relaxed">
          {review.comment}
        </div>
      )}

      {/* Doctor Response */}
      {review.doctorResponse && (
        <div className="bg-teal-50 border border-teal-100 rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-teal-600" />
            <span className="text-sm font-medium text-teal-900">
              Doctor's Response
            </span>
            <span className="text-xs text-teal-600">
              {formatDate(review.doctorRespondedAt!)}
            </span>
          </div>
          <div className="text-sm text-teal-800">
            {review.doctorResponse}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <div className="flex items-center gap-4">
          {/* Helpful Button */}
          {currentUserId && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleHelpful}
              disabled={loading}
              className={`h-8 ${
                isHelpful 
                  ? "text-purple-600 bg-purple-50 hover:bg-purple-100" 
                  : "text-slate-600 hover:text-purple-600"
              }`}
            >
              <ThumbsUp className={`w-4 h-4 mr-1 ${isHelpful ? "fill-current" : ""}`} />
              Helpful ({helpfulCount})
            </Button>
          )}

          {!currentUserId && helpfulCount > 0 && (
            <div className="flex items-center gap-1 text-sm text-slate-500">
              <ThumbsUp className="w-4 h-4" />
              {helpfulCount} found this helpful
            </div>
          )}
        </div>

        {/* Report Button */}
        {currentUserId && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowReportDialog(true)}
            className="h-8 text-slate-500 hover:text-red-600"
          >
            <Flag className="w-4 h-4 mr-1" />
            Report
          </Button>
        )}
      </div>

      {/* Report Dialog */}
      {showReportDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              Report Review
            </h3>
            <p className="text-sm text-slate-600 mb-4">
              Why are you reporting this review?
            </p>
            <div className="space-y-2">
              {[
                "Inappropriate content",
                "Spam or fake review",
                "Offensive language",
                "Personal information shared",
                "Other"
              ].map((reason) => (
                <Button
                  key={reason}
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => handleReport(reason)}
                >
                  {reason}
                </Button>
              ))}
            </div>
            <div className="flex gap-2 mt-4">
              <Button
                variant="outline"
                onClick={() => setShowReportDialog(false)}
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}