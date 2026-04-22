"use client";

import { Calendar, Clock, Video, Phone, MessageSquare, User } from "lucide-react";
import Link from "next/link";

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
  mode: string;
  duration: number;
  amount: number;
  status: string;
  sessionLink?: string;
}

interface UpcomingSessionsProps {
  sessions: Session[];
}

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-3.5 w-3.5" />,
  audio: <Phone className="h-3.5 w-3.5" />,
  chat: <MessageSquare className="h-3.5 w-3.5" />,
};

const RISK_COLOR: Record<string, string> = {
  low: "bg-emerald-50 border-emerald-200 text-emerald-700",
  moderate: "bg-amber-50 border-amber-200 text-amber-700",
  high: "bg-orange-50 border-orange-200 text-orange-700",
  critical: "bg-red-50 border-red-200 text-red-700",
};

export default function UpcomingSessions({ sessions }: UpcomingSessionsProps) {
  if (sessions.length === 0) {
    return (
      <div className="card p-8 text-center">
        <Calendar className="h-12 w-12 text-slate-200 mx-auto mb-3" />
        <p className="text-sm text-slate-400">No upcoming sessions</p>
        <p className="text-xs text-slate-300 mt-1">Your next sessions will appear here</p>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
        <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
          Upcoming Sessions
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Next {sessions.length} session{sessions.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="divide-y divide-slate-50">
        {sessions.slice(0, 5).map((session) => (
          <div
            key={session._id}
            className="px-5 py-4 hover:bg-slate-50/50 transition-colors"
          >
            <div className="flex items-start justify-between gap-3">
              {/* Patient Info */}
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  {session.userId?.avatar ? (
                    <span className="text-lg">{session.userId.avatar}</span>
                  ) : (
                    <User className="h-5 w-5" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>
                    {session.userId?.displayName || "Patient"}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Calendar className="h-3 w-3" />
                      {new Date(session.date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}
                    </div>
                    <span className="text-slate-300">•</span>
                    <div className="flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="h-3 w-3" />
                      {session.time}
                    </div>
                    <span className="text-slate-300">•</span>
                    <div className="flex items-center gap-1 text-xs text-slate-500 capitalize">
                      {MODE_ICON[session.mode]}
                      {session.mode}
                    </div>
                  </div>
                  {session.userId?.currentRiskLevel && (
                    <span
                      className={`inline-block mt-1.5 rounded-full border px-2 py-0.5 text-[9px] capitalize ${
                        RISK_COLOR[session.userId.currentRiskLevel] || RISK_COLOR.low
                      }`}
                      style={{ fontWeight: 600 }}
                    >
                      {session.userId.currentRiskLevel} risk
                    </span>
                  )}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col items-end gap-2 shrink-0">
                <p className="text-xs text-emerald-600" style={{ fontWeight: 700 }}>
                  ₹{session.amount}
                </p>
                {session.sessionLink && (
                  <a
                    href={session.sessionLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs text-white hover:bg-teal-700 transition-colors"
                    style={{ fontWeight: 600 }}
                  >
                    Join Session
                  </a>
                )}
                <Link
                  href={`/bookings/${session._id}/intake`}
                  className="text-xs text-teal-600 hover:text-teal-700"
                  style={{ fontWeight: 600 }}
                >
                  View Intake →
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {sessions.length > 5 && (
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-3 text-center">
          <Link
            href="/doctor-dashboard?tab=sessions"
            className="text-xs text-teal-600 hover:text-teal-700"
            style={{ fontWeight: 600 }}
          >
            View all {sessions.length} sessions →
          </Link>
        </div>
      )}
    </div>
  );
}
