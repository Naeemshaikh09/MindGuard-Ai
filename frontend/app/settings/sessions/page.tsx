"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  Monitor, Smartphone, Tablet, MapPin, Clock, Shield,
  AlertCircle, LogOut, Trash2, ChevronLeft
} from "lucide-react";
import Link from "next/link";

interface Session {
  id: string;
  device: {
    type: string;
    os: string;
    browser: string;
    userAgent: string;
  };
  location: {
    ip: string;
    city: string;
    country: string;
  };
  createdAt: string;
  lastActivityAt: string;
  isCurrent: boolean;
}

const DEVICE_ICONS: Record<string, React.ReactNode> = {
  desktop: <Monitor className="h-5 w-5" />,
  mobile: <Smartphone className="h-5 w-5" />,
  tablet: <Tablet className="h-5 w-5" />,
};

export default function SessionsPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const loadSessions = async () => {
    try {
      const res = await api.get("/auth/sessions");
      setSessions(res.data.data.sessions || []);
    } catch (err) {
      toast.error("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const revokeSession = async (sessionId: string) => {
    if (!confirm("Revoke this session? You'll be logged out on that device.")) return;
    
    setRevoking(sessionId);
    try {
      await api.delete(`/auth/sessions/${sessionId}`);
      toast.success("Session revoked successfully");
      setSessions(sessions.filter(s => s.id !== sessionId));
    } catch (err) {
      toast.error("Failed to revoke session");
    } finally {
      setRevoking(null);
    }
  };

  const revokeAllSessions = async () => {
    if (!confirm("Logout from all other devices? You'll stay logged in on this device.")) return;
    
    setRevokingAll(true);
    try {
      const res = await api.delete("/auth/sessions");
      const count = res.data.data.revokedCount || 0;
      toast.success(`Logged out from ${count} other device(s)`);
      // Reload sessions to show only current
      await loadSessions();
    } catch (err) {
      toast.error("Failed to logout from all devices");
    } finally {
      setRevokingAll(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
    
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
    });
  };

  if (loading) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-slate-50/50">
          <Navbar />
          <PageContainer>
            <div className="py-8 space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="card h-32 skeleton" />
              ))}
            </div>
          </PageContainer>
        </main>
      </AuthGuard>
    );
  }

  const otherSessions = sessions.filter(s => !s.isCurrent);

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-20">
        <Navbar />
        <PageContainer>
          <div className="py-6">
            {/* Header */}
            <div className="mb-6">
              <Link href="/profile">
                <button className="mb-3 flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 transition-colors">
                  <ChevronLeft className="h-4 w-4" />
                  Back to Profile
                </button>
              </Link>
              <div className="flex items-center gap-3 mb-2">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10">
                  <Shield className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                    Active Sessions
                  </h1>
                  <p className="text-xs text-slate-500">
                    Manage devices where you're logged in
                  </p>
                </div>
              </div>
            </div>

            {/* Security Notice */}
            <div className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-blue-900 mb-1" style={{ fontWeight: 600 }}>
                    Security Tip
                  </p>
                  <p className="text-xs text-blue-700 leading-relaxed">
                    If you see a session you don't recognize, revoke it immediately and change your password.
                    We track device info and location to help you identify suspicious activity.
                  </p>
                </div>
              </div>
            </div>

            {/* Current Session */}
            <div className="mb-6">
              <h2 className="text-sm text-slate-700 mb-3" style={{ fontWeight: 700 }}>
                Current Session
              </h2>
              {sessions.filter(s => s.isCurrent).map(session => (
                <div key={session.id} className="card p-5 border-2 border-primary/20">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      {DEVICE_ICONS[session.device.type] || <Monitor className="h-5 w-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                          {session.device.os} • {session.device.browser}
                        </p>
                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] text-primary" style={{ fontWeight: 700 }}>
                          THIS DEVICE
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {session.location.ip}
                          {session.location.city !== "Unknown" && ` • ${session.location.city}`}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Active {formatDate(session.lastActivityAt)}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1 truncate">
                        {session.device.userAgent}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Other Sessions */}
            {otherSessions.length > 0 && (
              <div className="mb-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm text-slate-700" style={{ fontWeight: 700 }}>
                    Other Sessions ({otherSessions.length})
                  </h2>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={revokeAllSessions}
                    disabled={revokingAll}
                    className="h-8 rounded-xl text-xs border-red-200 text-red-600 hover:bg-red-50"
                    style={{ fontWeight: 600 }}
                  >
                    <LogOut className="h-3 w-3 mr-1" />
                    {revokingAll ? "Logging out..." : "Logout All"}
                  </Button>
                </div>
                <div className="space-y-3">
                  {otherSessions.map(session => (
                    <div key={session.id} className="card p-5">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                          {DEVICE_ICONS[session.device.type] || <Monitor className="h-5 w-5" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                            {session.device.os} • {session.device.browser}
                          </p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 mb-2">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {session.location.ip}
                              {session.location.city !== "Unknown" && ` • ${session.location.city}`}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Active {formatDate(session.lastActivityAt)}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate">
                            {session.device.userAgent}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => revokeSession(session.id)}
                          disabled={revoking === session.id}
                          className="h-8 rounded-xl text-xs border-slate-200 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          style={{ fontWeight: 600 }}
                        >
                          <Trash2 className="h-3 w-3 mr-1" />
                          {revoking === session.id ? "Revoking..." : "Revoke"}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* No Other Sessions */}
            {otherSessions.length === 0 && (
              <div className="card p-8 text-center">
                <div className="flex justify-center mb-3">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50">
                    <Shield className="h-8 w-8 text-emerald-600" />
                  </div>
                </div>
                <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                  All Secure!
                </p>
                <p className="text-xs text-slate-500">
                  You're only logged in on this device.
                </p>
              </div>
            )}

            {/* Info Card */}
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>
                About Session Management
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600">
                <li className="flex gap-2">
                  <span className="text-slate-400">•</span>
                  <span>Sessions expire after 30 days of inactivity</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-400">•</span>
                  <span>Revoking a session logs you out on that device</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-400">•</span>
                  <span>Location is approximate based on IP address</span>
                </li>
                <li className="flex gap-2">
                  <span className="text-slate-400">•</span>
                  <span>We never store your exact location or GPS data</span>
                </li>
              </ul>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
