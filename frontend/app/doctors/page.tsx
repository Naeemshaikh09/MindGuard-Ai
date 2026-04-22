"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  Star, Globe, Search, CheckCircle2, Video,
  MessageSquare, Phone, SlidersHorizontal, X, Shield, Award
} from "lucide-react";

// Lazy load SmartMatch component
const SmartMatch = dynamic(() => import("@/components/doctors/SmartMatch"), {
  loading: () => (
    <div className="mb-8 rounded-3xl border-2 border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50 p-8 animate-pulse">
      <div className="flex items-start gap-6">
        <div className="h-16 w-16 bg-violet-200 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <div className="h-6 bg-violet-200 rounded-xl w-1/3" />
          <div className="h-4 bg-violet-200 rounded-lg w-2/3" />
        </div>
      </div>
    </div>
  ),
  ssr: false,
});

type Doctor = {
  _id: string; name: string; category: string; specializations: string[];
  degree: string; yearsOfExperience: number; bio: string; languages: string[];
  sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  sessionModes: string[]; rating: number; reviewCount: number;
  isVerified: boolean; approachStyle: string; photo?: string;
};

const CATEGORIES = [
  { value: "", label: "All" },
  { value: "counselor", label: "Counselor" },
  { value: "psychologist", label: "Psychologist" },
  { value: "clinical_psychologist", label: "Clinical Psychologist" },
  { value: "psychiatrist", label: "Psychiatrist" },
];

const LANGUAGES = ["", "Hindi", "English", "Marathi", "Tamil", "Telugu", "Bengali", "Gujarati", "Malayalam"];
const MODES = [{ value: "", label: "Any Mode" }, { value: "video", label: "Video" }, { value: "audio", label: "Audio" }, { value: "chat", label: "Chat" }];

const CATEGORY_LABEL: Record<string, string> = {
  counselor: "Counselor", psychologist: "Psychologist",
  clinical_psychologist: "Clinical Psychologist", psychiatrist: "Psychiatrist",
};

const MODE_ICON: Record<string, React.ReactNode> = {
  video: <Video className="h-3 w-3" />,
  audio: <Phone className="h-3 w-3" />,
  chat: <MessageSquare className="h-3 w-3" />,
};

const TRUST_ITEMS = [
  { icon: <Shield className="h-3.5 w-3.5 text-emerald-500" />, text: "Identity & credentials verified" },
  { icon: <Award className="h-3.5 w-3.5 text-emerald-500" />, text: "RCI / MCI registered professionals" },
  { icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />, text: "Manually reviewed by our team" },
  { icon: <Globe className="h-3.5 w-3.5 text-emerald-500" />, text: "Multilingual support" },
];

export default function DoctorsPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <DoctorsContent />
    </Suspense>
  );
}

