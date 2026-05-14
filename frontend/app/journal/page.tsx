"use client";

import { useCallback, useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import dynamic from "next/dynamic";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import { Search, BookOpen, Sparkles, Download } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

// Dynamic imports — tiptap and heavy editor deps must not be statically bundled
const JournalEditor = dynamic(() => import("@/components/journal/JournalEditor"), {
  ssr: false,
  loading: () => (
    <div className="card p-5 animate-pulse space-y-3">
      <div className="h-4 bg-slate-200 rounded w-1/3" />
      <div className="h-3 bg-slate-200 rounded w-2/3" />
      <div className="h-40 bg-slate-100 rounded-xl border border-slate-200" />
      <div className="h-9 bg-slate-200 rounded-xl w-24 ml-auto" />
    </div>
  ),
});

const JournalUsageLimits = dynamic(() => import("@/components/journal/JournalUsageLimits"), {
  ssr: false,
  loading: () => <div className="h-16 bg-slate-100 rounded-xl animate-pulse" />,
});

const ExportOptions = dynamic(() => import("@/components/journal/ExportOptions"), {
  ssr: false,
  loading: () => <div className="h-48 bg-slate-100 rounded-xl animate-pulse" />,
});

type Entry = { _id: string; title: string; content: string; createdAt: string; aiAnalysis?: { dominantEmotion: string } };

interface UsageStats {
  plan: string;
  monthlyUsed: number;
  monthlyLimit: number;
  totalEntries: number;
  canCreate: boolean;
  upgradeRequired: boolean;
}

const EMOTION_COLOR: Record<string, string> = {
  joy: "bg-amber-50 text-amber-700 border-amber-200",
  sadness: "bg-sky-50 text-sky-700 border-sky-200",
  anger: "bg-red-50 text-red-700 border-red-200",
  fear: "bg-violet-50 text-violet-700 border-violet-200",
  neutral: "bg-slate-50 text-slate-600 border-slate-200",
  surprise: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export default function JournalPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"write" | "history">("write");
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null);
  const [showExportModal, setShowExportModal] = useState(false);
  const { t } = useLanguage();

  const loadEntries = useCallback(async () => {
    setLoading(true);
    try {
      const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
      const res = await api.get(`/journal/my${params}`);
      setEntries(res.data.data.entries || []);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [search]);

  const handleUsageUpdate = (stats: UsageStats) => {
    setUsageStats(stats);
  };

  const handleEntrySaved = () => {
    setTab("history");
    loadEntries();
    // Refresh usage stats after creating an entry
    if (usageStats?.plan === 'free') {
      // Small delay to allow backend to update
      setTimeout(() => {
        // This will trigger a refresh of the usage limits component
        window.dispatchEvent(new CustomEvent('journal-entry-created'));
      }, 500);
    }
  };

  useEffect(() => {
    if (tab === "history") {
      const t = setTimeout(loadEntries, search ? 400 : 0);
      return () => clearTimeout(t);
    }
  }, [tab, loadEntries]);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("journal.title")}</h1>
                <p className="text-xs text-slate-500">Write freely. AI analyzes your emotions gently.</p>
              </div>
              <div className="flex items-center gap-2">
                {/* Export Button */}
                {entries.length > 0 && tab === "history" && (
                  <button
                    onClick={() => setShowExportModal(true)}
                    className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    Export
                  </button>
                )}
                
                {/* Tab Buttons */}
                <div className="flex gap-2">
                  {(["write", "history"] as const).map(t => (
                    <button key={t} onClick={() => setTab(t)}
                      className={`rounded-full px-4 py-1.5 text-xs capitalize transition-all ${tab === t ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                      style={{ fontWeight: tab === t ? 700 : 500 }}>
                      {t === "write" ? "✍️ Write" : "📚 History"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Usage Limits - Show for free plan users */}
            {usageStats?.plan === 'free' && (
              <div className="mb-6">
                <JournalUsageLimits onUsageUpdate={handleUsageUpdate} />
              </div>
            )}

            {tab === "write" ? (
              <div className="space-y-6">
                {/* Usage limits for write tab */}
                {!usageStats && (
                  <JournalUsageLimits onUsageUpdate={handleUsageUpdate} />
                )}
                
                {/* Show editor only if user can create entries */}
                {usageStats?.canCreate !== false ? (
                  <JournalEditor onSaved={handleEntrySaved} />
                ) : (
                  <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-100">
                      <BookOpen className="h-8 w-8 text-red-400" />
                    </div>
                    <h3 className="text-lg font-bold text-red-900 mb-2">Monthly Limit Reached</h3>
                    <p className="text-sm text-red-700 mb-4">
                      You've used all 5 journal entries for this month. Upgrade to Plus for unlimited entries.
                    </p>
                    <button
                      onClick={() => window.location.href = '/upgrade'}
                      className="rounded-xl gradient-brand px-6 py-2 text-sm font-bold text-white hover:opacity-90 transition-opacity"
                    >
                      Upgrade to Plus
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder={t("journal.search")}
                    maxLength={100}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 text-sm outline-none focus:border-primary transition-colors" />
                </div>

                {loading ? (
                  <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-20 skeleton" />)}</div>
                ) : entries.length === 0 ? (
                  <div className="card p-10 text-center">
                    <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                      <BookOpen className="h-8 w-8 text-slate-300" />
                    </div>
                    <p className="text-sm text-slate-700 mb-1" style={{ fontWeight: 700 }}>{search ? t("common.noData") : "No journal entries yet"}</p>
                    <p className="text-xs text-slate-400 mb-5">
                      {search ? "Try different keywords." : "Writing regularly helps you understand your emotions and track your mental health journey."}
                    </p>
                    {!search && (
                      <button onClick={() => setTab("write")} className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
                        Write your first entry →
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {entries.map(entry => (
                      <div key={entry._id} className="card p-5">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{entry.title || "Reflection Entry"}</p>
                          <div className="flex items-center gap-2 shrink-0">
                            {entry.aiAnalysis?.dominantEmotion && (
                              <span className={`rounded-full border px-2 py-0.5 text-[10px] capitalize ${EMOTION_COLOR[entry.aiAnalysis.dominantEmotion] || EMOTION_COLOR.neutral}`} style={{ fontWeight: 600 }}>
                                <Sparkles className="inline h-2.5 w-2.5 mr-0.5" />
                                {entry.aiAnalysis.dominantEmotion}
                              </span>
                            )}
                            <span className="text-[10px] text-slate-400">
                              {new Date(entry.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed line-clamp-3">{entry.content}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </PageContainer>

        {/* Export Modal */}
        {showExportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
              <ExportOptions onClose={() => setShowExportModal(false)} />
            </div>
          </div>
        )}
      </main>
    </AuthGuard>
  );
}
