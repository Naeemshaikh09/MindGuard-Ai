"use client";

import { useState } from "react";
import { 
  Calendar, Clock, Video, Phone, MessageSquare, User, 
  MoreVertical, Edit2, X, Play, Star, MapPin, 
  CheckCircle2, AlertCircle, XCircle, Pause, ArrowRight,
  Download, Share2, Copy, Check, ExternalLink
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────
type BookingStatus = "draft" | "upcoming" | "in_progress" | "completed" | "cancelled" | "no_show";

type Booking = {
  _id: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  status: BookingStatus;
  amount: number;
  sessionLink?: string;
  invoiceId?: string;
  reason?: string;
  sessionSummary?: string;
  doctorNotes?: string;
  createdAt: string;
  doctorId: {
    _id: string;
    name: string;
    category: string;
    photo?: string;
    rating?: number;
    reviewCount?: number;
  };
};

type BookingCardProps = {
  booking: Booking;
  onReschedule?: (bookingId: string) => void;
  onCancel?: (bookingId: string) => void;
  onJoinSession?: (bookingId: string) => void;
  onViewDetails?: (bookingId: string) => void;
  showQuickActions?: boolean;
  variant?: "default" | "compact" | "detailed";
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatTime12Hour(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  
  if (date.toDateString() === today.toDateString()) {
    return "Today";
  } else if (date.toDateString() === tomorrow.toDateString()) {
    return "Tomorrow";
  } else {
    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }
}

function getTimeUntilSession(date: string, time: string): string {
  const sessionDateTime = new Date(`${date}T${time}:00`);
  const now = new Date();
  const diff = sessionDateTime.getTime() - now.getTime();
  
  if (diff <= 0) return "Session time";
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `in ${days} day${days > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    return `in ${hours}h ${minutes}m`;
  } else {
    return `in ${minutes}m`;
  }
}

// ─── Status Config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  draft: {
    label: "Payment Pending",
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-200",
    icon: AlertCircle,
  },
  upcoming: {
    label: "Upcoming",
    color: "text-blue-600",
    bg: "bg-blue-50",
    border: "border-blue-200",
    icon: Calendar,
  },
  in_progress: {
    label: "In Progress",
    color: "text-green-600",
    bg: "bg-green-50",
    border: "border-green-200",
    icon: Play,
  },
  completed: {
    label: "Completed",
    color: "text-emerald-600",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    color: "text-red-600",
    bg: "bg-red-50",
    border: "border-red-200",
    icon: XCircle,
  },
  no_show: {
    label: "No Show",
    color: "text-slate-600",
    bg: "bg-slate-50",
    border: "border-slate-200",
    icon: Pause,
  },
};

const MODE_CONFIG = {
  video: { icon: Video, label: "Video Call", color: "text-blue-600" },
  audio: { icon: Phone, label: "Audio Call", color: "text-green-600" },
  chat: { icon: MessageSquare, label: "Text Chat", color: "text-purple-600" },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function BookingCard({
  booking,
  onReschedule,
  onCancel,
  onJoinSession,
  onViewDetails,
  showQuickActions = true,
  variant = "default",
}: BookingCardProps) {
  const [showActions, setShowActions] = useState(false);
  const [copied, setCopied] = useState<string>("");

  const statusConfig = STATUS_CONFIG[booking.status];
  const modeConfig = MODE_CONFIG[booking.mode as keyof typeof MODE_CONFIG];
  const StatusIcon = statusConfig.icon;
  const ModeIcon = modeConfig?.icon || Video;

  const isUpcoming = booking.status === "upcoming";
  const canJoin = isUpcoming && booking.sessionLink;
  const canReschedule = isUpcoming;
  const canCancel = isUpcoming;

  // Handle copy to clipboard
  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(type);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      setCopied(type);
      setTimeout(() => setCopied(""), 2000);
    }
  };

  // Compact variant for mobile/sidebar
  if (variant === "compact") {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-all duration-300">
        <div className="flex items-center gap-3">
          {/* Doctor Photo */}
          <div className="relative h-12 w-12 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
            {booking.doctorId.photo ? (
              <img 
                src={booking.doctorId.photo} 
                alt={booking.doctorId.name} 
                className="h-full w-full object-cover" 
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-slate-400 text-sm" style={{ fontWeight: 800 }}>
                {booking.doctorId.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h4 className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>
                Dr. {booking.doctorId.name}
              </h4>
              <div className={`px-2 py-0.5 rounded-full text-xs ${statusConfig.bg} ${statusConfig.color}`} style={{ fontWeight: 600 }}>
                {statusConfig.label}
              </div>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>{formatDate(booking.date)}</span>
              <span>{formatTime12Hour(booking.time)}</span>
              <span>{booking.duration}min</span>
            </div>
          </div>

          {/* Quick Action */}
          {canJoin && (
            <Button
              onClick={() => onJoinSession?.(booking._id)}
              size="sm"
              className="h-8 px-3 rounded-lg gradient-brand border-0 text-xs"
              style={{ fontWeight: 600 }}
            >
              Join
            </Button>
          )}
        </div>
      </div>
    );
  }

  // Detailed variant for full view
  if (variant === "detailed") {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm hover:shadow-lg transition-all duration-300">
        {/* Header */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-4">
            {/* Doctor Photo */}
            <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-slate-100">
              {booking.doctorId.photo ? (
                <img 
                  src={booking.doctorId.photo} 
                  alt={booking.doctorId.name} 
                  className="h-full w-full object-cover" 
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-slate-400 text-lg" style={{ fontWeight: 800 }}>
                  {booking.doctorId.name.charAt(0)}
                </div>
              )}
            </div>

            {/* Doctor Info */}
            <div>
              <h3 className="text-lg text-slate-900 mb-1" style={{ fontWeight: 800 }}>
                Dr. {booking.doctorId.name}
              </h3>
              <p className="text-sm text-slate-600 mb-2">{booking.doctorId.category}</p>
              {booking.doctorId.rating && (
                <div className="flex items-center gap-1">
                  <Star className="h-3 w-3 text-amber-400 fill-current" />
                  <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                    {booking.doctorId.rating} ({booking.doctorId.reviewCount} reviews)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Status Badge */}
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl ${statusConfig.bg} ${statusConfig.border} border`}>
            <StatusIcon className={`h-4 w-4 ${statusConfig.color}`} />
            <span className={`text-sm ${statusConfig.color}`} style={{ fontWeight: 600 }}>
              {statusConfig.label}
            </span>
          </div>
        </div>

        {/* Session Details */}
        <div className="grid gap-4 md:grid-cols-3 mb-6">
          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <Calendar className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {formatDate(booking.date)}
              </p>
              <p className="text-xs text-slate-500">
                {isUpcoming ? getTimeUntilSession(booking.date, booking.time) : "Session Date"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <Clock className="h-5 w-5 text-primary" />
            <div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {formatTime12Hour(booking.time)}
              </p>
              <p className="text-xs text-slate-500">{booking.duration} minutes</p>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
            <ModeIcon className={`h-5 w-5 ${modeConfig?.color || "text-primary"}`} />
            <div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {modeConfig?.label || booking.mode}
              </p>
              <p className="text-xs text-slate-500">Session Mode</p>
            </div>
          </div>
        </div>

        {/* Reason/Notes */}
        {(booking.reason || booking.sessionSummary || booking.doctorNotes) && (
          <div className="mb-6 p-4 bg-slate-50 rounded-xl">
            {booking.reason && (
              <div className="mb-3">
                <h4 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                  Discussion Topics
                </h4>
                <p className="text-sm text-slate-600">{booking.reason}</p>
              </div>
            )}
            
            {booking.sessionSummary && (
              <div className="mb-3">
                <h4 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                  Session Summary
                </h4>
                <p className="text-sm text-slate-600">{booking.sessionSummary}</p>
              </div>
            )}
            
            {booking.doctorNotes && (
              <div>
                <h4 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                  Doctor's Notes
                </h4>
                <p className="text-sm text-slate-600">{booking.doctorNotes}</p>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        {showQuickActions && (
          <div className="flex flex-wrap gap-3">
            {canJoin && (
              <Button
                onClick={() => onJoinSession?.(booking._id)}
                className="h-12 px-6 rounded-xl gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2"
                style={{ fontWeight: 700 }}
              >
                <Play className="h-4 w-4" />
                Join Session
              </Button>
            )}

            {canReschedule && (
              <Button
                onClick={() => onReschedule?.(booking._id)}
                variant="outline"
                className="h-12 px-6 rounded-xl border-slate-200 gap-2"
                style={{ fontWeight: 600 }}
              >
                <Edit2 className="h-4 w-4" />
                Reschedule
              </Button>
            )}

            {canCancel && (
              <Button
                onClick={() => onCancel?.(booking._id)}
                variant="outline"
                className="h-12 px-6 rounded-xl border-red-200 text-red-600 hover:bg-red-50 gap-2"
                style={{ fontWeight: 600 }}
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
            )}

            <Button
              onClick={() => onViewDetails?.(booking._id)}
              variant="outline"
              className="h-12 px-6 rounded-xl border-slate-200 gap-2"
              style={{ fontWeight: 600 }}
            >
              View Details
              <ArrowRight className="h-4 w-4" />
            </Button>

            {booking.invoiceId && (
              <Link href={`/bookings/${booking._id}/invoice`}>
                <Button
                  variant="outline"
                  className="h-12 px-6 rounded-xl border-slate-200 gap-2"
                  style={{ fontWeight: 600 }}
                >
                  <Download className="h-4 w-4" />
                  Invoice
                </Button>
              </Link>
            )}
          </div>
        )}
      </div>
    );
  }

  // Default variant
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-lg transition-all duration-300">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {/* Doctor Photo */}
          <div className="relative h-14 w-14 rounded-xl overflow-hidden bg-slate-100">
            {booking.doctorId.photo ? (
              <img 
                src={booking.doctorId.photo} 
                alt={booking.doctorId.name} 
                className="h-full w-full object-cover" 
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center text-slate-400 text-lg" style={{ fontWeight: 800 }}>
                {booking.doctorId.name.charAt(0)}
              </div>
            )}
          </div>

          {/* Doctor Info */}
          <div>
            <h3 className="text-lg text-slate-900 mb-1" style={{ fontWeight: 800 }}>
              Dr. {booking.doctorId.name}
            </h3>
            <p className="text-sm text-slate-600">{booking.doctorId.category}</p>
          </div>
        </div>

        {/* Status & Actions */}
        <div className="flex items-center gap-2">
          <div className={`flex items-center gap-1 px-2 py-1 rounded-lg ${statusConfig.bg} ${statusConfig.color}`}>
            <StatusIcon className="h-3 w-3" />
            <span className="text-xs" style={{ fontWeight: 600 }}>
              {statusConfig.label}
            </span>
          </div>

          {showQuickActions && (
            <div className="relative">
              <button
                onClick={() => setShowActions(!showActions)}
                className="p-2 rounded-lg hover:bg-slate-100 transition-all"
              >
                <MoreVertical className="h-4 w-4 text-slate-400" />
              </button>

              {showActions && (
                <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl border border-slate-200 shadow-lg z-10">
                  <div className="p-2">
                    {canJoin && (
                      <button
                        onClick={() => {
                          onJoinSession?.(booking._id);
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-left text-sm"
                        style={{ fontWeight: 600 }}
                      >
                        <Play className="h-4 w-4 text-green-600" />
                        Join Session
                      </button>
                    )}

                    {canReschedule && (
                      <button
                        onClick={() => {
                          onReschedule?.(booking._id);
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-left text-sm"
                        style={{ fontWeight: 600 }}
                      >
                        <Edit2 className="h-4 w-4 text-blue-600" />
                        Reschedule
                      </button>
                    )}

                    {canCancel && (
                      <button
                        onClick={() => {
                          onCancel?.(booking._id);
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 text-left text-sm text-red-600"
                        style={{ fontWeight: 600 }}
                      >
                        <X className="h-4 w-4" />
                        Cancel
                      </button>
                    )}

                    <button
                      onClick={() => {
                        onViewDetails?.(booking._id);
                        setShowActions(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-left text-sm"
                      style={{ fontWeight: 600 }}
                    >
                      <ExternalLink className="h-4 w-4 text-slate-600" />
                      View Details
                    </button>

                    {booking.sessionLink && (
                      <button
                        onClick={() => {
                          copyToClipboard(booking.sessionLink!, "link");
                          setShowActions(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-50 text-left text-sm"
                        style={{ fontWeight: 600 }}
                      >
                        {copied === "link" ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-slate-600" />
                        )}
                        {copied === "link" ? "Copied!" : "Copy Link"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Session Info */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="text-center p-3 bg-slate-50 rounded-lg">
          <Calendar className="h-4 w-4 text-primary mx-auto mb-1" />
          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
            {formatDate(booking.date)}
          </p>
          <p className="text-xs text-slate-500">
            {isUpcoming ? getTimeUntilSession(booking.date, booking.time) : "Date"}
          </p>
        </div>

        <div className="text-center p-3 bg-slate-50 rounded-lg">
          <Clock className="h-4 w-4 text-primary mx-auto mb-1" />
          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
            {formatTime12Hour(booking.time)}
          </p>
          <p className="text-xs text-slate-500">{booking.duration}min</p>
        </div>

        <div className="text-center p-3 bg-slate-50 rounded-lg">
          <ModeIcon className={`h-4 w-4 mx-auto mb-1 ${modeConfig?.color || "text-primary"}`} />
          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>
            {modeConfig?.label || booking.mode}
          </p>
          <p className="text-xs text-slate-500">Mode</p>
        </div>
      </div>

      {/* Quick Actions */}
      {showQuickActions && (canJoin || canReschedule) && (
        <div className="flex gap-2">
          {canJoin && (
            <Button
              onClick={() => onJoinSession?.(booking._id)}
              className="flex-1 h-10 rounded-lg gradient-brand border-0 text-sm gap-2"
              style={{ fontWeight: 700 }}
            >
              <Play className="h-3 w-3" />
              Join Now
            </Button>
          )}

          {canReschedule && (
            <Button
              onClick={() => onReschedule?.(booking._id)}
              variant="outline"
              className="flex-1 h-10 rounded-lg border-slate-200 text-sm gap-2"
              style={{ fontWeight: 600 }}
            >
              <Edit2 className="h-3 w-3" />
              Reschedule
            </Button>
          )}
        </div>
      )}
    </div>
  );
}