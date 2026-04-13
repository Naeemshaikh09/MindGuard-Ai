"use client";

import { useCallback, useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import api from "@/lib/api";
import { Heart, MessageCircle, Send, Search, ChevronDown, ChevronUp, Flag, Shield, PhoneCall } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { toast } from "@/lib/toast";

type Comment = { _id?: string; authorName: string; authorAvatar: string; content: string; createdAt: string };
type Post = {
  _id: string; authorName: string; authorAvatar: string; content: string;
  category: string; likeCount: number; comments: Comment[]; createdAt: string;
  moderationStatus?: string; userId?: string;
};

const CATEGORIES = ["all", "general", "stress", "anxiety", "depression", "motivation", "gratitude", "relationships"];

const CATEGORY_COLOR: Record<string, string> = {
  general: "bg-slate-100 text-slate-600",
  stress: "bg-amber-50 text-amber-700",
  anxiety: "bg-blue-50 text-blue-700",
  depression: "bg-indigo-50 text-indigo-700",
  motivation: "bg-emerald-50 text-emerald-700",
  gratitude: "bg-rose-50 text-rose-700",
  relationships: "bg-violet-50 text-violet-700",
};

// Comment section for a single post
function CommentSection({ post, onCommentAdded }: { post: Post; onCommentAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleComment = async () => {
    if (!commentText.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/forum/comment/${post._id}`, { content: commentText.trim() });
      setCommentText("");
      onCommentAdded();
    } catch { /* silent */ }
    finally { setSubmitting(false); }
  };

  return (
    <div className="mt-3 border-t border-slate-50 pt-3">
      <button onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-primary transition-colors">
        <MessageCircle className="h-3.5 w-3.5" />
        {post.comments?.length || 0} {post.comments?.length === 1 ? "comment" : "comments"}
        {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {open && (
        <div className="mt-3 space-y-3">
          {/* Existing comments */}
          {post.comments?.length > 0 && (
            <div className="space-y-2">
              {post.comments.map((c, i) => (
                <div key={c._id || i} className="flex items-start gap-2 rounded-xl bg-slate-50 p-3">
                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-xs overflow-hidden">
                    {c.authorAvatar && (c.authorAvatar.startsWith("http://") || c.authorAvatar.startsWith("https://")) ? (
                      <img src={c.authorAvatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      c.authorAvatar || "🦋"
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500 mb-0.5" style={{ fontWeight: 600 }}>{c.authorName}</p>
                    <p className="text-xs text-slate-700">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add comment */}
          <div className="flex gap-2">
            <input value={commentText} onChange={e => setCommentText(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleComment(); } }}
              placeholder="Add a supportive comment..."
              maxLength={500}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-primary transition-colors" />
            <button onClick={handleComment} disabled={submitting || !commentText.trim()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary text-white hover:opacity-90 disabled:opacity-40 transition-opacity">
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ForumPage() {
  const [content, setContent] = useState("");
  const [posts, setPosts] = useState<Post[]>([]);
  const [myPendingPosts, setMyPendingPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("all");
  const [postCategory, setPostCategory] = useState("general");
  const [search, setSearch] = useState("");
  const { t } = useLanguage();

  const loadPosts = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (category !== "all") params.set("category", category);
      if (search.trim()) params.set("search", search.trim());
      const res = await api.get(`/forum/posts?${params}`);
      setPosts(res.data.data.posts || []);
    } catch { /* silent */ }
  }, [category, search]);

  // Load author's own auto_hidden posts so they can see "under review" status
  const loadMyPendingPosts = useCallback(async () => {
    try {
      const res = await api.get("/forum/my-posts?status=auto_hidden");
      setMyPendingPosts(res.data.data?.posts || []);
    } catch { /* silent — endpoint may not exist yet */ }
  }, []);

  useEffect(() => {
    const t = setTimeout(loadPosts, search ? 400 : 0);
    return () => clearTimeout(t);
  }, [loadPosts]);

  useEffect(() => { loadMyPendingPosts(); }, [loadMyPendingPosts]);

  const handlePost = async () => {
    if (!content.trim()) return;
    setLoading(true);
    try {
      const res = await api.post("/forum/create", { content, category: postCategory });
      setContent("");
      // Show appropriate message based on moderation status
      const msg = res.data.message || "Post shared!";
      toast.success(msg);
      loadPosts();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to post.");
    }
    finally { setLoading(false); }
  };

  const handleLike = async (id: string) => {
    try {
      const res = await api.post(`/forum/like/${id}`);
      setPosts(prev => prev.map(p => p._id === id ? { ...p, likeCount: res.data.data.likeCount } : p));
    } catch { /* silent */ }
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            <div className="mb-5">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("forum.title")}</h1>
              <p className="text-xs text-slate-500">{t("forum.subtitle")}</p>
              <div className="mt-2 flex items-center gap-1.5 text-[10px] text-emerald-600" style={{ fontWeight: 600 }}>
                <Shield className="h-3 w-3" /> AI-moderated · Anonymous · Safe space
              </div>
            </div>

            {/* Safety Banner — per design spec §12, persistent at top */}
            <div className="mb-5 rounded-2xl border border-rose-100 bg-rose-50/60 p-4">
              <div className="flex items-center gap-2 mb-2">
                <PhoneCall className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <p className="text-xs text-rose-800" style={{ fontWeight: 700 }}>Crisis support available 24/7</p>
              </div>
              <div className="flex flex-wrap gap-3 text-[10px] text-rose-700">
                <a href="tel:9152987821" className="flex items-center gap-1 hover:underline" style={{ fontWeight: 600 }}>
                  iCall: 9152987821
                </a>
                <span className="text-rose-300">·</span>
                <a href="tel:18002662345" className="flex items-center gap-1 hover:underline" style={{ fontWeight: 600 }}>
                  Vandrevala: 1860-2662-345
                </a>
                <span className="text-rose-300">·</span>
                <a href="tel:112" className="flex items-center gap-1 hover:underline" style={{ fontWeight: 600 }}>
                  Emergency: 112
                </a>
                <span className="text-rose-300">·</span>
                <a href="/resources" className="hover:underline" style={{ fontWeight: 600 }}>View all helplines →</a>
              </div>
            </div>

            <div className="grid gap-5 lg:grid-cols-[1fr_1.5fr]">
              {/* Post composer */}
              <div className="space-y-4">
                <div className="card p-5">
                  <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>{t("forum.share")}</p>
                  <Textarea value={content} onChange={e => setContent(e.target.value)}
                    placeholder={t("forum.placeholder")}
                    className="mb-3 min-h-[120px] resize-none rounded-xl border-slate-200 bg-slate-50 text-sm focus:bg-white" />
                  {/* Category selector */}
                  <div className="mb-3">
                    <p className="text-[10px] text-slate-400 uppercase tracking-wide mb-2" style={{ fontWeight: 600 }}>Category</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORIES.filter(c => c !== "all").map(c => (
                        <button key={c} type="button"
                          onClick={() => setPostCategory(c)}
                          className={`rounded-full px-3 py-1 text-xs capitalize transition-all ${postCategory === c ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                          style={{ fontWeight: postCategory === c ? 700 : 500 }}>
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Button onClick={handlePost} disabled={loading || !content.trim()}
                    className="w-full h-9 rounded-xl text-xs gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                    <Send className="h-3.5 w-3.5" />
                    {loading ? t("forum.posting") : t("forum.post")}
                  </Button>
                </div>

                <div className="card p-4">
                  <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>{t("forum.guidelines")}</p>
                  <ul className="space-y-1 text-[10px] text-slate-500">
                    {["Be kind and supportive", "No personal attacks or hate speech", "No sharing of personal information", "Crisis? Use the helplines in Resources"].map(g => (
                      <li key={g} className="flex items-start gap-1.5">
                        <span className="mt-0.5 h-1 w-1 rounded-full bg-primary shrink-0" />{g}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Posts */}
              <div className="space-y-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input value={search} onChange={e => setSearch(e.target.value)}
                    placeholder={t("forum.search")}
                    className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-4 text-xs outline-none focus:border-primary transition-colors" />
                </div>

                {/* Category filter */}
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map(c => (
                    <button key={c} onClick={() => setCategory(c)}
                      className={`rounded-full px-3 py-1 text-xs capitalize transition-all ${category === c ? "bg-primary text-white" : "bg-white border border-slate-200 text-slate-600 hover:border-slate-300"}`}
                      style={{ fontWeight: category === c ? 700 : 500 }}>
                      {c}
                    </button>
                  ))}
                </div>

                {/* v2 arch: show author's own auto_hidden posts with "under review" message */}
                {myPendingPosts.length > 0 && (
                  <div className="space-y-2">
                    {myPendingPosts.map(post => (
                      <div key={post._id} className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 700 }}>⏳ Under Review</span>
                          <span className="text-[10px] text-amber-600">Your post is being reviewed by our team</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{post.content?.slice(0, 150)}{post.content?.length > 150 ? "..." : ""}</p>
                        <p className="text-[10px] text-amber-500 mt-2">If you're struggling, please reach out: iCall 9152987821 | Vandrevala 1860-2662-345 (24/7)</p>
                      </div>
                    ))}
                  </div>
                )}

                {posts.length === 0 ? (
                  <div className="card p-8 text-center">
                    <p className="text-sm text-slate-400">{search ? t("common.noData") : t("forum.noPost")}</p>
                  </div>
                ) : (
                  posts.map(post => (
                    <div key={post._id} className="card p-5">
                      <div className="mb-3 flex items-center gap-2.5">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-base overflow-hidden">
                          {post.authorAvatar && (post.authorAvatar.startsWith("http://") || post.authorAvatar.startsWith("https://")) ? (
                            <img src={post.authorAvatar} alt="" className="h-full w-full object-cover" />
                          ) : (
                            post.authorAvatar || "🦋"
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{post.authorName}</p>
                          <p className="text-[10px] text-slate-400">{new Date(post.createdAt).toLocaleDateString("en-IN")}</p>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] capitalize ${CATEGORY_COLOR[post.category] || CATEGORY_COLOR.general}`} style={{ fontWeight: 600 }}>{post.category}</span>
                        <button onClick={async () => {
                          try {
                            await api.post(`/forum/report/${post._id}`, { reason: "inappropriate_content" });
                            toast.success("Post reported. Our team will review it.");
                          } catch { toast.error("Failed to report."); }
                        }} className="text-slate-300 hover:text-red-400 transition-colors" title="Report post">
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-sm leading-relaxed text-slate-700 mb-3">{post.content}</p>

                      {/* Like button */}
                      <div className="flex items-center gap-4 border-b border-slate-50 pb-3">
                        <button onClick={() => handleLike(post._id)} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-rose-500 transition-colors">
                          <Heart className="h-3.5 w-3.5" /> {post.likeCount || 0} {post.likeCount === 1 ? "support" : "supports"}
                        </button>
                      </div>

                      {/* Comments */}
                      <CommentSection post={post} onCommentAdded={loadPosts} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
