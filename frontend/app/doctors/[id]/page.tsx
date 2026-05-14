"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import dynamic from 'next/dynamic';
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { 
  Star, Clock, CheckCircle2, Video, MessageSquare, Phone, ArrowLeft, ArrowRight,
  Calendar, Shield, Award, Users, Timer, Languages, Heart, Lock
} from "lucide-react";
import CrisisBanner from "@/components/shared/CrisisBanner";

// Dynamic imports for heavy components - load only when needed
const DoctorReviews = dynamic(() => import('@/components/doctor/DoctorReviews'), {
  loading: () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse">
      <div className="h-6 bg-slate-200 rounded-xl w-1/3 mb-4" />
      <div className="space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-24 bg-slate-200 rounded-xl" />
        ))}
      </div>
    </div>
  ),
  ssr: false
});

const BookingPanel = dynamic(() => import('@/components/doctor/BookingPanel'), {
  loading: () => (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-lg animate-pulse">
      <div className="space-y-6">
        <div className="h-8 bg-slate-200 rounded-xl w-1/2" />
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-slate-200 rounded-xl" />
          ))}
        </div>
        <div className="h-14 bg-slate-200 rounded-2xl" />
      </div>
    </div>
  ),
  ssr: false
});

const VideoIntroduction = dynamic(() => import('@/components/doctor/VideoIntroduction'), {
  loading: () => <div className="h-64 bg-slate-200 rounded-2xl animate-pulse" />,
  ssr: false
});

const Certifications = dynamic(() => import('@/components/doctor/Certifications'), {
  loading: () => <div className="h-48 bg-slate-200 rounded-2xl animate-pulse" />,
  ssr: false
});

const TrustScore = dynamic(() => import('@/components/doctor/TrustScore'), {
  loading: () => <div className="h-96 bg-slate-200 rounded-2xl animate-pulse" />,
  ssr: false
});

const DoctorStatistics = dynamic(() => import('@/components/doctor/DoctorStatistics'), {
  loading: () => <div className="h-64 bg-slate-200 rounded-2xl animate-pulse" />,
  ssr: false
});

type Doctor = {
  _id: string; name: string; category: string; specializations: string[];
  degree: string; university: string; yearsOfExperience: number; bio: string;
  languages: string[]; sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  sessionModes: string[]; rating: number; reviewCount: number; isVerified: boolean;
  approachStyle: string; sessionExpectations: string; photo?: string;
  registrationNumber?: string;
  credentialVerification?: { degreeVerified?: boolean; registrationVerified?: boolean; institutionVerified?: boolean };
  identityVerification?: { identityStatus?: string; aadhaarSubmitted?: boolean; panSubmitted?: boolean };
  availability: { day: string; slots: string[] }[];
  videoIntroUrl?: string;
  certifications?: Array<{
    name: string;
    issuingOrganization: string;
    issueDate?: string;
    expiryDate?: string;
    credentialId?: string;
    credentialUrl?: string;
  }>;
  awards?: Array<{
    title: string;
    issuingOrganization: string;
    date?: string;
    description?: string;
  }>;
  successStories?: string;
  approachMethodology?: string;
};

type Review = { _id: string; rating: number; comment: string; createdAt: string; userId: { displayName: string; avatar: string } };

type Statistics = {
  completedSessions: number;
  totalBookings: number;
  responseTime: string;
  yearsActive: number;
  patientsHelped: number;
};

const CATEGORY_LABEL: Record<string, string> = {
  counselor: "Counselor", psychologist: "Psychologist",
  clinical_psychologist: "Clinical Psychologist", psychiatrist: "Psychiatrist",
};

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-4 w-4" />, audio: <Phone className="h-4 w-4" />, chat: <MessageSquare className="h-4 w-4" />,
};

type NextSlot = { date: string; time: string; day: string };

