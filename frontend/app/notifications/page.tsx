"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import {
  Bell, CheckCircle2, Calendar, Brain, TrendingUp,
  MessageSquare, AlertTriangle, Sparkles
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { timeAgo } from "@/lib/timeAgo";

type Notification = {
  _id: string; type: string; title: string; message: string;
  isRead: boolean; link?: string; createdAt: string;
};

const TYPE_ICON: Record<string, React.ReactNode> = {
  booking_confirmed:   <Calendar className="h-4 w-4 text-emerald-500" />,
  session_reminder:    <Bell className="h-4 w-4 text-blue-500" />,
  session_summary:     <Brain className="h-4 w-4 text-violet-500" />,
  ai_checkin:          <MessageSquare className="h-4 w-4 text-primary" />,
  follow_up_reminder:  <TrendingUp className="h-4 w-4 text-amber-500" />,
  weekly_report:       <Sparkles className="h-4 w-4 text-indigo-500" />,
  // Doctor-specific
  new_booking:         <Calendar className="h-4 w-4 text-emerald-500" />,
  booking_cancelled:   <AlertTriangle className="h-4 w-4 text-red-500" />,
  payout_processed:    <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
  verification_update: <CheckCircle2 className="h-4 w-4 text-blue-500" />,
  patient_message:     <MessageSquare className="h-4 w-4 text-violet-500" />,
  system:              <AlertTriangle className="h-4 w-4 text-slate-400" />,
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const { t } = useLanguage();

  const load = async () => {
    try {
      const res = await api.get("/notifications");
      setNotifications(res.data.data.notifications || []);
      setUnreadCount(res.data.data.unreadCount || 0);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const markAllRead = async () => {
    try {
      await api.put("/notifications/read-all");
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch { /* silent */ }
  };

  const markRead = async (id: string) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch { /* silent */ }
  };

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-xl mx-auto">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("notif.title")}</h1>
                {unreadCount > 0 && (
                  <p className="text-xs text-slate-500">{unreadCount} unread</p>
                )}
              </div>
              {unreadCount > 0 && (
                <Button variant="outline" size="sm" onClick={markAllRead}
                  className="h-8 rounded-xl text-xs border-slate-200" style={{ fontWeight: 600 }}>
                  <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> {t("notif.markRead")}
                </Button>
              )}
            </div>

            {loading ? (
              <div className="space-y-3">{[1,2,3,4].map(i => <div key={i} className="card h-16 skeleton" />)}</div>
            ) : notifications.length === 0 ? (
              <div className="card p-12 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
                  <Bell className="h-8 w-8 text-slate-300" />
                </div>
                <p className="text-sm text-slate-700 mb-1" style={{ fontWeight: 700 }}>{t("notif.empty")}</p>
                <p className="text-xs text-slate-400 mb-5">Booking confirmations, session summaries, and AI check-ins will appear here.</p>
                <div className="flex flex-col gap-2 items-center">
                  <a href="/chat" className="text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>Start a chat →</a>
                  <a href="/assessment" className="text-xs text-slate-400 hover:text-slate-600">Take an assessment</a>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {notifications.map(n => (
                  <div key={n._id}
                    className={`card p-4 transition-all cursor-pointer ${!n.isRead ? "border-primary/20 bg-primary/5" : ""}`}
                    onClick={() => !n.isRead && markRead(n._id)}>
                    <div className="flex items-start gap-3">
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${!n.isRead ? "bg-primary/10" : "bg-slate-100"}`}>
                        {TYPE_ICON[n.type] || TYPE_ICON.system}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className="text-xs text-slate-900 truncate" style={{ fontWeight: n.isRead ? 600 : 700 }}>{n.title}</p>
                          {!n.isRead && <span className="h-2 w-2 rounded-full bg-primary shrink-0" />}
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">{n.message}</p>
                        <p className="text-[10px] text-slate-400 mt-1">{timeAgo(n.createdAt)}</p>
                      </div>
                      {n.link && /^\/[a-zA-Z0-9/_?=&%-]*$/.test(n.link) && (
                        <Link href={n.link} className="shrink-0 text-xs text-primary hover:underline" style={{ fontWeight: 600 }}>
                          View →
                        </Link>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
