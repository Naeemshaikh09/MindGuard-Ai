"use client";

import { Star } from "lucide-react";

type Review = {
  _id: string;
  rating: number;
  comment: string;
  createdAt: string;
  userId: { displayName: string; avatar: string };
};

export default function DoctorReviews({ 
  reviews, 
  rating, 
  reviewCount 
}: { 
  reviews: Review[]; 
  rating: number; 
  reviewCount: number;
}) {
  if (reviews.length === 0) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
          Patient Reviews
        </h3>
        <div className="flex items-center gap-2">
          <Star className="h-5 w-5 text-amber-500 fill-current" />
          <span className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
            {rating}
          </span>
          <span className="text-sm text-slate-500">({reviewCount} reviews)</span>
        </div>
      </div>
      
      <div className="space-y-4">
        {reviews.slice(0, 3).map((review) => (
          <div key={review._id} className="p-4 bg-slate-50 rounded-xl">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-xl overflow-hidden bg-slate-200">
                {review.userId.avatar ? (
                  <img 
                    src={review.userId.avatar} 
                    alt="" 
                    className="h-full w-full object-cover" 
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-slate-400 text-sm" style={{ fontWeight: 700 }}>
                    {review.userId.displayName?.charAt(0) || 'A'}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-sm text-slate-900" style={{ fontWeight: 600 }}>
                    {review.userId.displayName || 'Anonymous'}
                  </span>
                  <div className="flex items-center gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star 
                        key={i} 
                        className={`h-3 w-3 ${
                          i < review.rating 
                            ? 'text-amber-400 fill-current' 
                            : 'text-slate-300'
                        }`} 
                      />
                    ))}
                  </div>
                </div>
                <p className="text-sm text-slate-600" style={{ fontWeight: 500 }}>
                  {review.comment}
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  {new Date(review.createdAt).toLocaleDateString('en-IN', { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric' 
                  })}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
