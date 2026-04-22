"use client";

import { useMemo } from "react";
import { 
  Calendar, Clock, CheckCircle2, XCircle, AlertCircle, 
  Play, Pause, User, Star, TrendingUp, Award, Target,
  Heart, Brain, Zap, Coffee
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
type BookingStatus = "draft" | "upcoming" | "in_progress" | "completed" | "cancelled" | "no_show";

type TimelineBooking = {
  _id: string;
  date: string;
  time: string;
  duration: number;
  status: BookingStatus;
  amount: number;
  sessionSummary?: string;
  doctorNotes?: string;
  createdAt: string;
  doctorId: {
    name: string;
    category: string;
    photo?: string;
    rating?: number;
  };
};

type BookingTimelineProps = {
  bookings: TimelineBooking[];
  showStats?: boolean;
  maxItems?: number;
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function formatDate(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime12Hour(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;
  return `${hour12}:${minutes.toString().padStart(2, "0")} ${period}`;
}

function getMonthYear(dateStr: string): string {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

// ─── Status Config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
  draft: {
    label: "Payment Pending",
    color: "text-amber-600",
    bg: "bg-amber-100",
    icon: AlertCircle,
  },
  upcoming: {
    label: "Upcoming",
    color: "text-blue-600",
    bg: "bg-blue-100",
    icon: Calendar,
  },
  in_progress: {
    label: "In Progress",
    color: "text-green-600",
    bg: "bg-green-100",
    icon: Play,
  },
  completed: {
    label: "Completed",
    color: "text-emerald-600",
    bg: "bg-emerald-100",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    color: "text-red-600",
    bg: "bg-red-100",
    icon: XCircle,
  },
  no_show: {
    label: "No Show",
    color: "text-slate-600",
    bg: "bg-slate-100",
    icon: Pause,
  },
};

// ─── Component ────────────────────────────────────────────────────────────────
export default function BookingTimeline({ 
  bookings, 
  showStats = true, 
  maxItems 
}: BookingTimelineProps) {
  
  // Group bookings by month
  const groupedBookings = useMemo(() => {
    const sorted = [...bookings]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, maxItems);
    
    const grouped: Record<string, TimelineBooking[]> = {};
    
    sorted.forEach(booking => {
      const monthYear = getMonthYear(booking.date);
      if (!grouped[monthYear]) {
        grouped[monthYear] = [];
      }
      grouped[monthYear].push(booking);
    });
    
    return grouped;
  }, [bookings, maxItems]);

  // Calculate statistics
  const stats = useMemo(() => {
    const completed = bookings.filter(b => b.status === 'completed');
    const totalSessions = completed.length;
    const totalSpent = completed.reduce((sum, b) => sum + b.amount, 0);
    const avgRating = completed.reduce((sum, b) => sum + (b.doctorId.rating || 0), 0) / totalSessions || 0;
    const totalHours = completed.reduce((sum, b) => sum + b.duration, 0) / 60;
    
    return {
      totalSessions,
      totalSpent,
      avgRating: Math.round(avgRating * 10) / 10,
      totalHours: Math.round(totalHours * 10) / 10,
    };
  }, [bookings]);

  if (bookings.length === 0) {
    return (
      <div className="text-center py-12">
        <Calendar className="h-12 w-12 text-slate-300 mx-auto mb-3" />
        <p className="text-slate-500 mb-1" style={{ fontWeight: 600 }}>
          No sessions yet
        </p>
        <p className="text-sm text-slate-400">Your session history will appear here</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics */}
      {showStats && stats.totalSessions > 0 && (
        <div className="bg-gradient-to-r from-primary/5 to-purple-500/5 rounded-2xl border border-primary/10 p-6">
          <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>
            Your Journey So Far
          </h3>
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-4 bg-white rounded-xl border border-slate-200">
              <div className="p-3 bg-blue-100 rounded-xl w-fit mx-auto mb-2">
                <Target className="h-6 w-6 text-blue-600" />
              </div>
              <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                {stats.totalSessions}
              </p>
              <p className="text-xs text-slate-600">Sessions Completed</p>
            </div>

            <div className="text-center p-4 bg-white rounded-xl border border-slate-200">
              <div className="p-3 bg-green-100 rounded-xl w-fit mx-auto mb-2">
                <Clock className="h-6 w-6 text-green-600" />
              </div>
              <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                {stats.totalHours}h
              </p>
              <p className="text-xs text-slate-600">Total Time</p>
            </div>

            <div className="text-center p-4 bg-white rounded-xl border border-slate-200">
              <div className="p-3 bg-amber-100 rounded-xl w-fit mx-auto mb-2">
                <Star className="h-6 w-6 text-amber-600" />
              </div>
              <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                {stats.avgRating}
              </p>
              <p className="text-xs text-slate-600">Avg Rating</p>
            </div>

            <div className="text-center p-4 bg-white rounded-xl border border-slate-200">
              <div className="p-3 bg-purple-100 rounded-xl w-fit mx-auto mb-2">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <p className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>
                ₹{stats.totalSpent.toLocaleString()}
              </p>
              <p className="text-xs text-slate-600">Investment</p>
            </div>
          </div>

          {/* Motivational Message */}
          <div className="mt-4 p-4 bg-white rounded-xl border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-100 rounded-lg">
                <Heart className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                  Great progress on your mental health journey! 
                </p>
                <p className="text-xs text-slate-600">
                  You've invested {stats.totalHours} hours in your wellbeing. Keep it up! 🌟
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-8">
        {Object.entries(groupedBookings).map(([monthYear, monthBookings]) => (
          <div key={monthYear}>
            {/* Month Header */}
            <div className="flex items-center gap-3 mb-4">
              <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                {monthYear}
              </h3>
              <div className="flex-1 h-px bg-slate-200" />
              <span className="text-sm text-slate-500 px-3 py-1 bg-slate-100 rounded-full" style={{ fontWeight: 600 }}>
                {monthBookings.length} session{monthBookings.length > 1 ? 's' : ''}
              </span>
            </div>

            {/* Month Bookings */}
            <div className="space-y-4">
              {monthBookings.map((booking, index) => {
                const statusConfig = STATUS_CONFIG[booking.status];
                const StatusIcon = statusConfig.icon;
                const isLast = index === monthBookings.length - 1;

                return (
                  <div key={booking._id} className="relative">
                    {/* Timeline Line */}
                    {!isLast && (
                      <div className="absolute left-6 top-12 w-0.5 h-16 bg-slate-200" />
                    )}

                    {/* Timeline Item */}
                    <div className="flex gap-4">
                      {/* Timeline Dot */}
                      <div className={`flex-shrink-0 w-12 h-12 rounded-xl ${statusConfig.bg} flex items-center justify-center`}>
                        <StatusIcon className={`h-6 w-6 ${statusConfig.color}`} />
                      </div>

                      {/* Content */}
                      <div className="flex-1 bg-white rounded-xl border border-slate-200 p-4 hover:shadow-md transition-all duration-300">
                        <div className="flex items-start justify-between mb-3">
                          {/* Session Info */}
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <h4 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                                Dr. {booking.doctorId.name}
                              </h4>
                              <span className={`px-2 py-0.5 rounded-full text-xs ${statusConfig.bg} ${statusConfig.color}`} style={{ fontWeight: 600 }}>
                                {statusConfig.label}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mb-2">
                              {booking.doctorId.category}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-slate-500">
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {formatDate(booking.date)}
                              </span>
                              <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                {formatTime12Hour(booking.time)}
                              </span>
                              <span>{booking.duration} min</span>
                            </div>
                          </div>

                          {/* Amount */}
                          <div className="text-right">
                            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                              ₹{booking.amount}
                            </p>
                            {booking.doctorId.rating && (
                              <div className="flex items-center gap-1 mt-1">
                                <Star className="h-3 w-3 text-amber-400 fill-current" />
                                <span className="text-xs text-slate-600">
                                  {booking.doctorId.rating}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Session Summary/Notes */}
                        {(booking.sessionSummary || booking.doctorNotes) && (
                          <div className="pt-3 border-t border-slate-100">
                            {booking.sessionSummary && (
                              <div className="mb-2">
                                <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 600 }}>
                                  Session Summary:
                                </p>
                                <p className="text-xs text-slate-600 line-clamp-2">
                                  {booking.sessionSummary}
                                </p>
                              </div>
                            )}
                            
                            {booking.doctorNotes && (
                              <div>
                                <p className="text-xs text-slate-500 mb-1" style={{ fontWeight: 600 }}>
                                  Doctor's Notes:
                                </p>
                                <p className="text-xs text-slate-600 line-clamp-2">
                                  {booking.doctorNotes}
                                </p>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Progress Indicators for Completed Sessions */}
                        {booking.status === 'completed' && (
                          <div className="pt-3 border-t border-slate-100">
                            <div className="flex items-center gap-4">
                              <div className="flex items-center gap-1">
                                <Brain className="h-3 w-3 text-blue-500" />
                                <span className="text-xs text-slate-600">Insights Gained</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Zap className="h-3 w-3 text-amber-500" />
                                <span className="text-xs text-slate-600">Progress Made</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Coffee className="h-3 w-3 text-green-500" />
                                <span className="text-xs text-slate-600">Self-Care</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Achievements Section */}
      {showStats && stats.totalSessions >= 3 && (
        <div className="bg-gradient-to-r from-emerald-50 to-blue-50 rounded-2xl border border-emerald-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-emerald-100 rounded-xl">
              <Award className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                Achievements Unlocked! 🎉
              </h3>
              <p className="text-sm text-slate-600">
                You're making great progress on your mental health journey
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {stats.totalSessions >= 3 && (
              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-emerald-200">
                <div className="p-2 bg-emerald-100 rounded-lg">
                  <Target className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    Consistency Champion
                  </p>
                  <p className="text-xs text-slate-600">
                    Completed {stats.totalSessions} sessions
                  </p>
                </div>
              </div>
            )}

            {stats.totalHours >= 5 && (
              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-blue-200">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <Clock className="h-4 w-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    Time Investor
                  </p>
                  <p className="text-xs text-slate-600">
                    Invested {stats.totalHours}+ hours in yourself
                  </p>
                </div>
              </div>
            )}

            {stats.avgRating >= 4.5 && (
              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-amber-200">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <Star className="h-4 w-4 text-amber-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    Quality Seeker
                  </p>
                  <p className="text-xs text-slate-600">
                    Average rating: {stats.avgRating}/5
                  </p>
                </div>
              </div>
            )}

            {stats.totalSessions >= 10 && (
              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-purple-200">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <TrendingUp className="h-4 w-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    Wellness Warrior
                  </p>
                  <p className="text-xs text-slate-600">
                    10+ sessions completed!
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}