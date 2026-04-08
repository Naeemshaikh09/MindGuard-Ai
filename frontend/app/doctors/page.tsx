"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import { Star, Clock, Globe, Filter, Search, CheckCircle2, Video, MessageSquare, Phone } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

type Doctor = {
  _id: string; name: string; category: string; specializations: string[];
  degree: string; yearsOfExperience: number; bio: string; languages: string[];
  sessionFees: { thirtyMin: number; fortyFiveMin: number; sixtyMin: number };
  sessionModes: string[]; rating: number; reviewCount: number;
  isVerified: boolean; approachStyle: string; photo?: string;
};

const CATEGORIES = [
  { value: "", label: "All Professionals" },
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
  video: <Video className="h-3 w-3" />, audio: <Phone className="h-3 w-3" />, chat: <MessageSquare className="h-3 w-3" />,
};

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
  const [filters, setFilters] = useState({ category: "", language: "", mode: "", sort: "rating" });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const { t } = useLanguage();

  // Item 19: Debounce search — wait 400ms before filtering
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  const loadDoctors = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), sort: filters.sort });
      if (filters.category) params.set("category", filters.category);
      if (filters.language) params.set("language", filters.language);
      if (filters.mode) params.set("mode", filters.mode);
      const res = await api.get(`/doctors?${params}`);
      setDoctors(res.data.data.doctors);
      setTotal(res.data.data.total);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [page, filters]);

  useEffect(() => { loadDoctors(); }, [loadDoctors]);

  const filtered = debouncedSearch
    ? doctors.filter(d => d.name.toLowerCase().includes(debouncedSearch.toLowerCase()) || d.specializations.some(s => s.toLowerCase().includes(debouncedSearch.toLowerCase())))
    : doctors;

  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-6">
          {/* Header */}
          <div className="mb-5">
            <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("doctors.title")}</h1>
            <p className="text-xs text-slate-500">Verified mental health professionals — in your language, at your budget.</p>
          </div>

          {/* Trust banner — PDF Section 28/96 */}
          <div className="mb-5 rounded-2xl border border-emerald-100 bg-emerald-50/60 px-4 py-3 flex flex-wrap gap-x-5 gap-y-2">
            {[
              "Only verified professionals are listed",
              "Secure payments via platform",
              "All consultations are confidential",
              "Identity & qualification checks completed",
            ].map(t => (
              <div key={t} className="flex items-center gap-1.5 text-xs text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                <span style={{ fontWeight: 600 }}>{t}</span>
              </div>
            ))}
          </div>

          {/* Follow-up banner */}
          {isFollowUp && (
            <div className="mb-4 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 flex items-center gap-3">
              <span className="text-lg">🔄</span>
              <div>
                <p className="text-xs text-violet-900" style={{ fontWeight: 700 }}>Booking a follow-up session</p>
                <p className="text-[10px] text-violet-600">Select the same therapist or find a new one. Your prior session context will be pre-filled.</p>
              </div>
            </div>
          )}

          {/* Search + Filters */}
          <div className="mb-5 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search by name or specialization..."
                className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-primary transition-colors" />
            </div>

            <div className="flex flex-wrap gap-2">
              <select value={filters.category} onChange={e => setFilters(f => ({ ...f, category: e.target.value }))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-primary transition-colors" style={{ fontWeight: 600 }}>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <select value={filters.language} onChange={e => setFilters(f => ({ ...f, language: e.target.value }))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-primary transition-colors" style={{ fontWeight: 600 }}>
                {LANGUAGES.map(l => <option key={l} value={l}>{l || "Any Language"}</option>)}
              </select>
              <select value={filters.mode} onChange={e => setFilters(f => ({ ...f, mode: e.target.value }))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-primary transition-colors" style={{ fontWeight: 600 }}>
                {MODES.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select value={filters.sort} onChange={e => setFilters(f => ({ ...f, sort: e.target.value }))}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs outline-none focus:border-primary transition-colors" style={{ fontWeight: 600 }}>
                <option value="rating">Top Rated</option>
                <option value="experience">Most Experienced</option>
                <option value="fee">Lowest Fee</option>
              </select>
            </div>
          </div>

          {/* Results count */}
          <p className="mb-4 text-xs text-slate-400" style={{ fontWeight: 500 }}>
            {loading ? "Loading..." : `${filtered.length} professionals found`}
          </p>

          {/* Doctor cards */}
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1,2,3,4,5,6].map(i => <div key={i} className="card p-5 h-64 skeleton" />)}
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map(doc => (
                <div key={doc._id} className="card card-hover p-5 flex flex-col">
                  {/* Header */}
                  <div className="mb-3 flex items-start gap-3">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl gradient-brand text-xl text-white shadow-brand overflow-hidden">
                      {doc.photo ? (
                        <img src={doc.photo} alt={doc.name} className="h-full w-full object-cover" onError={e => { e.currentTarget.style.display = "none"; }} />
                      ) : (
                        <span className="text-lg" style={{ fontWeight: 800 }}>{doc.name.charAt(0)}</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 700 }}>{doc.name}</p>
                        {doc.isVerified && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                      </div>
                      <p className="text-xs text-slate-500 capitalize">{CATEGORY_LABEL[doc.category] || doc.category}</p>
                      <div className="mt-1 flex items-center gap-1">
                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                        <span className="text-xs text-slate-600" style={{ fontWeight: 700 }}>{doc.rating}</span>
                        <span className="text-xs text-slate-400">({doc.reviewCount})</span>
                      </div>
                    </div>
                  </div>

                  {/* Specializations */}
                  <div className="mb-3 flex flex-wrap gap-1">
                    {doc.specializations.slice(0, 3).map(s => (
                      <span key={s} className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] text-primary" style={{ fontWeight: 600 }}>{s}</span>
                    ))}
                  </div>

                  {/* Bio */}
                  <p className="mb-3 flex-1 text-xs leading-relaxed text-slate-500 line-clamp-2">{doc.bio}</p>

                  {/* Meta */}
                  <div className="mb-3 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="h-3 w-3" /> {doc.yearsOfExperience} years experience
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Globe className="h-3 w-3" /> {doc.languages.slice(0, 3).join(", ")}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      {doc.sessionModes.map(m => (
                        <span key={m} className="flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 capitalize">
                          {MODE_ICON[m]} {m}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Fee + CTA */}
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <div>
                      <p className="text-[10px] text-slate-400">Starting from</p>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 800 }}>₹{doc.sessionFees.thirtyMin}<span className="text-xs text-slate-400 font-normal">/30min</span></p>
                    </div>
                    <Link href={`/doctors/${doc._id}${isFollowUp ? "?followUp=true" : ""}`}>
                      <Button size="sm" className="h-8 rounded-xl px-4 text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                        View Profile
                      </Button>
                    </Link>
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
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 text-center">
            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Are you a mental health professional?</p>
            <p className="text-xs text-slate-500 mb-3">Join MindGuard Care and connect with patients who need your expertise.</p>
            <Link href="/doctors/register">
              <Button variant="outline" size="sm" className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>Register as a Therapist</Button>
            </Link>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
