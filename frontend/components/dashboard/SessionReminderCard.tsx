"use client";

/**
 * SessionReminderCard — per design.md §5 User Dashboard
 * Appears at top of dashboard when session is within 24 hours.
 * Shows doctor name, time, "Join Session" CTA.
 */

import { Calendar, Clock, Video } from "lucide-react";
import { Button } from "@/components/ui/button";

interface SessionReminderCardProps {
  session: {
    doctorId?: { name?: string; photo?: string; category?: string };
    date: string;
    time: string;
    sessionLink?: string;
    mode?: string;
  };
}

export default function SessionReminderCard({ session }: SessionReminderCardProps) {
  const doctorName = session.doctorId?.name || "Your Therapist";
  const isWithin1Hour = (() => {
    try {
      const sessionDateTime = new Date(`${session.date} ${session.time}`);
      const diffMs = sessionDateTime.getTime() - Date.now();
      return diffMs > 0 && diffMs <= 60 * 60 * 1000;
    } catch {
      return false;
    }
  })();

  return (
    <div
      data-testid="session-reminder-card"
      className="rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50 p-5"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-100">
          <Video className="h-5 w-5 text-blue-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
              {isWithin1Hour ? "Session starting soon" : "Upcoming Session"}
            </p>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] ${
                isWithin1Hour
                  ? "border-blue-300 bg-blue-100 text-blue-700"
                  : "border-blue-200 bg-blue-50 text-blue-600"
              }`}
              style={{ fontWeight: 600 }}
            >
              {isWithin1Hour ? "Starting soon" : "Confirmed"}
            </span>
          </div>
          <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 600 }}>
            {doctorName}
          </p>
          <div className="flex items-center gap-3 text-xs text-slate-500 mb-3">
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {session.date}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {session.time}
            </span>
          </div>
          {session.sessionLink && (session.sessionLink.startsWith("http://") || session.sessionLink.startsWith("https://")) && (
            <a href={session.sessionLink} target="_blank" rel="noopener noreferrer">
              <Button
                size="sm"
                className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90"
                style={{ fontWeight: 700 }}
              >
                Join Session →
              </Button>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
