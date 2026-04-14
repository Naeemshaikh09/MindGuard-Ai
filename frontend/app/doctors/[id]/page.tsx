"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { 
  Star, Clock, Globe, CheckCircle2, Video, MessageSquare, Phone, ArrowLeft, 
  Calendar, Flag, Shield, Award, Users, Timer, Languages, GraduationCap,
  MapPin, Heart, Zap, BookOpen, TrendingUp, Lock
} from "lucide-react";
import TrustBar from "@/components/shared/TrustBar";
import CrisisBanner from "@/components/shared/CrisisBanner";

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
};

type Review = { _id: string; rating: number; comment: string; createdAt: string; userId: { displayName: string; avatar: string } };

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

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/doctors/${id}`);
        setDoctor(res.data.data.doctor);
        setReviews(res.data.data.reviews || []);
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
          <div className="py-4">
            <CrisisBanner variant="info" className="mb-0" />
          </div>
        </PageContainer>
      </div>

      <PageContainer>
        <div className="py-8">
          {/* Enhanced Navigation */}
          <Link href="/doctors" className="mb-8 inline-flex items-center gap-2 text-sm text-slate-600 hover:text-primary transition-colors group" style={{ fontWeight: 600 }}>
            <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" /> 
            Back to all therapists
          </Link>

          <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            {/* Left Column - Main Content */}
            <div className="space-y-6">
              {/* Hero Section - Trust-First Design */}
              <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-lg hover:shadow-xl transition-all duration-300">
                <div className="flex flex-col md:flex-row items-start gap-8">
                  {/* Enhanced Photo with Trust Indicators */}
                  <div className="relative">
                    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center rounded-3xl bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden ring-4 ring-white shadow-xl">
                      {doctor.photo && (doctor.photo.startsWith("http://") || doctor.photo.startsWith("https://")) ? (
                        <img src={doctor.photo} alt={doctor.name} className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = "none"; }} />
                      ) : (
                        <span className="text-4xl text-slate-400" style={{ fontWeight: 800 }}>{doctor.name.charAt(0)}</span>
                      )}
                    </div>
                    
                    {/* Verification Badge - Prominent */}
                    {doctor.isVerified && (
                      <div className="absolute -bottom-2 -right-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500 border-4 border-white shadow-lg">
                        <CheckCircle2 className="h-6 w-6 text-white" />
                      </div>
                    )}
                    
                    {/* Available Now Indicator */}
                    <div className="absolute -top-2 -left-2 flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-xl text-xs shadow-lg" style={{ fontWeight: 700 }}>
                      <div className="h-2 w-2 bg-white rounded-full animate-pulse" />
                      Available Now
                    </div>
                  </div>

                  {/* Doctor Info with Trust Hierarchy */}
                  <div className="flex-1 space-y-4">
                    {/* Name & Credentials */}
                    <div>
                      <div className="flex items-center gap-3 flex-wrap mb-2">
                        <h1 className="text-3xl text-slate-900 leading-tight" style={{ fontWeight: 900 }}>
                          Dr. {doctor.name}
                        </h1>
                        {doctor.isVerified && (
                          <div className="flex items-center gap-1 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-sm border border-emerald-200" style={{ fontWeight: 700 }}>
                            <Shield className="h-4 w-4" />
                            Verified Professional
                          </div>
                        )}
                      </div>
                      <p className="text-lg text-slate-600 mb-1" style={{ fontWeight: 600 }}>
                        {CATEGORY_LABEL[doctor.category] || doctor.category}
                      </p>
                      <p className="text-sm text-slate-500">
                        {doctor.degree} • {doctor.university}
                      </p>
                    </div>

                    {/* Trust Indicators Row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                        <Star className="h-4 w-4 text-amber-500" />
                        <div>
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{doctor.rating}</p>
                          <p className="text-xs text-slate-500">{doctor.reviewCount} reviews</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                        <Users className="h-4 w-4 text-blue-500" />
                        <div>
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{doctor.yearsOfExperience}+ years</p>
                          <p className="text-xs text-slate-500">Experience</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                        <Timer className="h-4 w-4 text-green-500" />
                        <div>
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>< 2 hrs</p>
                          <p className="text-xs text-slate-500">Response time</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-3 py-2">
                        <Heart className="h-4 w-4 text-rose-500" />
                        <div>
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>500+</p>
                          <p className="text-xs text-slate-500">Patients helped</p>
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
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Available Session Types</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {doctor.sessionModes.map((mode, i) => (
                    <div key={i} className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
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

              {/* Reviews Section */}
              {reviews.length > 0 && (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Patient Reviews</h3>
                    <div className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-amber-500 fill-current" />
                      <span className="text-lg text-slate-900" style={{ fontWeight: 700 }}>{doctor.rating}</span>
                      <span className="text-sm text-slate-500">({doctor.reviewCount} reviews)</span>
                    </div>
                  </div>
                  
                  <div className="space-y-4">
                    {reviews.slice(0, 3).map((review) => (
                      <div key={review._id} className="p-4 bg-slate-50 rounded-xl">
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-xl overflow-hidden bg-slate-200">
                            {review.userId.avatar ? (
                              <img src={review.userId.avatar} alt="" className="h-full w-full object-cover" />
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
                                  <Star key={i} className={`h-3 w-3 ${i < review.rating ? 'text-amber-400 fill-current' : 'text-slate-300'}`} />
                                ))}
                              </div>
                            </div>
                            <p className="text-sm text-slate-600" style={{ fontWeight: 500 }}>{review.comment}</p>
                            <p className="text-xs text-slate-400 mt-1">
                              {new Date(review.createdAt).toLocaleDateString('en-IN', { 
                                year: 'numeric', month: 'short', day: 'numeric' 
                              })}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right Column - Sticky Booking Panel */}
            <div className="lg:sticky lg:top-8 lg:h-fit">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-lg">
                <div className="space-y-6">
                  {/* Pricing */}
                  <div>
                    <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>Session Pricing</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <span className="text-sm text-slate-600" style={{ fontWeight: 600 }}>30 minutes</span>
                        <span className="text-lg text-slate-900" style={{ fontWeight: 800 }}>₹{doctor.sessionFees.thirtyMin}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <span className="text-sm text-slate-600" style={{ fontWeight: 600 }}>45 minutes</span>
                        <span className="text-lg text-slate-900" style={{ fontWeight: 800 }}>₹{doctor.sessionFees.fortyFiveMin}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 bg-primary/5 rounded-xl border border-primary/20">
                        <span className="text-sm text-primary" style={{ fontWeight: 600 }}>60 minutes</span>
                        <div className="text-right">
                          <span className="text-lg text-primary" style={{ fontWeight: 800 }}>₹{doctor.sessionFees.sixtyMin}</span>
                          <p className="text-xs text-primary/70">Most popular</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Next Available Slots */}
                  <div>
                    <h4 className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Next Available</h4>
                    {slotsLoading ? (
                      <div className="space-y-2">
                        {[1,2,3].map(i => <div key={i} className="h-10 bg-slate-200 rounded-lg animate-pulse" />)}
                      </div>
                    ) : nextSlots.length > 0 ? (
                      <div className="space-y-2">
                        {nextSlots.slice(0, 3).map((slot, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200">
                            <div>
                              <p className="text-sm text-emerald-900" style={{ fontWeight: 600 }}>{slot.day}</p>
                              <p className="text-xs text-emerald-600">{new Date(slot.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</p>
                            </div>
                            <span className="text-sm text-emerald-700" style={{ fontWeight: 700 }}>{slot.time}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-500 text-center py-4">No slots available this week</p>
                    )}
                  </div>

                  {/* CTA Buttons */}
                  <div className="space-y-3">
                    <Link href={`/doctors/${doctor._id}/book`}>
                      <Button className="w-full h-14 rounded-2xl text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3 group" style={{ fontWeight: 700 }}>
                        <Calendar className="h-5 w-5" />
                        Book Session
                        <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                    
                    <Button variant="outline" className="w-full h-12 rounded-xl text-sm border-slate-200 hover:bg-slate-50 gap-2" style={{ fontWeight: 600 }}>
                      <MessageSquare className="h-4 w-4" />
                      Send Message
                    </Button>
                  </div>

                  {/* Trust Indicators */}
                  <div className="pt-4 border-t border-slate-200">
                    <div className="grid grid-cols-2 gap-3 text-center">
                      <div className="p-3 bg-slate-50 rounded-xl">
                        <Shield className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                        <p className="text-xs text-slate-600" style={{ fontWeight: 600 }}>Verified</p>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-xl">
                        <Lock className="h-5 w-5 text-green-500 mx-auto mb-1" />
                        <p className="text-xs text-slate-600" style={{ fontWeight: 600 }}>Encrypted</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Trust Bar */}
              <div className="mt-6">
                <TrustBar variant="compact" />
              </div>
            </div>
          </div>
        </div>
      </PageContainer>

      {/* Mobile Sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 lg:hidden z-50">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <p className="text-sm text-slate-600">Starting from</p>
            <p className="text-lg text-slate-900" style={{ fontWeight: 800 }}>₹{doctor.sessionFees.thirtyMin}/30min</p>
          </div>
          <Link href={`/doctors/${doctor._id}/book`} className="flex-1">
            <Button className="w-full h-12 rounded-xl gradient-brand border-0 shadow-brand gap-2" style={{ fontWeight: 700 }}>
              <Calendar className="h-4 w-4" />
              Book Now
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
                      <h1 className="text-xl text-slate-900" style={{ fontWeight: 800 }}>{doctor.name}</h1>
                      {doctor.isVerified && (
                        <span className="flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-xs text-emerald-700" style={{ fontWeight: 600 }}>
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">{CATEGORY_LABEL[doctor.category]} · {doctor.degree}</p>
                    {doctor.university && <p className="text-xs text-slate-400 mt-0.5">{doctor.university}</p>}
                    <div className="mt-2 flex items-center gap-3 flex-wrap">
                      <div className="flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-sm text-slate-700" style={{ fontWeight: 700 }}>{doctor.rating}</span>
                        <span className="text-xs text-slate-400">({doctor.reviewCount} reviews)</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {doctor.yearsOfExperience} years experience
                      </div>
                    </div>
                  </div>
                </div>

                {/* Specializations */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {doctor.specializations.map(s => (
                    <span key={s} className="rounded-full bg-primary/8 px-2.5 py-1 text-xs text-primary" style={{ fontWeight: 600 }}>{s}</span>
                  ))}
                </div>

                {/* Trust badges — PDF Section 17/28 */}
                {doctor.isVerified && (
                  <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3" data-testid="doctor-trust-badges">
                    <div className="flex flex-wrap gap-3">
                      <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span style={{ fontWeight: 600 }}>Identity Verified</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span style={{ fontWeight: 600 }}>Credentials Verified</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span style={{ fontWeight: 600 }}>Registration Verified</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span style={{ fontWeight: 600 }}>Profile Reviewed by Platform</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* About */}
              <div className="card p-5">
                <p className="mb-2 text-sm text-slate-900" style={{ fontWeight: 700 }}>About</p>
                <p className="text-sm leading-relaxed text-slate-600">{doctor.bio}</p>
              </div>

              {/* Credentials & Education */}
              <div className="card p-5" data-testid="doctor-credentials-section">
                <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Credentials & Education</p>
                <div className="space-y-3">
                  <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 14l9-5-9-5-9 5 9 5z"/><path d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z"/></svg>
                    </div>
                    <div>
                      <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{doctor.degree}</p>
                      {doctor.university && <p className="text-[10px] text-slate-500 mt-0.5">{doctor.university}</p>}
                      {doctor.credentialVerification?.degreeVerified && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-600" style={{ fontWeight: 600 }}>
                          <CheckCircle2 className="h-3 w-3" /> Degree Verified
                        </span>
                      )}
                    </div>
                  </div>
                  {doctor.registrationNumber && (
                    <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-600">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                      </div>
                      <div>
                        <p className="text-[10px] text-slate-400 mb-0.5" style={{ fontWeight: 600 }}>Registration Number</p>
                        <p className="text-xs text-slate-900 font-mono" style={{ fontWeight: 700 }}>{doctor.registrationNumber}</p>
                        {doctor.credentialVerification?.registrationVerified && (
                          <span className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-600" style={{ fontWeight: 600 }}>
                            <CheckCircle2 className="h-3 w-3" /> Registration Verified
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 mb-0.5" style={{ fontWeight: 600 }}>Experience</p>
                      <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{doctor.yearsOfExperience} years of clinical practice</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Approach */}
              {(doctor.approachStyle || doctor.sessionExpectations) && (
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Therapy Approach</p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {doctor.approachStyle && (
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-400 mb-1" style={{ fontWeight: 600 }}>Approach Style</p>
                        <p className="text-xs text-slate-700">{doctor.approachStyle}</p>
                      </div>
                    )}
                    {doctor.sessionExpectations && (
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-400 mb-1" style={{ fontWeight: 600 }}>What to Expect</p>
                        <p className="text-xs text-slate-700">{doctor.sessionExpectations}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Availability */}
              {doctor.availability?.length > 0 && (
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>
                    <Calendar className="inline h-4 w-4 mr-1.5 text-primary" />
                    Weekly Availability
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {doctor.availability.map(a => (
                      <div key={a.day} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <p className="text-xs text-slate-700 capitalize mb-1.5" style={{ fontWeight: 700 }}>{a.day}</p>
                        <div className="flex flex-wrap gap-1">
                          {a.slots.map(s => (
                            <span key={s} className="rounded-lg bg-white border border-slate-200 px-2 py-0.5 text-[10px] text-slate-600" style={{ fontWeight: 600 }}>{s}</span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reviews */}
              {reviews.length > 0 && (
                <div className="card p-5" data-testid="doctor-reviews-section">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Patient Reviews</p>
                  <div className="space-y-3">
                    {reviews.slice(0, 5).map(r => (
                      <div key={r._id} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <div className="mb-1.5 flex items-center gap-2">
                          <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-slate-200 text-xs">{r.userId?.avatar || "🦋"}</div>
                          <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>{r.userId?.displayName || "Anonymous"}</span>
                          <div className="ml-auto flex">
                            {[1,2,3,4,5].map(i => <Star key={i} className={`h-3 w-3 ${i <= r.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}`} />)}
                          </div>
                        </div>
                        {r.comment && <p className="text-xs text-slate-500">{r.comment}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Right — booking widget */}
            <div className="space-y-4">
              <div className="card p-5 sticky top-20">
                <p className="mb-4 text-sm text-slate-900" style={{ fontWeight: 700 }}>Book a Session</p>

                {/* Session modes */}
                <div className="mb-4">
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Session Mode</p>
                  <div className="flex gap-2">
                    {doctor.sessionModes.map(m => (
                      <div key={m} className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 capitalize" style={{ fontWeight: 600 }}>
                        {MODE_ICON[m]} {m}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pricing */}
                <div className="mb-4">
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Session Fees</p>
                  <div className="space-y-2">
                    {[
                      { label: "30 minutes", fee: doctor.sessionFees.thirtyMin },
                      { label: "45 minutes", fee: doctor.sessionFees.fortyFiveMin },
                      { label: "60 minutes", fee: doctor.sessionFees.sixtyMin },
                    ].map(s => (
                      <div key={s.label} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2">
                        <span className="text-xs text-slate-600" style={{ fontWeight: 500 }}>{s.label}</span>
                        <span className="text-sm text-slate-900" style={{ fontWeight: 800 }}>₹{s.fee}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Languages */}
                <div className="mb-5">
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Languages</p>
                  <div className="flex flex-wrap gap-1.5">
                    {doctor.languages.map(l => (
                      <span key={l} className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600" style={{ fontWeight: 500 }}>
                        <Globe className="h-3 w-3" /> {l}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Next available slots preview — spec: "Real-time availability preview (next 3 slots)" */}
                <div className="mb-4">
                  <p className="mb-2 text-xs text-slate-400 uppercase tracking-wider" style={{ fontWeight: 600 }}>Next Available</p>
                  {slotsLoading ? (
                    <div className="space-y-1.5">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="h-9 w-full skeleton rounded-xl" />
                      ))}
                    </div>
                  ) : nextSlots.length > 0 ? (
                    <div className="space-y-1.5">
                      {nextSlots.map((s, i) => (
                        <Link key={i} href={`/doctors/${doctor._id}/book`}>
                          <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 hover:border-primary hover:bg-primary/5 transition-all cursor-pointer">
                            <div className="flex items-center gap-2 text-xs text-slate-600">
                              <Calendar className="h-3 w-3 text-primary shrink-0" />
                              <span style={{ fontWeight: 600 }} className="capitalize">{s.day.slice(0, 3)}, {s.date}</span>
                              <span className="text-slate-400">·</span>
                              <span style={{ fontWeight: 600 }}>{s.time}</span>
                            </div>
                            <span className="text-[10px] text-primary" style={{ fontWeight: 700 }}>Book →</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">No upcoming slots — check back soon.</p>
                  )}
                </div>

                <Link href={`/doctors/${doctor._id}/book`}>
                  <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}
                    data-testid="book-session-btn">
                    Book Session
                  </Button>
                </Link>

                <p className="mt-3 text-center text-[10px] text-slate-400">
                  Secure payment · Cancel 24hrs before · Confidential
                </p>

                {/* Trust statement — PDF Section 28 */}
                <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-1.5">
                  {[
                    "Only verified professionals are listed",
                    "Secure payments via platform",
                    "All consultations are confidential",
                    "Identity & qualification checks completed",
                  ].map(t => (
                    <div key={t} className="flex items-center gap-1.5 text-[10px] text-slate-500">
                      <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />
                      {t}
                    </div>
                  ))}
                </div>

                <Link href={`/report?doctorId=${doctor._id}`} className="mt-2 flex items-center justify-center gap-1 text-[10px] text-slate-400 hover:text-red-500 transition-colors">
                  <Flag className="h-3 w-3" /> Report this therapist
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>

      {/* Sticky mobile Book Now bar — spec: doctor profile sticky CTA */}
      <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white px-4 py-3 lg:hidden"
        style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
        <div className="flex items-center justify-between gap-3 max-w-lg mx-auto">
          <div>
            <p className="text-[10px] text-slate-400">Starting from</p>
            <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>
              ₹{doctor.sessionFees.thirtyMin}
              <span className="text-[10px] text-slate-400 font-normal">/30min</span>
            </p>
          </div>
          <Link href={`/doctors/${doctor._id}/book`} className="flex-1 max-w-[200px]">
            <Button className="w-full h-10 rounded-xl text-sm gradient-brand border-0 shadow-brand hover:opacity-90"
              style={{ fontWeight: 700 }} data-testid="mobile-book-session-btn">
              Book Session
            </Button>
          </Link>
        </div>
      </div>
    </main>
  );
}