export default function DoctorProfilePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [nextSlots, setNextSlots] = useState<NextSlot[]>([]);
  const [slotsLoading, setSlotsLoading] = useState(true);
  const [trustScore, setTrustScore] = useState<number>(0);
  const [statistics, setStatistics] = useState<Statistics | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/doctors/${id}`);
        setDoctor(res.data.data.doctor);
        setReviews(res.data.data.reviews || []);
        setTrustScore(res.data.data.trustScore || 0);
        setStatistics(res.data.data.statistics || null);
        // Load next 3 available slots for preview
        api.get(`/doctors/${id}/next-slots`)
          .then(r => setNextSlots(r.data.data.slots || []))
          .catch(() => {})
          .finally(() => setSlotsLoading(false));
      } catch { router.push("/doctors"); }
      finally { setLoading(false); }
    };
    if (id) load();
  }, [id, router]);

  if (loading) return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20">
      <Navbar />
      <PageContainer>
        <div className="py-8 space-y-6">
          {[1,2,3].map(i => (
            <div key={i} className="bg-white rounded-2xl border border-slate-200 p-6 animate-pulse">
              <div className="flex items-start gap-6">
                <div className="h-24 w-24 bg-slate-200 rounded-2xl" />
                <div className="flex-1 space-y-3">
                  <div className="h-6 bg-slate-200 rounded-xl w-1/3" />
                  <div className="h-4 bg-slate-200 rounded-lg w-1/2" />
                  <div className="h-4 bg-slate-200 rounded-lg w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </PageContainer>
    </main>
  );

  if (!doctor) return null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-purple-50/20 pb-24 lg:pb-16">
      <Navbar />
      
      {/* Crisis Support Banner - Always Visible */}
      <div className="bg-white border-b border-slate-200">
        <PageContainer>
          <div className="py-3">
            <CrisisBanner variant="info" className="mb-0" />
          </div>
        </PageContainer>
      </div>

      <PageContainer>
        <div className="py-4 sm:py-8">
          {/* Enhanced Navigation */}
          <Link href="/doctors" className="mb-4 sm:mb-8 inline-flex items-center gap-2 text-sm text-slate-600 hover:text-primary transition-colors group" style={{ fontWeight: 600 }}>
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> 
            Back to all therapists
          </Link>

          <div className="grid gap-6 lg:gap-8 lg:grid-cols-[1fr_380px]">
            {/* Left Column - Main Content */}
            <div className="space-y-4 sm:space-y-6 min-w-0">
              {/* Hero Section - Trust-First Design */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-slate-200 p-4 sm:p-8 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-8">
                  {/* Enhanced Photo with Trust Indicators */}
                  <div className="relative shrink-0">
                    <div className="relative flex h-24 w-24 sm:h-32 sm:w-32 shrink-0 items-center justify-center rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden ring-4 ring-white shadow-xl">
                      {doctor.photo && (doctor.photo.startsWith("http://") || doctor.photo.startsWith("https://")) ? (
                        <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = "none"; }} />
                      ) : (
                        <span className="text-3xl sm:text-4xl text-slate-400" style={{ fontWeight: 800 }}>{doctor.name.charAt(0)}</span>
                      )}
                    </div>
                    
                    {/* Verification Badge - Prominent */}
                    {doctor.isVerified && (
                      <div className="absolute -bottom-2 -right-2 flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-500 border-4 border-white shadow-lg">
                        <CheckCircle2 className="h-4 w-4 sm:h-6 sm:w-6 text-white" />
                      </div>
                    )}
                    
                    {/* Available Now Indicator */}
                    <div className="absolute -top-2 -left-2 flex items-center gap-1 bg-green-500 text-white px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl text-xs shadow-lg" style={{ fontWeight: 700 }}>
                      <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-white rounded-full animate-pulse" />
                      <span className="hidden sm:inline">Available Now</span>
                      <span className="sm:hidden">Live</span>
                    </div>
                  </div>

                  {/* Doctor Info with Trust Hierarchy */}
                  <div className="flex-1 min-w-0 space-y-3 sm:space-y-4">
                    {/* Name & Credentials */}
                    <div>
                      <div className="flex items-start sm:items-center gap-2 sm:gap-3 flex-wrap mb-2">
                        <h1 className="text-xl sm:text-3xl text-slate-900 leading-tight" style={{ fontWeight: 900 }}>
                          Dr. {doctor.name}
                        </h1>
                        {doctor.isVerified && (
                          <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl text-xs sm:text-sm border border-emerald-200" style={{ fontWeight: 700 }}>
                            <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
                            Verified
                          </div>
                        )}
                      </div>
                      <p className="text-base sm:text-lg text-slate-600 mb-1" style={{ fontWeight: 600 }}>
                        {CATEGORY_LABEL[doctor.category] || doctor.category}
                      </p>
                      <p className="text-xs sm:text-sm text-slate-500">
                        {doctor.degree} • {doctor.university}
                      </p>
                    </div>

                    {/* Trust Indicators Row */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-2 sm:px-3 py-2">
                        <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-amber-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>{doctor.rating}</p>
                          <p className="text-xs text-slate-500 truncate">{doctor.reviewCount} reviews</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-2 sm:px-3 py-2">
                        <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>{doctor.yearsOfExperience}+ yrs</p>
                          <p className="text-xs text-slate-500 truncate">Experience</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-2 sm:px-3 py-2">
                        <Timer className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>&lt; 2 hrs</p>
                          <p className="text-xs text-slate-500 truncate">Response</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-2 sm:px-3 py-2">
                        <Heart className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-rose-500 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>500+</p>
                          <p className="text-xs text-slate-500 truncate">Patients</p>
                        </div>
                      </div>
                    </div>

                    {/* Registration & Credentials */}
                    {doctor.registrationNumber && (
                      <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-xl border border-blue-200">
                        <Award className="h-4 w-4" />
                        <span className="text-sm" style={{ fontWeight: 600 }}>
                          RCI Registration: {doctor.registrationNumber}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Specializations & Languages */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Specializations & Languages</h3>
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-slate-600 mb-2" style={{ fontWeight: 600 }}>Areas of Expertise</p>
                    <div className="flex flex-wrap gap-2">
                      {doctor.specializations.map((spec, i) => (
                        <span key={i} className="bg-primary/10 text-primary px-3 py-1.5 rounded-xl text-sm border border-primary/20" style={{ fontWeight: 600 }}>
                          {spec}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm text-slate-600 mb-2" style={{ fontWeight: 600 }}>Languages Spoken</p>
                    <div className="flex flex-wrap gap-2">
                      {doctor.languages.map((lang, i) => (
                        <span key={i} className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-sm border border-emerald-200" style={{ fontWeight: 600 }}>
                          <Languages className="h-3 w-3 inline mr-1" />
                          {lang}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* About Section */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>About Dr. {doctor.name}</h3>
                <div className="prose prose-slate max-w-none">
                  <p className="text-slate-700 leading-relaxed" style={{ fontWeight: 500 }}>
                    {doctor.bio || "Dr. " + doctor.name + " is a dedicated mental health professional committed to providing compassionate care and evidence-based treatment approaches."}
                  </p>
                </div>
                
                {doctor.approachStyle && (
                  <div className="mt-4 p-4 bg-slate-50 rounded-xl">
                    <h4 className="text-sm text-slate-900 mb-2" style={{ fontWeight: 700 }}>Treatment Approach</h4>
                    <p className="text-sm text-slate-600" style={{ fontWeight: 500 }}>{doctor.approachStyle}</p>
                  </div>
                )}
              </div>

              {/* Session Modes */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm">
                <h3 className="text-base sm:text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Available Session Types</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {doctor.sessionModes.map((mode, i) => (
                    <div key={i} className="flex items-center gap-3 p-3 sm:p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                      <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                        {MODE_ICON[mode]}
                      </div>
                      <div>
                        <p className="text-sm text-slate-900 capitalize" style={{ fontWeight: 700 }}>{mode} Session</p>
                        <p className="text-xs text-slate-500">
                          {mode === 'video' ? 'Face-to-face online' : mode === 'audio' ? 'Voice call only' : 'Text-based chat'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Video Introduction */}
              {doctor.videoIntroUrl && (
                <VideoIntroduction
                  videoUrl={doctor.videoIntroUrl}
                  doctorName={doctor.name}
                />
              )}

              {/* Certifications & Awards */}
              {(doctor.certifications && doctor.certifications.length > 0) || (doctor.awards && doctor.awards.length > 0) ? (
                <Certifications
                  certifications={doctor.certifications || []}
                  awards={doctor.awards || []}
                />
              ) : null}

              {/* Statistics */}
              {statistics && (
                <DoctorStatistics
                  completedSessions={statistics.completedSessions}
                  totalBookings={statistics.totalBookings}
                  responseTime={statistics.responseTime}
                  yearsActive={statistics.yearsActive}
                  patientsHelped={statistics.patientsHelped}
                />
              )}

              {/* Success Stories */}
              {doctor.successStories && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Success Stories</h3>
                  <div className="prose prose-slate max-w-none">
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line" style={{ fontWeight: 500 }}>
                      {doctor.successStories}
                    </p>
                  </div>
                  <p className="mt-4 text-xs text-slate-500 italic">
                    * All patient stories are anonymized to protect privacy
                  </p>
                </div>
              )}

              {/* Approach Methodology */}
              {doctor.approachMethodology && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                  <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Treatment Methodology</h3>
                  <div className="prose prose-slate max-w-none">
                    <p className="text-slate-700 leading-relaxed whitespace-pre-line" style={{ fontWeight: 500 }}>
                      {doctor.approachMethodology}
                    </p>
                  </div>
                </div>
              )}

              {/* Reviews Section - Lazy Loaded */}
              <DoctorReviews 
                reviews={reviews} 
                rating={doctor.rating} 
                reviewCount={doctor.reviewCount} 
              />
            </div>

            {/* Right Column - Sticky Booking Panel - Hidden on mobile (uses bottom CTA instead) */}
            <div className="hidden lg:block lg:sticky lg:top-24 lg:self-start space-y-6 max-h-[calc(100vh-7rem)] overflow-y-auto pb-4 scrollbar-thin">
              <BookingPanel
                doctorId={doctor._id}
                sessionFees={doctor.sessionFees}
                nextSlots={nextSlots}
                slotsLoading={slotsLoading}
              />
              
              {/* Trust Score */}
              {trustScore > 0 && (
                <TrustScore
                  score={trustScore}
                  isVerified={doctor.isVerified}
                  rating={doctor.rating}
                  reviewCount={doctor.reviewCount}
                  yearsOfExperience={doctor.yearsOfExperience}
                  completedSessions={statistics?.completedSessions || 0}
                />
              )}
            </div>
          </div>
        </div>
      </PageContainer>

      {/* Mobile Sticky CTA - shown only on mobile/tablet */}
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-sm border-t border-slate-200 px-4 pt-3 pb-4 safe-area-bottom lg:hidden z-50 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-500">Starting from</p>
            <p className="text-base text-slate-900 truncate" style={{ fontWeight: 800 }}>₹{doctor.sessionFees.thirtyMin}<span className="text-xs text-slate-400 font-normal">/30min</span></p>
          </div>
          <Link href={`/doctors/${doctor._id}/book`} className="flex-1">
            <Button className="w-full h-11 rounded-xl gradient-brand border-0 shadow-brand gap-2 text-sm" style={{ fontWeight: 700 }}>
              <Calendar className="h-4 w-4" />
              Book Session
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
