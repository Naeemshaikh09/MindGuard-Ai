"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import api from "@/lib/api";
import Link from "next/link";
import { Search, BookOpen, MessageSquare, Stethoscope, Users } from "lucide-react";

type Result = { type: "journal" | "forum" | "doctor"; _id: string; title?: string; content?: string; name?: string; category?: string; createdAt?: string };

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(false);

  const search = useCallback(async (q: string) => {
    if (!q.trim() || q.length < 2) { setResults([]); return; }
    setLoading(true);
    try {
      const [journalRes, forumRes, doctorRes, chatRes] = await Promise.allSettled([
        api.get(`/journal/my?search=${encodeURIComponent(q)}`),
        api.get(`/forum/posts?search=${encodeURIComponent(q)}`),
        api.get(`/doctors?search=${encodeURIComponent(q)}&limit=5`),
        api.get(`/chat/search?q=${encodeURIComponent(q)}`),
      ]);

      const combined: Result[] = [];
      if (journalRes.status === "fulfilled") {
        (journalRes.value.data.data.entries || []).slice(0, 5).forEach((e: any) =>
          combined.push({ type: "journal", _id: e._id, title: e.title, content: e.content, createdAt: e.createdAt })
        );
      }
      if (forumRes.status === "fulfilled") {
        (forumRes.value.data.data.posts || []).slice(0, 5).forEach((p: any) =>
          combined.push({ type: "forum", _id: p._id, content: p.content, createdAt: p.createdAt })
        );
      }
      if (doctorRes.status === "fulfilled") {
        (doctorRes.value.data.data.doctors || []).slice(0, 5).forEach((d: any) =>
          combined.push({ type: "doctor", _id: d._id, name: d.name, category: d.category })
        );
      }
      if (chatRes.status === "fulfilled") {
        (chatRes.value.data.data.messages || []).slice(0, 3).forEach((m: any) =>
          combined.push({ type: "chat" as any, _id: m._id, content: m.content, createdAt: m.createdAt })
        );
      }
      setResults(combined);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => search(query), 400);
    return () => clearTimeout(t);
  }, [query, search]);

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    router.push(`/search?q=${encodeURIComponent(query)}`);
  };

  const TYPE_ICON: Record<string, React.ReactNode> = {
    journal: <BookOpen className="h-4 w-4 text-indigo-500" />,
    forum:   <Users className="h-4 w-4 text-amber-500" />,
    doctor:  <Stethoscope className="h-4 w-4 text-emerald-500" />,
    chat:    <MessageSquare className="h-4 w-4 text-violet-500" />,
  };

  const TYPE_LABEL: Record<string, string> = { journal: "Journal", forum: "Forum", doctor: "Therapist", chat: "Chat" };

  const getHref = (r: Result) => {
    if (r.type === "doctor") return `/doctors/${r._id}`;
    if (r.type === "forum") return `/forum`;
    if ((r.type as string) === "chat") return `/chat`;
    return `/journal`;
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-2xl mx-auto">
            <h1 className="text-lg text-slate-900 mb-5" style={{ fontWeight: 800 }}>Search</h1>

            <form onSubmit={handleSubmit} className="relative mb-6">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search journals, forum posts, therapists..."
                autoFocus
                maxLength={100}
                className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-4 text-sm outline-none focus:border-primary shadow-sm transition-colors"
              />
            </form>

            {/* Search tips */}
            {!query && (
              <div className="mb-4 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3">
                <p className="text-xs text-slate-500">Try searching for: <span className="text-primary cursor-pointer hover:underline" onClick={() => setQuery("anxiety")} style={{ fontWeight: 600 }}>anxiety</span>, <span className="text-primary cursor-pointer hover:underline" onClick={() => setQuery("Dr. Priya")} style={{ fontWeight: 600 }}>Dr. Priya</span>, or <span className="text-primary cursor-pointer hover:underline" onClick={() => setQuery("stress")} style={{ fontWeight: 600 }}>stress</span></p>
              </div>
            )}

            {loading ? (
              <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card h-16 skeleton" />)}</div>
            ) : query.length >= 2 && results.length === 0 ? (
              <div className="card p-10 text-center">
                <Search className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                <p className="text-sm text-slate-400">No results for &ldquo;{query}&rdquo;</p>
                <p className="text-xs text-slate-400 mt-1">Try different keywords or check spelling.</p>
              </div>
            ) : results.length > 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-400 mb-3">{results.length} results for &ldquo;{query}&rdquo;</p>
                {results.map((r, i) => (
                  <Link key={`${r.type}_${r._id}_${i}`} href={getHref(r)}>
                    <div className="card card-hover p-4 flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 border border-slate-100">
                        {TYPE_ICON[r.type]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>{TYPE_LABEL[r.type]}</span>
                        </div>
                        <p className="text-sm text-slate-900 truncate" style={{ fontWeight: 600 }}>
                          {r.name || r.title || r.content?.slice(0, 80) || "Untitled"}
                        </p>
                        {r.category && <p className="text-xs text-slate-400 capitalize">{r.category.replace("_", " ")}</p>}
                        {r.content && r.type !== "doctor" && (
                          <p className="text-xs text-slate-500 line-clamp-1 mt-0.5">{r.content.slice(0, 100)}</p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 uppercase tracking-wide" style={{ fontWeight: 600 }}>Quick links</p>
                {[
                  { href: "/journal", icon: <BookOpen className="h-4 w-4 text-indigo-500" />, label: "My Journal", desc: "Browse your journal entries" },
                  { href: "/forum", icon: <Users className="h-4 w-4 text-amber-500" />, label: "Community Forum", desc: "Browse community posts" },
                  { href: "/doctors", icon: <Stethoscope className="h-4 w-4 text-emerald-500" />, label: "Find Therapists", desc: "Search verified therapists" },
                  { href: "/chat", icon: <MessageSquare className="h-4 w-4 text-violet-500" />, label: "AI Chat", desc: "Talk to MindGuard AI" },
                ].map(item => (
                  <Link key={item.href} href={item.href}>
                    <div className="card card-hover p-4 flex items-center gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 border border-slate-100">
                        {item.icon}
                      </div>
                      <div>
                        <p className="text-sm text-slate-900" style={{ fontWeight: 600 }}>{item.label}</p>
                        <p className="text-xs text-slate-400">{item.desc}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>}>
      <SearchContent />
    </Suspense>
  );
}
