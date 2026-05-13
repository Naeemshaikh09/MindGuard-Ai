"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";

interface Session {
  _id: string;
  userId?: {
    _id: string;
    displayName: string;
    avatar?: string;
    currentRiskLevel?: string;
  };
  date: string;
  time: string;
  duration: number;
  status: string;
  mode: string;
  amount?: number;
  sessionLink?: string;
  notes?: string;
}

interface ScheduleCalendarProps {
  sessions: Session[];
  onDateSelect?: (date: string) => void;
}

const STATUS_COLOR: Record<string, string> = {
  upcoming: "bg-blue-500",
  completed: "bg-emerald-500",
  cancelled: "bg-red-500",
  "no-show": "bg-orange-500",
};

export default function ScheduleCalendar({ sessions, onDateSelect }: ScheduleCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Get first day of month and number of days
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  // Navigate months
  const prevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
  };

  // Get sessions for a specific date
  const getSessionsForDate = (date: Date) => {
    const dateStr = date.toISOString().split("T")[0];
    return sessions.filter((s) => s.date === dateStr);
  };

  // Generate calendar days
  const calendarDays = [];

  // Previous month days
  for (let i = firstDay - 1; i >= 0; i--) {
    const day = daysInPrevMonth - i;
    const date = new Date(year, month - 1, day);
    calendarDays.push({ day, date, isCurrentMonth: false, sessions: [] });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, month, day);
    const daySessions = getSessionsForDate(date);
    calendarDays.push({ day, date, isCurrentMonth: true, sessions: daySessions });
  }

  // Next month days to fill the grid
  const remainingDays = 42 - calendarDays.length; // 6 rows * 7 days
  for (let day = 1; day <= remainingDays; day++) {
    const date = new Date(year, month + 1, day);
    calendarDays.push({ day, date, isCurrentMonth: false, sessions: [] });
  }

  const today = new Date();
  const isToday = (date: Date) => {
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  return (
    <div className="card overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CalendarIcon className="h-5 w-5 text-teal-600" />
            <h3 className="text-lg text-slate-900" style={{ fontWeight: 700 }}>
              {monthNames[month]} {year}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={goToToday}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50 transition-colors"
              style={{ fontWeight: 600 }}
            >
              Today
            </button>
            <button
              onClick={prevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            <button
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              <ChevronRight className="h-4 w-4 text-slate-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="p-4">
        {/* Day headers */}
        <div className="grid grid-cols-7 gap-2 mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
            <div
              key={day}
              className="text-center text-xs text-slate-500"
              style={{ fontWeight: 600 }}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar days */}
        <div className="grid grid-cols-7 gap-2">
          {calendarDays.map((dayData, index) => {
            const isCurrentDay = isToday(dayData.date);
            const hasSession = dayData.sessions.length > 0;

            return (
              <button
                key={index}
                onClick={() => {
                  if (dayData.isCurrentMonth && onDateSelect) {
                    onDateSelect(dayData.date.toISOString().split("T")[0]);
                  }
                }}
                className={`relative aspect-square rounded-lg border p-2 transition-all ${
                  !dayData.isCurrentMonth
                    ? "border-transparent bg-slate-50 text-slate-300"
                    : isCurrentDay
                    ? "border-teal-500 bg-teal-50 text-teal-900"
                    : hasSession
                    ? "border-slate-200 bg-white hover:border-teal-300 hover:bg-teal-50"
                    : "border-slate-100 bg-white hover:border-slate-200"
                }`}
              >
                <div className="flex h-full flex-col">
                  <span
                    className={`text-sm ${
                      isCurrentDay ? "font-bold" : dayData.isCurrentMonth ? "font-medium" : ""
                    }`}
                  >
                    {dayData.day}
                  </span>

                  {/* Session indicators */}
                  {hasSession && dayData.isCurrentMonth && (
                    <div className="mt-auto flex flex-wrap gap-0.5">
                      {dayData.sessions.slice(0, 3).map((session, i) => (
                        <div
                          key={i}
                          className={`h-1 w-1 rounded-full ${
                            STATUS_COLOR[session.status] || "bg-slate-400"
                          }`}
                          title={`${session.time} - ${session.userId?.displayName ?? 'Patient'}`}
                        />
                      ))}
                      {dayData.sessions.length > 3 && (
                        <span className="text-[8px] text-slate-400">
                          +{dayData.sessions.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500" style={{ fontWeight: 600 }}>
            Status:
          </p>
          {Object.entries(STATUS_COLOR).map(([status, color]) => (
            <div key={status} className="flex items-center gap-1.5">
              <div className={`h-2 w-2 rounded-full ${color}`} />
              <span className="text-xs text-slate-600 capitalize">{status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
