"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Send, Eye, EyeOff, Loader2 } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface ReviewFormProps {
  doctorId: string;
  bookingId: string;
  doctorName: string;
  onSuccess?: (review: any) => void;
  onCancel?: () => void;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ReviewForm({
  doctorId,
  bookingId,
  doctorName,
  onSuccess,
  onCancel,
}: ReviewFormProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (rating === 0) {
      setError("Please select a rating");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.post("/reviews", {
        doctorId,
        bookingId,
        rating,
        comment: comment.trim(),
        isAnonymous,
      });

      if (response.data.success) {
        onSuccess?.(response.data.data);
      } else {
        setError(response.data.message || "Failed to submit review");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to submit review");
    } finally {
      setLoading(false);
    }
  };

  const getRatingText = (rating: number) => {
    switch (rating) {
      case 1: return "Poor";
      case 2: return "Fair";
      case 3: return "Good";
      case 4: return "Very Good";
      case 5: return "Excellent";
      default: return "Select Rating";
    }
  };

  const displayRating = hoverRating || rating;

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl border border-slate-200 p-6">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">
          Rate Your Experience
        </h2>
        <p className="text-slate-600">
          How was your session with <span className="font-semibold">{doctorName}</span>?
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Rating Stars */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className="p-1 transition-transform hover:scale-110"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
              >
                <Star
                  className={`w-8 h-8 transition-colors ${
                    star <= displayRating
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-slate-300 hover:text-yellow-300"
                  }`}
                />
              </button>
            ))}
          </div>
          
          <div className="text-lg font-medium text-slate-700">
            {getRatingText(displayRating)}
          </div>
        </div>

        {/* Comment */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">
            Share your experience (optional)
          </label>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell others about your experience with this therapist..."
            className="min-h-[100px] resize-none"
            maxLength={1000}
          />
          <div className="text-xs text-slate-500 text-right">
            {comment.length}/1000 characters
          </div>
        </div>

        {/* Anonymous Toggle */}
        <div className="flex items-center justify-between bg-slate-50 rounded-lg p-4">
          <div className="flex items-center gap-3">
            {isAnonymous ? (
              <EyeOff className="w-5 h-5 text-slate-600" />
            ) : (
              <Eye className="w-5 h-5 text-slate-600" />
            )}
            <div>
              <div className="font-medium text-slate-900">
                {isAnonymous ? "Anonymous Review" : "Public Review"}
              </div>
              <div className="text-sm text-slate-600">
                {isAnonymous 
                  ? "Your name won't be shown with this review"
                  : "Your name will be visible with this review"
                }
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsAnonymous(!isAnonymous)}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              isAnonymous ? "bg-purple-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                isAnonymous ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            disabled={loading || rating === 0}
            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Submit Review
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Privacy Note */}
      <div className="mt-6 text-xs text-slate-500 text-center">
        Reviews help other users find the right therapist. All reviews are moderated.
      </div>
    </div>
  );
}