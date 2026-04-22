"use client";

import { useState, useEffect } from "react";
import { 
  CheckCircle2, Calendar, Clock, Video, Phone, MessageSquare, 
  Download, Share2, ExternalLink, Star, Award, Shield, 
  FileText, User, MapPin, Globe, Copy, Check, ArrowRight,
  Play, BookOpen, Heart, Zap, Target, Coffee
} from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

// ─── Types ────────────────────────────────────────────────────────────────────
type BookingResult = {
  id: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  amount: number;
  sessionLink: string;
  invoiceId: string;
  doctor: {
    name: string;
    category: string;
    photo?: string;
    videoIntroUrl?: string;
    rating?: number;
    reviewCount?: number;
    languages?: string[];
  };
};

type ConfirmationScreenProps = {
  booking: BookingResult;
  paidTotal: number;
  onViewSessions: () => void;
  onGoToDashboard: () => void;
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
  return date.toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function calendarEndTime(date: string, startTime: string, durationMin: number): string {
  const [h, m] = startTime.split(":").map(Number);
  const totalMin = h * 60 + m + durationMin;
  const endH = Math.floor(totalMin / 60) % 24;
  const endM = totalMin % 60;
  return `${date.replace(/-/g, "")}T${String(endH).padStart(2, "0")}${String(endM).padStart(2, "0")}00`;
}

// ─── Mode Config ──────────────────────────────────────────────────────────────
const MODE_CONFIG = {
  video: { icon: Video, label: "Video Call", color: "text-blue-600" },
  audio: { icon: Phone, label: "Audio Call", color: "text-green-600" },
  chat: { icon: MessageSquare, label: "Text Chat", color: "text-purple-600" },
};

// ─── Pre-Session Checklist ───────────────────────────────────────────────────
const PRE_SESSION_CHECKLIST = [
  {
    id: "environment",
    title: "Find a quiet, private space",
    description: "Ensure you won't be interrupted during your session",
    icon: Shield,
    completed: false,
  },
  {
    id: "device",
    title: "Test your camera and microphone",
    description: "Make sure your audio and video are working properly",
    icon: Video,
    completed: false,
  },
  {
    id: "notes",
    title: "Prepare your thoughts",
    description: "Think about what you'd like to discuss today",
    icon: FileText,
    completed: false,
  },
  {
    id: "mindset",
    title: "Set a positive mindset",
    description: "Take a few deep breaths and be open to the process",
    icon: Heart,
    completed: false,
  },
];

// ─── What to Expect ───────────────────────────────────────────────────────────
const WHAT_TO_EXPECT = [
  {
    icon: User,
    title: "Warm Welcome",
    description: "Your therapist will greet you and help you feel comfortable",
  },
  {
    icon: Target,
    title: "Goal Setting",
    description: "Together, you'll identify what you want to achieve in this session",
  },
  {
    icon: Coffee,
    title: "Open Conversation",
    description: "Share your thoughts and feelings in a safe, judgment-free space",
  },
  {
    icon: Zap,
    title: "Actionable Insights",
    description: "Receive personalized strategies and tools to help you move forward",
  },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function ConfirmationScreen({
  booking,
  paidTotal,
  onViewSessions,
  onGoToDashboard,
}: ConfirmationScreenProps) {
  const [checklist, setChecklist] = useState(PRE_SESSION_CHECKLIST);
  const [copied, setCopied] = useState<string>("");
  const [showVideoIntro, setShowVideoIntro] = useState(false);

  const modeConfig = MODE_CONFIG[booking.mode as keyof typeof MODE_CONFIG];
  const ModeIcon = modeConfig?.icon || Video;

  // Handle checklist item toggle
  const toggleChecklistItem = (id: string) => {
    setChecklist(prev => 
      prev.map(item => 
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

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

  // Share booking details
  const shareBooking = async () => {
    const shareText = `I have a therapy session scheduled with Dr. ${booking.doctor.name} on ${formatDate(booking.date)} at ${formatTime12Hour(booking.time)}. 🧠💚`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Therapy Session Booked",
          text: shareText,
        });
      } catch {
        // User cancelled sharing
      }
    } else {
      // Fallback to copying
      copyToClipboard(shareText, "share");
    }
  };

  // Calendar URLs
  const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(`Therapy Session with Dr. ${booking.doctor.name}`)}&dates=${booking.date.replace(/-/g, "")}T${booking.time.replace(":", "")}00/${calendarEndTime(booking.date, booking.time, booking.duration)}&details=${encodeURIComponent(`MindGuard Care Session - ${booking.duration} minutes via ${modeConfig?.label}`)}`;
  
  const outlookCalendarUrl = `https://outlook.live.com/calendar/0/deeplink/compose?subject=${encodeURIComponent(`Therapy Session with Dr. ${booking.doctor.name}`)}&startdt=${booking.date.replace(/-/g, "")}T${booking.time.replace(":", "")}00&enddt=${calendarEndTime(booking.date, booking.time, booking.duration)}&body=${encodeURIComponent(`MindGuard Care Session - ${booking.duration} minutes via ${modeConfig?.label}`)}`;

  return (
    <div className="space-y-8">
      {/* Success Animation */}
      <div className="text-center">
        <div className="relative mx-auto mb-6">
          {/* Animated Success Icon */}
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-gradient-to-r from-emerald-400 to-green-500 shadow-2xl animate-pulse">
            <CheckCircle2 className="h-12 w-12 text-white animate-bounce" />
          </div>
          
          {/* Celebration Emojis */}
          <div className="absolute -top-2 -left-2 text-2xl animate-bounce delay-100">🎉</div>
          <div className="absolute -top-2 -right-2 text-2xl animate-bounce delay-200">✨</div>
          <div className="absolute -bottom-2 -left-2 text-2xl animate-bounce delay-300">💚</div>
          <div className="absolute -bottom-2 -right-2 text-2xl animate-bounce delay-400">🧠</div>
        </div>

        <h2 className="text-4xl text-slate-900 mb-3" style={{ fontWeight: 900 }}>
          Session Booked Successfully! 🎉
        </h2>
        <p className="text-xl text-slate-600 mb-2">
          Your session with Dr. {booking.doctor.name} is confirmed
        </p>
        <p className="text-sm text-slate-500">
          You'll receive confirmation via email and WhatsApp
        </p>
      </div>

      {/* Booking Details Card */}
      <div className="bg-gradient-to-r from-slate-50 to-slate-100/50 rounded-3xl border border-slate-200 p-8 shadow-lg">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>
            Session Details
          </h3>
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-amber-500" />
            <span className="text-sm text-slate-600" style={{ fontWeight: 600 }}>
              Confirmed
            </span>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Left Column */}
          <div className="space-y-4">
            {/* Doctor Info */}
            <div className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-200">
              <div className="relative h-16 w-16 rounded-2xl overflow-hidden bg-slate-100">
                {booking.doctor.photo ? (
                  <img 
                    src={booking.doctor.photo} 
                    alt={booking.doctor.name} 
                    className="h-full w-full object-cover" 
                  />
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-slate-400 text-xl" style={{ fontWeight: 800 }}>
                    {booking.doctor.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="flex-1">
                <h4 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                  Dr. {booking.doctor.name}
                </h4>
                <p className="text-sm text-slate-600">{booking.doctor.category}</p>
                {booking.doctor.rating && (
                  <div className="flex items-center gap-1 mt-1">
                    <Star className="h-3 w-3 text-amber-400 fill-current" />
                    <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                      {booking.doctor.rating} ({booking.doctor.reviewCount} reviews)
                    </span>
                  </div>
                )}
              </div>
              {booking.doctor.videoIntroUrl && (
                <button
                  onClick={() => setShowVideoIntro(true)}
                  className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all"
                  title="Watch introduction video"
                >
                  <Play className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Session Info */}
            <div className="grid gap-3">
              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                <Calendar className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    {formatDate(booking.date)}
                  </p>
                  <p className="text-xs text-slate-500">Session Date</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                <Clock className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    {formatTime12Hour(booking.time)} ({booking.duration} min)
                  </p>
                  <p className="text-xs text-slate-500">Session Time</p>
                </div>
              </div>

              <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-200">
                <ModeIcon className={`h-5 w-5 ${modeConfig?.color || "text-primary"}`} />
                <div>
                  <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    {modeConfig?.label || booking.mode}
                  </p>
                  <p className="text-xs text-slate-500">Session Mode</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="space-y-4">
            {/* Payment Info */}
            <div className="p-4 bg-white rounded-2xl border border-slate-200">
              <h4 className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>
                Payment Summary
              </h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">Session fee</span>
                  <span className="text-slate-900" style={{ fontWeight: 600 }}>₹{booking.amount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Platform fee</span>
                  <span className="text-slate-900" style={{ fontWeight: 600 }}>₹{Math.round(booking.amount * 0.18)}</span>
                </div>
                <div className="flex justify-between pt-2 border-t border-slate-200">
                  <span className="text-slate-900" style={{ fontWeight: 700 }}>Total Paid</span>
                  <span className="text-xl text-emerald-600" style={{ fontWeight: 900 }}>₹{paidTotal}</span>
                </div>
              </div>
            </div>

            {/* Invoice & Session Link */}
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-slate-500" />
                  <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>
                    Invoice: {booking.invoiceId}
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(booking.invoiceId, "invoice")}
                  className="p-1 rounded hover:bg-slate-100 transition-all"
                >
                  {copied === "invoice" ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-slate-400" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200">
                <div className="flex items-center gap-2">
                  <Globe className="h-4 w-4 text-slate-500" />
                  <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>
                    Session Link
                  </span>
                </div>
                <button
                  onClick={() => copyToClipboard(booking.sessionLink, "link")}
                  className="p-1 rounded hover:bg-slate-100 transition-all"
                >
                  {copied === "link" ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pre-Session Checklist */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg">
        <h3 className="text-2xl text-slate-900 mb-6" style={{ fontWeight: 800 }}>
          Pre-Session Checklist
        </h3>
        <div className="grid gap-4 md:grid-cols-2">
          {checklist.map((item) => {
            const IconComponent = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => toggleChecklistItem(item.id)}
                className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                  item.completed
                    ? "border-emerald-200 bg-emerald-50"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`p-2 rounded-lg ${
                    item.completed ? "bg-emerald-100" : "bg-slate-100"
                  }`}>
                    <IconComponent className={`h-5 w-5 ${
                      item.completed ? "text-emerald-600" : "text-slate-500"
                    }`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className={`text-sm ${
                        item.completed ? "text-emerald-900" : "text-slate-900"
                      }`} style={{ fontWeight: 700 }}>
                        {item.title}
                      </h4>
                      {item.completed && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      )}
                    </div>
                    <p className={`text-xs ${
                      item.completed ? "text-emerald-600" : "text-slate-500"
                    }`}>
                      {item.description}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* What to Expect */}
      <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg">
        <h3 className="text-2xl text-slate-900 mb-6" style={{ fontWeight: 800 }}>
          What to Expect in Your Session
        </h3>
        <div className="grid gap-6 md:grid-cols-2">
          {WHAT_TO_EXPECT.map((item, index) => {
            const IconComponent = item.icon;
            return (
              <div key={index} className="flex items-start gap-4">
                <div className="p-3 rounded-2xl bg-primary/10">
                  <IconComponent className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h4 className="text-lg text-slate-900 mb-2" style={{ fontWeight: 700 }}>
                    {item.title}
                  </h4>
                  <p className="text-sm text-slate-600">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-4">
        {/* Add to Calendar */}
        <div className="grid gap-3 md:grid-cols-2">
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button
              variant="outline"
              className="w-full h-14 rounded-2xl text-sm border-slate-200 gap-3 hover:shadow-lg transition-all"
              style={{ fontWeight: 600 }}
            >
              <Calendar className="h-5 w-5" />
              Add to Google Calendar
              <ExternalLink className="h-4 w-4" />
            </Button>
          </a>

          <a
            href={outlookCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block"
          >
            <Button
              variant="outline"
              className="w-full h-14 rounded-2xl text-sm border-slate-200 gap-3 hover:shadow-lg transition-all"
              style={{ fontWeight: 600 }}
            >
              <Calendar className="h-5 w-5" />
              Add to Outlook
              <ExternalLink className="h-4 w-4" />
            </Button>
          </a>
        </div>

        {/* Share & Download */}
        <div className="grid gap-3 md:grid-cols-2">
          <Button
            onClick={shareBooking}
            variant="outline"
            className="h-14 rounded-2xl text-sm border-slate-200 gap-3 hover:shadow-lg transition-all"
            style={{ fontWeight: 600 }}
          >
            <Share2 className="h-5 w-5" />
            {copied === "share" ? "Copied!" : "Share Booking"}
          </Button>

          <Link href={`/bookings/${booking.id}/invoice`} className="block">
            <Button
              variant="outline"
              className="w-full h-14 rounded-2xl text-sm border-slate-200 gap-3 hover:shadow-lg transition-all"
              style={{ fontWeight: 600 }}
            >
              <Download className="h-5 w-5" />
              Download Invoice
            </Button>
          </Link>
        </div>

        {/* Primary Actions */}
        <div className="space-y-3">
          <Button
            onClick={onViewSessions}
            className="w-full h-16 rounded-2xl text-lg gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3"
            style={{ fontWeight: 700 }}
          >
            View My Sessions
            <ArrowRight className="h-5 w-5" />
          </Button>

          <Button
            onClick={onGoToDashboard}
            variant="outline"
            className="w-full h-14 rounded-2xl text-sm border-slate-200"
            style={{ fontWeight: 600 }}
          >
            Go to Dashboard
          </Button>
        </div>
      </div>

      {/* Video Introduction Modal */}
      {showVideoIntro && booking.doctor.videoIntroUrl && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl p-6 max-w-2xl w-full max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl text-slate-900" style={{ fontWeight: 800 }}>
                Meet Dr. {booking.doctor.name}
              </h3>
              <button
                onClick={() => setShowVideoIntro(false)}
                className="p-2 rounded-lg hover:bg-slate-100 transition-all"
              >
                ✕
              </button>
            </div>
            <div className="aspect-video rounded-2xl overflow-hidden bg-slate-100">
              <iframe
                src={booking.doctor.videoIntroUrl}
                className="w-full h-full"
                allowFullScreen
                title={`Dr. ${booking.doctor.name} Introduction`}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}