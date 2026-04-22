"use client";

import { X, Calendar, Clock, Video, Phone, MessageSquare, User, DollarSign } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

interface Session {
  _id: string;
  userId: {
    _id: string;
    displayName: string;
    avatar?: string;
    currentRiskLevel?: string;
  };
  date: string;
  time: string;
  duration: number;
  mode: string;
  amount: number;
  status: string;
  sessionLink?: string;
  notes?: string;
}

interface SessionDetailsModalProps {
  session: Session | null;
  onClose: () => void;
}

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />,
  audio: <Phone className="h-4 w-4" />,
  chat: <MessageSquare className="h-4 w-4" />,
};

const STATUS_COLOR: Record<string, string> = {
  upcoming: "bg-blue-50 border-blue-200 text-blue-700",
  completed: "bg-emerald-50 border-emerald-200 text-emerald-700",
  cancelled: "bg-red-50 border-red-200 text-red-700",
  "no-show": "bg-orange-50 border-orange-200 text-orange-700",
};

const RISK_COLOR: Record<string, string> = {
  low: "bg-emerald-50 border-emerald-200 text-emerald-700",
  moderate: "bg-amber-50 border-amber-200 text-amber-700",
  high: "bg-orange-50 border-orange-200 text-orange-700",
  critical: "bg-red-50 border-red-200 text-red-700",
};

export default function SessionDetailsModal({ session, onClose }: SessionDetailsModalProps) {
  if (!session) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
            Session Details
          </h3>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="h-5 w-5 text-slate-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Patient Info */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              {session.userId?.avatar ? (
                <span className="text-xl">{session.userId.avatar}</span>
              ) : (
                <User className="h-6 w-6" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>
                {session.userId?.displayName || "Patient"}
              </p>
              {session.userId?.currentRiskLevel && (
                <span
                  className={`inline-block mt-1 rounded-full border px-2 py-0.5 text-[9px] capitalize ${
                    RISK_COLOR[session.userId.currentRiskLevel] || RISK_COLOR.low
                  }`}
                  style={{ fontWeight: 600 }}
                >
                  {session.userId.currentRiskLevel} risk
                </span>
              )}
            </div>
          </div>

          {/* Session Info Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                  Date
                </p>
              </div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {new Date(session.date).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                  Time
                </p>
              </div>
              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                {session.time}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center gap-2 mb-1">
                {MODE_ICON[session.mode]}
                <p className="text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                  Mode
                </p>
              </div>
              <p className="text-sm text-slate-900 capitalize" style={{ fontWeight: 700 }}>
                {session.mode}
              </p>
            </div>

            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="flex items-center gap-2 mb-1">
                <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                <p className="text-[10px] text-slate-500" style={{ fontWeight: 600 }}>
                  Amount
                </p>
              </div>
              <p className="text-sm text-emerald-600" style={{ fontWeight: 700 }}>
                ₹{session.amount}
              </p>
            </div>
          </div>

          {/* Status */}
          <div>
            <p className="text-xs text-slate-500 mb-2" style={{ fontWeight: 600 }}>
              Status
            </p>
            <span
              className={`inline-block rounded-full border px-3 py-1 text-xs capitalize ${
                STATUS_COLOR[session.status] || "bg-slate-50 border-slate-200 text-slate-700"
              }`}
              style={{ fontWeight: 600 }}
            >
              {session.status}
            </span>
          </div>

          {/* Notes */}
          {session.notes && (
            <div>
              <p className="text-xs text-slate-500 mb-2" style={{ fontWeight: 600 }}>
                Notes
              </p>
              <p className="text-sm text-slate-600 leading-relaxed">{session.notes}</p>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="border-t border-slate-100 px-6 py-4">
          <div className="flex gap-3">
            {session.status === "upcoming" && session.sessionLink && (
              <a
                href={session.sessionLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1"
              >
                <Button className="w-full h-10 rounded-xl gradient-brand border-0" style={{ fontWeight: 700 }}>
                  Join Session
                </Button>
              </a>
            )}
            <Link href={`/bookings/${session._id}/intake`} className="flex-1">
              <Button
                variant="outline"
                className="w-full h-10 rounded-xl border-teal-200 text-teal-700 hover:bg-teal-50"
                style={{ fontWeight: 600 }}
              >
                View Intake
              </Button>
            </Link>
            <Link href={`/bookings/${session._id}/messages`}>
              <Button
                variant="outline"
                className="h-10 w-10 rounded-xl border-slate-200"
              >
                <MessageSquare className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