function DoctorsContent() {
  const searchParams = useSearchParams();
  const isFollowUp = searchParams.get("followUp") === "true";
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ 
    category: "", language: "", mode: "", sort: "rating", gender: "",
    minExperience: "", maxExperience: "", minRating: "", priceRange: "",
    availability: "",
  });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [searchSuggestions, setSearchSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Load search suggestions
  useEffect(() => {
    const loadSuggestions = async () => {
      if (search.trim().length < 2) {
        setSearchSuggestions([]);
        return;
      }
      try {
        const res = await api.get(`/doctors/search-suggestions?q=${encodeURIComponent(search.trim())}`);
        setSearchSuggestions(res.data.data.suggestions || []);
      } catch {
        setSearchSuggestions([]);
      }
    };
    const timer = setTimeout(loadSuggestions, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), sort: filters.sort });
      if (filters.category) params.set("category", filters.category);
      if (filters.language) params.set("language", filters.language);
      if (filters.mode) params.set("mode", filters.mode);
      if (filters.gender) params.set("gender", filters.gender);
      if (filters.minExperience) params.set("minExperience", filters.minExperience);
      if (filters.maxExperience) params.set("maxExperience", filters.maxExperience);
      if (filters.minRating) params.set("minRating", filters.minRating);
      if (filters.priceRange) params.set("priceRange", filters.priceRange);
      if (filters.availability) params.set("availability", filters.availability);
      if (debouncedSearch) params.set("search", debouncedSearch);
      
      const res = await api.get(`/doctors?${params}`);
      setDoctors(res.data.data.doctors);
      setTotal(res.data.data.total);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [page, filters, debouncedSearch]);

  useEffect(() => { loadDoctors(); }, [loadDoctors]);

  const filtered = doctors; // Server-side filtering now

  const activeFilterCount = [
    filters.category, filters.language, filters.mode, filters.gender,
    filters.minExperience, filters.maxExperience, filters.minRating,
    filters.priceRange, filters.availability,
  ].filter(Boolean).length;

  const handleSuggestionClick = (suggestion: any) => {
    if (suggestion.type === 'specialization') {
      setSearch(suggestion.text);
      setShowSuggestions(false);
    } else if (suggestion.type === 'doctor') {
      setSearch(suggestion.text);
      setShowSuggestions(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />

      {/* Enhanced Page header with AI recommendations */}
      <div className="border-b border-slate-100 bg-gradient-to-r from-white via-purple-50/30 to-blue-50/30">
        <PageContainer>
          <div className="py-8">
            <div className="flex items-center gap-4 mb-6">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
                <Shield className="h-7 w-7 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl text-slate-900 mb-2" style={{ fontWeight: 900 }}>Find Your Perfect Therapist</h1>
                <p className="text-base text-slate-600 mb-2">
                  Connect with verified mental health professionals in your language
                </p>
                <p className="text-sm text-slate-500">
                  All therapists are identity-verified, credential-checked, and RCI/MCI registered
                </p>
              </div>
            </div>

            {/* AI Recommendation Banner */}
            <div className="mb-6 rounded-2xl border-2 border-violet-200 bg-gradient-to-r from-violet-50 to-purple-50 p-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shrink-0">
                  <span className="text-2xl">🤖</span>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg text-violet-900 mb-2" style={{ fontWeight: 800 }}>
                    AI-Powered Therapist Matching
                  </h3>
                  <p className="text-sm text-violet-700 mb-4">
                    Based on your assessment results and preferences, we recommend therapists who specialize in your specific needs.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1.5 text-xs text-violet-700" style={{ fontWeight: 600 }}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Anxiety Specialists
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1.5 text-xs text-violet-700" style={{ fontWeight: 600 }}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Hindi Speaking
                    </span>
                    <span className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1.5 text-xs text-violet-700" style={{ fontWeight: 600 }}>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Video Sessions
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Enhanced Trust strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {TRUST_ITEMS.map((item, index) => (
                <div key={item.text} className="flex items-center gap-3 p-4 rounded-2xl bg-white/80 backdrop-blur-sm border border-slate-200/60 shadow-sm">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 shrink-0">
                    {item.icon}
                  </div>
                  <span className="text-sm text-slate-700" style={{ fontWeight: 600 }}>{item.text}</span>
                </div>
              ))}
            </div>
          </div>
        </PageContainer>
      </div>

      <PageContainer>
        <div className="py-5">
          {/* Smart Match Section - Only show for authenticated users */}
          <SmartMatch />

          {isFollowUp && (
            <div className="mb-4 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 flex items-center gap-3">
              <span className="text-lg">🔄</span>
              <div>
                <p className="text-xs text-violet-900" style={{ fontWeight: 700 }}>Booking a follow-up session</p>
                <p className="text-[10px] text-violet-600">Select the same therapist or find a new one.</p>
              </div>
            </div>
          )}

          {/* Enhanced Search + filter bar */}
          <div className="mb-6 flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
              <input 
                value={search} 
                onChange={e => setSearch(e.target.value)}
                onFocus={() => setShowSuggestions(true)}
                onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                placeholder="Search by name, specialization, or approach..."
                maxLength={100}
                className="h-14 w-full rounded-2xl border-2 border-slate-200 bg-white pl-12 pr-4 text-base outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all shadow-sm" 
              />
              
              {/* Search Suggestions Dropdown */}
              {showSuggestions && searchSuggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl border-2 border-slate-200 shadow-xl z-50 max-h-80 overflow-y-auto">
                  {searchSuggestions.map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors flex items-center justify-between border-b border-slate-100 last:border-0"
                    >
                      <div className="flex items-center gap-3">
                        {suggestion.type === 'specialization' ? (
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                            <Star className="h-4 w-4 text-primary" />
                          </div>
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm text-slate-900" style={{ fontWeight: 600 }}>
                            {suggestion.text}
                          </p>
                          {suggestion.type === 'specialization' && suggestion.count && (
                            <p className="text-xs text-slate-500">
                              {suggestion.count} therapist{suggestion.count !== 1 ? 's' : ''}
                            </p>
                          )}
                          {suggestion.type === 'doctor' && suggestion.category && (
                            <p className="text-xs text-slate-500 capitalize">
                              {suggestion.category.replace('_', ' ')}
                            </p>
                          )}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setShowFilters(f => !f)}
              className={`flex items-center gap-3 rounded-2xl border-2 px-6 h-14 text-base transition-all shadow-sm ${
                showFilters || activeFilterCount > 0 
                  ? "border-primary bg-primary/5 text-primary" 
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              }`}
              style={{ fontWeight: 600 }}>
              <SlidersHorizontal className="h-5 w-5" />
              <span className="hidden sm:inline">Filters</span>
              {activeFilterCount > 0 && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs text-white" style={{ fontWeight: 800 }}>
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Enhanced Expandable filters */}
          {showFilters && (
            <div className="mb-6 rounded-3xl border-2 border-slate-200/60 bg-white/80 backdrop-blur-sm p-6 shadow-lg">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10">
                    <SlidersHorizontal className="h-4 w-4 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Filter Therapists</p>
                    <p className="text-xs text-slate-500">Find the perfect match for your needs</p>
                  </div>
                </div>
                {activeFilterCount > 0 && (
                  <button onClick={() => setFilters({ 
                    category: "", language: "", mode: "", sort: "rating", gender: "",
                    minExperience: "", maxExperience: "", minRating: "", priceRange: "",
                    availability: "",
                  })}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm text-slate-500 hover:text-red-500 transition-colors rounded-xl hover:bg-red-50" style={{ fontWeight: 500 }}>
                    <X className="h-4 w-4" /> Clear all
                  </button>
                )}
              </div>
              
              <div className="space-y-4">
                {/* Row 1: Basic Filters */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Profession</label>
                    <select value={filters.category} onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Language</label>
                    <select value={filters.language} onChange={e => setFilters(f => ({ ...f, language: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      {LANGUAGES.map(l => <option key={l} value={l}>{l || "Any Language"}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Session Mode</label>
                    <select value={filters.mode} onChange={e => setFilters(f => ({ ...f, mode: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      {MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Gender</label>
                    <select value={filters.gender} onChange={e => setFilters(f => ({ ...f, gender: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      <option value="">Any Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Sort By</label>
                    <select value={filters.sort} onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      <option value="rating">Top Rated</option>
                      <option value="experience">Most Experienced</option>
                      <option value="fee">Lowest Fee</option>
                      <option value="relevance">Most Relevant</option>
                    </select>
                  </div>
                </div>

                {/* Row 2: Advanced Filters */}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Price Range</label>
                    <select value={filters.priceRange} onChange={e => setFilters(f => ({ ...f, priceRange: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      <option value="">Any Price</option>
                      <option value="budget">Budget (₹0-500)</option>
                      <option value="mid">Mid-range (₹500-1000)</option>
                      <option value="premium">Premium (₹1000+)</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Min Rating</label>
                    <select value={filters.minRating} onChange={e => setFilters(f => ({ ...f, minRating: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      <option value="">Any Rating</option>
                      <option value="4.5">4.5+ Stars</option>
                      <option value="4">4+ Stars</option>
                      <option value="3.5">3.5+ Stars</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Experience</label>
                    <select value={filters.minExperience} onChange={e => setFilters(f => ({ ...f, minExperience: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      <option value="">Any Experience</option>
                      <option value="5">5+ Years</option>
                      <option value="10">10+ Years</option>
                      <option value="15">15+ Years</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm text-slate-700" style={{ fontWeight: 600 }}>Availability</label>
                    <select value={filters.availability} onChange={e => setFilters(f => ({ ...f, availability: e.target.value }))}
                      className="h-12 w-full rounded-2xl border-2 border-slate-200 bg-white px-4 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all" style={{ fontWeight: 500 }}>
                      <option value="">Any Time</option>
                      <option value="today">Available Today</option>
                      <option value="this_week">This Week</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Enhanced Category quick chips */}
          <div className="mb-6 flex flex-wrap gap-3">
            {CATEGORIES.map(c => (
              <button key={c.value} onClick={() => setFilters(f => ({ ...f, category: c.value }))}
                className={`group rounded-2xl px-5 py-3 text-sm transition-all duration-300 ${
                  filters.category === c.value 
                    ? "bg-gradient-to-r from-primary to-purple-600 text-white shadow-lg shadow-primary/25 scale-105" 
                    : "bg-white border-2 border-slate-200 text-slate-600 hover:border-primary hover:bg-primary/5 hover:text-primary hover:scale-105 shadow-sm"
                }`}
                style={{ fontWeight: filters.category === c.value ? 700 : 600 }}>
                {c.label}
                {filters.category === c.value && (
                  <CheckCircle2 className="inline-block ml-2 h-4 w-4" />
                )}
              </button>
            ))}
          </div>

          {/* Results count */}
          <p className="mb-4 text-xs text-slate-400" style={{ fontWeight: 500 }}>
            {loading ? "Loading..." : `${filtered.length} verified professional${filtered.length !== 1 ? "s" : ""} found`}
          </p>

          {/* Doctor cards */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1,2,3,4,5,6].map(i => <div key={i} className="card p-5 h-72 skeleton" />)}
            </div>
          ) : filtered.length === 0 ? (
            <div className="card p-12 text-center">
              <p className="text-sm text-slate-400">No therapists found matching your criteria.</p>
              <button onClick={() => { setFilters({ 
                category: "", language: "", mode: "", sort: "rating", gender: "",
                minExperience: "", maxExperience: "", minRating: "", priceRange: "",
                availability: "",
              }); setSearch(""); }}
                className="mt-3 text-xs text-primary hover:underline" style={{ fontWeight: 600 }}
                data-testid="doctors-clear-filters">Clear filters</button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="doctors-list">
              {filtered.map(doc => (
                <div key={doc._id} className="card card-hover flex flex-col overflow-hidden" data-testid={`doctor-card-${doc._id}`}>
                  {/* Card header with photo */}
                  <div className="flex items-start gap-3 p-5 pb-4">
                    <div className="relative shrink-0">
                      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 overflow-hidden">
                        {doc.photo && (doc.photo.startsWith("http://") || doc.photo.startsWith("https://")) ? (
                          <img src={doc.photo} alt={doc.name} className="h-full w-full object-cover"
                            onError={e => { (e.currentTarget as HTMLImageElement).style.display = "none"; }} />
                        ) : (
                          <span className="text-2xl text-slate-400" style={{ fontWeight: 800 }}>{doc.name.charAt(0)}</span>
                        )}
                      </div>
                      {doc.isVerified && (
                        <div className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
                          <CheckCircle2 className="h-3 w-3 text-white" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>{doc.name}</p>
                      <p className="text-xs text-slate-500 capitalize">{CATEGORY_LABEL[doc.category] || doc.category}</p>
                      <p className="text-[10px] text-slate-400 truncate">{doc.degree}</p>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex items-center gap-0.5">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>{doc.rating}</span>
                          <span className="text-[10px] text-slate-400">({doc.reviewCount})</span>
                        </div>
                        <span className="text-slate-200">·</span>
                        <span className="text-[10px] text-slate-500">{doc.yearsOfExperience}y exp</span>
                      </div>
                    </div>
                  </div>

                  {/* Specializations */}
                  <div className="px-5 pb-3 flex flex-wrap gap-1">
                    {doc.specializations.slice(0, 3).map(s => (
                      <span key={s} className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] text-primary" style={{ fontWeight: 600 }}>{s}</span>
                    ))}
                    {doc.specializations.length > 3 && (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-400" style={{ fontWeight: 500 }}>+{doc.specializations.length - 3}</span>
                    )}
                  </div>

                  {/* Bio */}
                  <p className="px-5 pb-3 flex-1 text-xs leading-relaxed text-slate-500 line-clamp-2">{doc.bio}</p>

                  {/* Meta row */}
                  <div className="px-5 pb-3 flex items-center gap-3 text-[10px] text-slate-400">
                    <span className="flex items-center gap-1"><Globe className="h-3 w-3" />{doc.languages.slice(0, 2).join(", ")}</span>
                    <span className="flex items-center gap-1">
                      {doc.sessionModes.map(m => (
                        <span key={m} className="flex items-center gap-0.5 rounded-full bg-slate-100 px-1.5 py-0.5 capitalize text-slate-500">
                          {MODE_ICON[m]} {m}
                        </span>
                      ))}
                    </span>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
                    <div>
                      <p className="text-[10px] text-slate-400">Starting from</p>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>
                        ₹{doc.sessionFees.thirtyMin}
                        <span className="text-[10px] text-slate-400 font-normal">/30min</span>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/doctors/${doc._id}${isFollowUp ? "?followUp=true" : ""}`}>
                        <Button variant="outline" size="sm" className="h-8 rounded-xl px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                          Profile
                        </Button>
                      </Link>
                      <Link href={`/doctors/${doc._id}/book${isFollowUp ? "?followUp=true" : ""}`}>
                        <Button size="sm" className="h-8 rounded-xl px-3 text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}
                          data-testid={`book-btn-${doc._id}`}>
                          Book
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {total > 12 && (
            <div className="mt-6 flex items-center justify-center gap-2">
              <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)} className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Previous</Button>
              <span className="text-xs text-slate-500">Page {page} of {Math.ceil(total / 12)}</span>
              <Button variant="outline" size="sm" disabled={page >= Math.ceil(total / 12)} onClick={() => setPage(p => p + 1)} className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Next</Button>
            </div>
          )}

          {/* Register CTA */}
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Are you a mental health professional?</p>
            <p className="text-xs text-slate-500 mb-4">Join MindGuard Care and connect with patients who need your expertise.</p>
            <Link href="/doctors/register">
              <Button variant="outline" size="sm" className="h-9 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Register as a Therapist</Button>
            </Link>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
