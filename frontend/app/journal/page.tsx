"use client";

import { useCallback, useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import JournalEditor from "@/components/journal/JournalEditor";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import { Search, BookOpen, Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

type Entry = { _id: string; title: string; content: string; createdAt: string; aiAnalysis?: { dominantEmotion: string } };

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

            {tab === "write" ? (
              <JournalEditor onSaved={() => { setTab("history"); loadEntries(); }} />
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
      </main>
    </AuthGuard>
  );
}
