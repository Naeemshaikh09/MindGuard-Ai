"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { 
  Calendar, Clock, User, CheckCircle2, Circle, 
  Camera, Mic, Wifi, Heart, Brain, Target, 
  ArrowLeft, ArrowRight, Play, AlertCircle,
  Lightbulb, Coffee, Headphones, Smartphone
} from "lucide-react";
import { toast } from "@/lib/toast";

// ─── Types ────────────────────────────────────────────────────────────────────
type Booking = {
  _id: string;
  date: string;
  time: string;
  duration: number;
  mode: string;
  status: string;
  doctorId: {
    _id: string;
    name: string;
    category: string;
    photo?: string;
    rating?: number;
  };
  preSessionData?: {
    mood: number;
    goals: string[];
    topics: string;
    techCheck: {
      camera: boolean;
      microphone: boolean;
      internet: boolean;
    };
    checklist: {
      environment: boolean;
      device: boolean;
      mindset: boolean;
      notes: boolean;
    };
  };
};

type MoodLevel = {
  value: number;
  label: string;
  emoji: string;
  color: string;
};

// ─── Constants ────────────────────────────────────────────────────────────────
const MOOD_LEVELS: MoodLevel[] = [
  { value: 1, label: "Very Low", emoji: "😔", color: "text-red-600" },
  { value: 2, label: "Low", emoji: "😕", color: "text-orange-600" },
  { value: 3, label: "Neutral", emoji: "😐", color: "text-yellow-600" },
  { value: 4, label: "Good", emoji: "🙂", color: "text-green-600" },
  { value: 5, label: "Great", emoji: "😊", color: "text-emerald-600" },
];

const SESSION_GOALS = [
  "Discuss current challenges",
  "Work on coping strategies", 
  "Address anxiety/stress",
  "Improve relationships",
  "Build self-confidence",
  "Process emotions",
  "Set personal goals",
  "Work on sleep issues",
  "Manage work stress",
  "Other specific topic"
];
// ─── Helper Functions ─────────────────────────────────────────────────────────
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
      weekday: "long",
      month: "long", 
      day: "numeric",
    });
  }
}

function getTimeUntilSession(date: string, time: string): string {
  const sessionDateTime = new Date(`${date}T${time}:00`);
  const now = new Date();
  const diff = sessionDateTime.getTime() - now.getTime();
  
  if (diff <= 0) return "Session starting now";
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    return `${days} day${days > 1 ? 's' : ''} away`;
  } else if (hours > 0) {
    return `${hours}h ${minutes}m away`;
  } else {
    return `${minutes}m away`;
  }
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function PreparationPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.id as string;
  
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  
  // Form state
  const [mood, setMood] = useState(3);
  const [selectedGoals, setSelectedGoals] = useState<string[]>([]);
  const [customGoal, setCustomGoal] = useState("");
  const [topics, setTopics] = useState("");
  const [techCheck, setTechCheck] = useState({
    camera: false,
    microphone: false,
    internet: false,
  });
  const [checklist, setChecklist] = useState({
    environment: false,
    device: false,
    mindset: false,
    notes: false,
  });

  // Load booking data
  useEffect(() => {
    const loadBooking = async () => {
      try {
        const response = await api.get(`/bookings/${bookingId}`);
        const bookingData = response.data.data.booking;
        setBooking(bookingData);
        
        // Pre-fill form if data exists
        if (bookingData.preSessionData) {
          const data = bookingData.preSessionData;
          setMood(data.mood || 3);
          setSelectedGoals(data.goals || []);
          setTopics(data.topics || "");
          setTechCheck(data.techCheck || { camera: false, microphone: false, internet: false });
          setChecklist(data.checklist || { environment: false, device: false, mindset: false, notes: false });
        }
      } catch (error) {
        toast.error("Failed to load booking details");
        router.push("/bookings");
      } finally {
        setLoading(false);
      }
    };

    if (bookingId) {
      loadBooking();
    }
  }, [bookingId, router]);

  // Save preparation data
  const savePreparationData = async () => {
    setSaving(true);
    try {
      const goals = [...selectedGoals];
      if (customGoal.trim() && !goals.includes(customGoal.trim())) {
        goals.push(customGoal.trim());
      }

      const preSessionData = {
        mood,
        goals,
        topics,
        techCheck,
        checklist,
        completedAt: new Date().toISOString(),
      };

      await api.post(`/bookings/${bookingId}/pre-session`, { preSessionData });
      toast.success("Preparation saved successfully!");
      
      // Update local state
      if (booking) {
        setBooking({ ...booking, preSessionData });
      }
    } catch (error) {
      toast.error("Failed to save preparation data");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-slate-50/50">
          <Navbar />
          <PageContainer>
            <div className="py-8">
              <div className="max-w-2xl mx-auto">
                <div className="bg-white rounded-2xl border border-slate-200 p-8 animate-pulse">
                  <div className="h-6 bg-slate-200 rounded w-1/3 mb-4" />
                  <div className="h-4 bg-slate-200 rounded w-2/3 mb-8" />
                  <div className="space-y-4">
                    {[1, 2, 3].map(i => (
                      <div key={i} className="h-16 bg-slate-200 rounded-xl" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </PageContainer>
        </main>
      </AuthGuard>
    );
  }

  if (!booking) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-slate-50/50">
          <Navbar />
          <PageContainer>
            <div className="py-8 text-center">
              <div className="max-w-md mx-auto">
                <AlertCircle className="h-16 w-16 text-slate-300 mx-auto mb-4" />
                <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                  Booking Not Found
                </h2>
                <p className="text-slate-600 mb-6">
                  The booking you're looking for doesn't exist or you don't have access to it.
                </p>
                <Button onClick={() => router.push("/bookings")} className="gradient-brand border-0">
                  Back to Bookings
                </Button>
              </div>
            </div>
          </PageContainer>
        </main>
      </AuthGuard>
    );
  }
  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50">
        <Navbar />
        <PageContainer>
          <div className="py-8">
            <div className="max-w-2xl mx-auto">
              {/* Header */}
              <div className="mb-8">
                <button
                  onClick={() => router.push(`/bookings/${bookingId}`)}
                  className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors mb-4"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span className="text-sm" style={{ fontWeight: 600 }}>Back to Booking</span>
                </button>
                
                <h1 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                  Pre-Session Preparation
                </h1>
                <p className="text-slate-600">
                  Take a few minutes to prepare for your upcoming session with Dr. {booking.doctorId.name}
                </p>
              </div>

              {/* Session Info Card */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
                <div className="flex items-center gap-4 mb-4">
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
                  <div>
                    <h3 className="text-lg text-slate-900 mb-1" style={{ fontWeight: 800 }}>
                      Dr. {booking.doctorId.name}
                    </h3>
                    <p className="text-sm text-slate-600 mb-2">{booking.doctorId.category}</p>
                    <div className="flex items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {formatDate(booking.date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatTime12Hour(booking.time)}
                      </span>
                      <span className="text-primary" style={{ fontWeight: 600 }}>
                        {getTimeUntilSession(booking.date, booking.time)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Progress Steps */}
                <div className="flex items-center justify-between mb-6">
                  {[1, 2, 3, 4].map((step) => (
                    <div key={step} className="flex items-center">
                      <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm transition-all ${
                        currentStep >= step 
                          ? "bg-primary text-white" 
                          : "bg-slate-200 text-slate-500"
                      }`} style={{ fontWeight: 700 }}>
                        {step}
                      </div>
                      {step < 4 && (
                        <div className={`w-16 h-0.5 mx-2 transition-all ${
                          currentStep > step ? "bg-primary" : "bg-slate-200"
                        }`} />
                      )}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-4 gap-2 text-xs text-center text-slate-600">
                  <span>Mood Check</span>
                  <span>Goals</span>
                  <span>Tech Check</span>
                  <span>Final Prep</span>
                </div>
              </div>

              {/* Step Content */}
              <div className="bg-white rounded-2xl border border-slate-200 p-8">
                {/* Step 1: Mood Check */}
                {currentStep === 1 && (
                  <div className="space-y-6">
                    <div className="text-center">
                      <Heart className="h-12 w-12 text-primary mx-auto mb-4" />
                      <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        How are you feeling today?
                      </h2>
                      <p className="text-slate-600">
                        Your current mood helps your therapist understand where you're at mentally.
                      </p>
                    </div>

                    <div className="space-y-4">
                      {MOOD_LEVELS.map((level) => (
                        <button
                          key={level.value}
                          onClick={() => setMood(level.value)}
                          className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                            mood === level.value
                              ? "border-primary bg-primary/5 shadow-lg"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <span className="text-2xl">{level.emoji}</span>
                            <div>
                              <p className={`text-lg ${mood === level.value ? "text-primary" : "text-slate-900"}`} style={{ fontWeight: 700 }}>
                                {level.label}
                              </p>
                              <p className="text-sm text-slate-600">
                                {level.value === 1 && "Feeling overwhelmed or very down"}
                                {level.value === 2 && "Having a tough day, feeling low"}
                                {level.value === 3 && "Feeling okay, neither good nor bad"}
                                {level.value === 4 && "Feeling positive and hopeful"}
                                {level.value === 5 && "Feeling excellent and energetic"}
                              </p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {/* Step 2: Session Goals */}
                {currentStep === 2 && (
                  <div className="space-y-6">
                    <div className="text-center">
                      <Target className="h-12 w-12 text-primary mx-auto mb-4" />
                      <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        What would you like to focus on?
                      </h2>
                      <p className="text-slate-600">
                        Select the areas you'd like to work on during this session.
                      </p>
                    </div>

                    <div className="grid gap-3 md:grid-cols-2">
                      {SESSION_GOALS.slice(0, -1).map((goal) => (
                        <button
                          key={goal}
                          onClick={() => {
                            if (selectedGoals.includes(goal)) {
                              setSelectedGoals(selectedGoals.filter(g => g !== goal));
                            } else {
                              setSelectedGoals([...selectedGoals, goal]);
                            }
                          }}
                          className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                            selectedGoals.includes(goal)
                              ? "border-primary bg-primary/5 shadow-lg"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            {selectedGoals.includes(goal) ? (
                              <CheckCircle2 className="h-5 w-5 text-primary" />
                            ) : (
                              <Circle className="h-5 w-5 text-slate-400" />
                            )}
                            <span className={`text-sm ${
                              selectedGoals.includes(goal) ? "text-primary" : "text-slate-900"
                            }`} style={{ fontWeight: 600 }}>
                              {goal}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="space-y-3">
                      <label className="block text-sm text-slate-700" style={{ fontWeight: 600 }}>
                        Other specific topic (optional)
                      </label>
                      <input
                        type="text"
                        value={customGoal}
                        onChange={(e) => setCustomGoal(e.target.value)}
                        placeholder="Describe any specific topic you'd like to discuss..."
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                      />
                    </div>

                    <div className="space-y-3">
                      <label className="block text-sm text-slate-700" style={{ fontWeight: 600 }}>
                        Additional details (optional)
                      </label>
                      <textarea
                        value={topics}
                        onChange={(e) => setTopics(e.target.value)}
                        rows={4}
                        placeholder="Share any additional context, recent events, or specific concerns you'd like your therapist to know about..."
                        className="w-full rounded-xl border-2 border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 resize-none"
                      />
                    </div>
                  </div>
                )}

                {/* Step 3: Technical Check */}
                {currentStep === 3 && (
                  <div className="space-y-6">
                    <div className="text-center">
                      <Smartphone className="h-12 w-12 text-primary mx-auto mb-4" />
                      <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        Technical Setup Check
                      </h2>
                      <p className="text-slate-600">
                        Let's make sure your device is ready for a smooth session.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <div className={`p-4 rounded-2xl border-2 ${
                        techCheck.camera ? "border-green-200 bg-green-50" : "border-slate-200 bg-white"
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Camera className={`h-6 w-6 ${techCheck.camera ? "text-green-600" : "text-slate-400"}`} />
                            <div>
                              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                                Camera Test
                              </p>
                              <p className="text-xs text-slate-600">
                                {booking.mode === "video" ? "Required for video sessions" : "Not needed for this session"}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => setTechCheck({...techCheck, camera: !techCheck.camera})}
                            className={`px-4 py-2 rounded-lg text-sm transition-all ${
                              techCheck.camera 
                                ? "bg-green-600 text-white" 
                                : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                            }`}
                            style={{ fontWeight: 600 }}
                          >
                            {techCheck.camera ? "✓ Working" : "Test"}
                          </button>
                        </div>
                      </div>

                      <div className={`p-4 rounded-2xl border-2 ${
                        techCheck.microphone ? "border-green-200 bg-green-50" : "border-slate-200 bg-white"
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Mic className={`h-6 w-6 ${techCheck.microphone ? "text-green-600" : "text-slate-400"}`} />
                            <div>
                              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                                Microphone Test
                              </p>
                              <p className="text-xs text-slate-600">
                                {booking.mode === "chat" ? "Not needed for text chat" : "Required for audio/video sessions"}
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => setTechCheck({...techCheck, microphone: !techCheck.microphone})}
                            className={`px-4 py-2 rounded-lg text-sm transition-all ${
                              techCheck.microphone 
                                ? "bg-green-600 text-white" 
                                : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                            }`}
                            style={{ fontWeight: 600 }}
                          >
                            {techCheck.microphone ? "✓ Working" : "Test"}
                          </button>
                        </div>
                      </div>

                      <div className={`p-4 rounded-2xl border-2 ${
                        techCheck.internet ? "border-green-200 bg-green-50" : "border-slate-200 bg-white"
                      }`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Wifi className={`h-6 w-6 ${techCheck.internet ? "text-green-600" : "text-slate-400"}`} />
                            <div>
                              <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                                Internet Connection
                              </p>
                              <p className="text-xs text-slate-600">
                                Stable connection required for all session types
                              </p>
                            </div>
                          </div>
                          <button
                            onClick={() => setTechCheck({...techCheck, internet: !techCheck.internet})}
                            className={`px-4 py-2 rounded-lg text-sm transition-all ${
                              techCheck.internet 
                                ? "bg-green-600 text-white" 
                                : "bg-slate-200 text-slate-700 hover:bg-slate-300"
                            }`}
                            style={{ fontWeight: 600 }}
                          >
                            {techCheck.internet ? "✓ Good" : "Test"}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
                      <div className="flex items-start gap-3">
                        <Lightbulb className="h-5 w-5 text-blue-600 mt-0.5" />
                        <div>
                          <p className="text-sm text-blue-900" style={{ fontWeight: 700 }}>
                            Technical Tips
                          </p>
                          <ul className="text-xs text-blue-800 mt-2 space-y-1">
                            <li>• Use headphones for better audio quality</li>
                            <li>• Ensure good lighting if using video</li>
                            <li>• Close other apps to improve performance</li>
                            <li>• Have a backup device ready if needed</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {/* Step 4: Final Preparation Checklist */}
                {currentStep === 4 && (
                  <div className="space-y-6">
                    <div className="text-center">
                      <Brain className="h-12 w-12 text-primary mx-auto mb-4" />
                      <h2 className="text-xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>
                        Final Preparation Checklist
                      </h2>
                      <p className="text-slate-600">
                        Complete these final steps to ensure you're fully prepared for your session.
                      </p>
                    </div>

                    <div className="space-y-4">
                      <button
                        onClick={() => setChecklist({...checklist, environment: !checklist.environment})}
                        className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                          checklist.environment
                            ? "border-green-200 bg-green-50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {checklist.environment ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600 mt-0.5" />
                          ) : (
                            <Circle className="h-6 w-6 text-slate-400 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                              Find a quiet, private space
                            </p>
                            <p className="text-xs text-slate-600">
                              Choose a comfortable location where you won't be interrupted. Let others know you need privacy.
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => setChecklist({...checklist, device: !checklist.device})}
                        className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                          checklist.device
                            ? "border-green-200 bg-green-50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {checklist.device ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600 mt-0.5" />
                          ) : (
                            <Circle className="h-6 w-6 text-slate-400 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                              Charge your device
                            </p>
                            <p className="text-xs text-slate-600">
                              Ensure your device is fully charged or plugged in to avoid interruptions during the session.
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => setChecklist({...checklist, notes: !checklist.notes})}
                        className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                          checklist.notes
                            ? "border-green-200 bg-green-50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {checklist.notes ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600 mt-0.5" />
                          ) : (
                            <Circle className="h-6 w-6 text-slate-400 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                              Have pen and paper ready
                            </p>
                            <p className="text-xs text-slate-600">
                              Keep something to jot down important insights, action items, or questions during the session.
                            </p>
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={() => setChecklist({...checklist, mindset: !checklist.mindset})}
                        className={`w-full p-4 rounded-2xl border-2 text-left transition-all duration-300 hover:shadow-md ${
                          checklist.mindset
                            ? "border-green-200 bg-green-50"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          {checklist.mindset ? (
                            <CheckCircle2 className="h-6 w-6 text-green-600 mt-0.5" />
                          ) : (
                            <Circle className="h-6 w-6 text-slate-400 mt-0.5" />
                          )}
                          <div className="flex-1">
                            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                              Take a moment to center yourself
                            </p>
                            <p className="text-xs text-slate-600">
                              Take a few deep breaths and set an intention for your session. Be open and honest.
                            </p>
                          </div>
                        </div>
                      </button>
                    </div>

                    <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4">
                      <div className="flex items-start gap-3">
                        <Coffee className="h-5 w-5 text-purple-600 mt-0.5" />
                        <div>
                          <p className="text-sm text-purple-900 mb-2" style={{ fontWeight: 700 }}>
                            Self-Care Reminders
                          </p>
                          <ul className="text-xs text-purple-800 space-y-1">
                            <li>• Have water nearby to stay hydrated</li>
                            <li>• Tissues are helpful if emotions come up</li>
                            <li>• It's okay to take breaks if you need them</li>
                            <li>• Be patient and kind with yourself</li>
                          </ul>
                        </div>
                      </div>
                    </div>

                    {/* Summary of Preparation */}
                    <div className="bg-slate-50 rounded-2xl border border-slate-200 p-6">
                      <h3 className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>
                        Your Preparation Summary
                      </h3>
                      
                      <div className="space-y-3 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Current Mood:</span>
                          <span className="text-slate-900" style={{ fontWeight: 600 }}>
                            {MOOD_LEVELS.find(m => m.value === mood)?.emoji} {MOOD_LEVELS.find(m => m.value === mood)?.label}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Focus Areas:</span>
                          <span className="text-slate-900" style={{ fontWeight: 600 }}>
                            {selectedGoals.length + (customGoal.trim() ? 1 : 0)} selected
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Tech Check:</span>
                          <span className="text-slate-900" style={{ fontWeight: 600 }}>
                            {Object.values(techCheck).filter(Boolean).length}/3 completed
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Preparation:</span>
                          <span className="text-slate-900" style={{ fontWeight: 600 }}>
                            {Object.values(checklist).filter(Boolean).length}/4 completed
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Navigation Buttons */}
                <div className="flex gap-3 mt-8">
                  {currentStep > 1 && (
                    <Button
                      onClick={() => setCurrentStep(currentStep - 1)}
                      variant="outline"
                      className="flex-1 h-12 rounded-xl border-slate-200 gap-2"
                      style={{ fontWeight: 600 }}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Previous
                    </Button>
                  )}

                  {currentStep < 4 ? (
                    <Button
                      onClick={() => setCurrentStep(currentStep + 1)}
                      className="flex-1 h-12 rounded-xl gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2"
                      style={{ fontWeight: 700 }}
                    >
                      Next
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      onClick={async () => {
                        await savePreparationData();
                        router.push(`/bookings/${bookingId}`);
                      }}
                      disabled={saving}
                      className="flex-1 h-12 rounded-xl gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-2"
                      style={{ fontWeight: 700 }}
                    >
                      {saving ? "Saving..." : "Complete Preparation"}
                      <CheckCircle2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {/* Skip Option */}
                <div className="text-center mt-4">
                  <button
                    onClick={() => router.push(`/bookings/${bookingId}`)}
                    className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
                    style={{ fontWeight: 500 }}
                  >
                    Skip for now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
