"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, ChevronDown, LogOut, Settings, LayoutDashboard, Bell, Search, Shield, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import PageContainer from "./PageContainer";
import { logoutUser } from "@/lib/auth";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/hooks/useAuth";

const APP_LINKS = [
  { labelKey: "nav.dashboard", label: "Dashboard", href: "/dashboard" },
  { labelKey: "nav.chat",      label: "Chat",       href: "/chat" },
  { labelKey: "nav.journal",   label: "Journal",    href: "/journal" },
  { labelKey: "nav.assessment",label: "Assessment", href: "/assessment" },
  { labelKey: "nav.sessions",  label: "My Sessions",href: "/bookings" },
];

const MORE_LINKS = [
  { label: "Vent Space", href: "/vent", desc: "Just say it — no advice" },
  { label: "Student Mode", href: "/student", desc: "Exam stress & academic pressure" },
  { label: "Meditate", href: "/meditation", desc: "Pranayama & Yoga Nidra" },
  { label: "Groups", href: "/groups", desc: "Anonymous peer support" },
  { label: "Forum", href: "/forum", desc: "Community sharing" },
  { label: "Find Therapist", href: "/doctors", desc: "Verified mental health professionals" },
  { label: "My Progress", href: "/progress", desc: "Session history & trends" },
  { label: "Care Path", href: "/care-path", desc: "Your personalized support recommendation" },
  { label: "Recovery Programs", href: "/programs", desc: "Structured day-by-day wellness programs" },
  { label: "Upgrade", href: "/upgrade", desc: "Unlock Plus or Care plan" },
];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { language, setLanguage, t } = useLanguage();
  const { user, isAuthenticated, logout } = useAuth();

  const [mounted, setMounted] = useState(false);
  const hasToken = isAuthenticated;
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Fetch unread notification count when logged in
  useEffect(() => {
    if (!hasToken) return;
    import("@/lib/api").then(({ default: api }) => {
      api.get("/notifications").then(r => setUnreadCount(r.data.data.unreadCount || 0)).catch(() => {});
    });
  }, [pathname, hasToken]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = async () => {
    setLoggingOut(true);
    await logoutUser();
    logout();
    setMobileOpen(false);
    router.push("/");
  };

  const isActive = (href: string) => pathname === href;

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 ${
      scrolled
        ? "bg-white/98 backdrop-blur-2xl border-b border-slate-200/60 shadow-sm"
        : "bg-white/90 backdrop-blur-xl border-b border-slate-100/40"
    }`}>
      <PageContainer className="flex h-[72px] items-center justify-between gap-6">

        {/* Logo - Enhanced with trust badge */}
        <Link href="/" className="flex shrink-0 items-center gap-3 group">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl gradient-brand shadow-brand group-hover:shadow-lg transition-all duration-300">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/>
              <path d="M8 12s1.5-2 4-2 4 2 4 2"/>
              <path d="M9 9h.01M15 9h.01"/>
            </svg>
            {/* Trust indicator */}
            <div className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
              <Shield className="h-2.5 w-2.5 text-white" />
            </div>
          </div>
          <div className="hidden sm:block">
            <div className="flex items-center gap-1.5">
              <span className="text-base font-900 tracking-tight text-slate-900 group-hover:text-primary transition-colors" style={{ fontWeight: 900 }}>
                MindGuard
              </span>
              <span className="gradient-text text-base font-900" style={{ fontWeight: 900 }}>AI</span>
            </div>
            <p className="text-[10px] text-slate-400 -mt-0.5" style={{ fontWeight: 500 }}>DPDP Compliant</p>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {!hasToken ? (
            <>
              <Link href="/doctors" className={`px-3 py-1.5 rounded-lg text-sm font-500 transition-colors ${isActive("/doctors") ? "bg-accent text-accent-foreground" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`} style={{ fontWeight: 500 }}>
                Find Therapist
              </Link>
              <Link href="/pricing" className={`px-3 py-1.5 rounded-lg text-sm font-500 transition-colors ${isActive("/pricing") ? "bg-accent text-accent-foreground" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`} style={{ fontWeight: 500 }}>
                Pricing
              </Link>
              <Link href="/for-institutions" className={`px-3 py-1.5 rounded-lg text-sm font-500 transition-colors ${isActive("/for-institutions") ? "bg-accent text-accent-foreground" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`} style={{ fontWeight: 500 }}>
                For Orgs
              </Link>
              <Link href="/for-doctors" className={`px-3 py-1.5 rounded-lg text-sm font-500 transition-colors ${isActive("/for-doctors") ? "bg-accent text-accent-foreground" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`} style={{ fontWeight: 500 }}>
                For Doctors
              </Link>
              <Link href="/resources" className={`px-3 py-1.5 rounded-lg text-sm font-500 transition-colors ${isActive("/resources") ? "bg-accent text-accent-foreground" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"}`} style={{ fontWeight: 500 }}>
                Resources
              </Link>
            </>
          ) : (
            <>
              {/* Doctor-specific nav */}
              {user?.role === "doctor" ? (
                <>
                  {[
                    { href: "/doctor-dashboard", label: "Dashboard" },
                    { href: "/doctor-profile", label: "My Profile" },
                  ].map(l => (
                    <Link key={l.href} href={l.href}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${isActive(l.href) ? "bg-accent text-accent-foreground font-600" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-500"}`}
                      style={{ fontWeight: isActive(l.href) ? 600 : 500 }}>
                      {l.label}
                    </Link>
                  ))}
                </>
              ) : (
                <>
              {APP_LINKS.map(l => (
                <Link key={l.href} href={l.href}
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${isActive(l.href) ? "bg-accent text-accent-foreground font-600" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-500"}`}
                  style={{ fontWeight: isActive(l.href) ? 600 : 500 }}>
                  {t(l.labelKey)}
                </Link>
              ))}

              {/* More dropdown */}
              <div className="relative">
                <button
                  onClick={() => setMoreOpen(o => !o)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                  style={{ fontWeight: 500 }}
                >
                  More <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreOpen ? "rotate-180" : ""}`} />
                </button>
                {moreOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setMoreOpen(false)} />
                    <div className="absolute left-0 top-full mt-1.5 z-20 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-200/50">
                      {MORE_LINKS.map(l => (
                        <Link key={l.href} href={l.href} onClick={() => setMoreOpen(false)}
                          className="flex flex-col gap-0.5 rounded-lg px-3 py-2.5 hover:bg-slate-50 transition-colors">
                          <span className="text-sm font-600 text-slate-900" style={{ fontWeight: 600 }}>{l.label}</span>
                          <span className="text-xs text-slate-500">{l.desc}</span>
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </>
              )}
            </>
          )}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Language */}
          <select
            value={language}
            onChange={e => setLanguage(e.target.value as "en" | "hi" | "mr")}
            className="hidden sm:block h-8 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-600 text-slate-600 outline-none cursor-pointer hover:bg-white transition-colors"
            style={{ fontWeight: 600 }}
          >
            <option value="en">EN</option>
            <option value="hi">हि</option>
            <option value="mr">म</option>
          </select>

          {!mounted ? (
            <div className="h-8 w-20 skeleton" />
          ) : hasToken ? (
            <div className="flex items-center gap-2">
              <Link href={user?.role === "doctor" ? "/doctor-profile" : "/profile"}>
                <Button variant="ghost" size="sm" className="h-8 gap-1.5 rounded-lg px-3 text-xs font-600 hidden sm:flex items-center" style={{ fontWeight: 600 }}>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 overflow-hidden text-sm">
                    {user?.avatar && (user.avatar.startsWith("http://") || user.avatar.startsWith("https://")) ? (
                      <img src={user.avatar} alt="" className="h-full w-full object-cover" />
                    ) : (
                      user?.avatar || "🦋"
                    )}
                  </span>
                  <span className="max-w-[80px] truncate">{user?.displayName || "Profile"}</span>
                </Button>
              </Link>
              <Link href={user?.role === "doctor" ? "/doctor-dashboard" : "/dashboard"}>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg hidden sm:flex" aria-label="Dashboard">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Link href="/notifications">
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg relative" aria-label="Notifications">
                  <Bell className="h-3.5 w-3.5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] text-white" style={{ fontWeight: 800 }}>
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Button>
              </Link>
              {user?.role !== "doctor" && (
                <Link href="/search">
                  <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" aria-label="Search">
                    <Search className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              )}
              <Link href={user?.role === "doctor" ? "/doctor-profile" : "/profile"}>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" aria-label="Settings">
                  <Settings className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="logout-button"
                disabled={loggingOut}
                className="h-8 gap-1.5 rounded-lg px-3 text-xs font-600 text-slate-600 hover:text-red-600 hover:bg-red-50 hidden sm:flex" style={{ fontWeight: 600 }}>
                <LogOut className={`h-3.5 w-3.5 ${loggingOut ? "animate-spin" : ""}`} />
                {loggingOut ? "Signing out..." : t("nav.logout")}
              </Button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/doctor-login">
                <Button variant="ghost" size="sm" className="h-8 rounded-lg px-4 text-xs font-600 text-slate-600" style={{ fontWeight: 600 }}>
                  Doctor Login
                </Button>
              </Link>
              <Link href="/login">
                <Button variant="ghost" size="sm" className="h-8 rounded-lg px-4 text-xs font-600 text-slate-700" style={{ fontWeight: 600 }}>
                  {t("nav.login")}
                </Button>
              </Link>
              <Link href="/onboarding">
                <Button size="sm" className="h-8 rounded-lg px-4 text-xs font-700 gradient-brand border-0 shadow-brand hover:opacity-90 transition-opacity" style={{ fontWeight: 700 }}>
                  {t("nav.getStarted")}
                </Button>
              </Link>
            </div>
          )}

          {/* Mobile toggle */}
          <button
            onClick={() => setMobileOpen(o => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </PageContainer>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white lg:hidden">
          <div className="px-4 py-3 space-y-1">
            {hasToken ? (
              <>
                {[...APP_LINKS, ...MORE_LINKS].map(l => (
                  <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)}
                    className={`flex items-center rounded-lg px-3 py-2.5 text-sm transition-colors ${isActive(l.href) ? "bg-accent text-accent-foreground font-600" : "text-slate-700 hover:bg-slate-50 font-500"}`}
                    style={{ fontWeight: isActive(l.href) ? 600 : 500 }}>
                    {"labelKey" in l ? t(l.labelKey) : l.label}
                  </Link>
                ))}
                <div className="pt-2 border-t border-slate-100 flex gap-2">
                  <Link href="/profile" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full h-9 text-xs font-600" style={{ fontWeight: 600 }}>Profile</Button>
                  </Link>
                  <Button variant="outline" size="sm" onClick={handleLogout} disabled={loggingOut} className="flex-1 h-9 text-xs font-600 text-red-600 border-red-200 hover:bg-red-50" style={{ fontWeight: 600 }}>
                    {loggingOut ? "Signing out..." : "Logout"}
                  </Button>
                </div>
              </>
            ) : (
              <>
                <Link href="/therapist" onClick={() => setMobileOpen(false)} className="flex rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 font-500" style={{ fontWeight: 500 }}>Therapist</Link>
                <Link href="/pricing" onClick={() => setMobileOpen(false)} className="flex rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 font-500" style={{ fontWeight: 500 }}>Pricing</Link>
                <Link href="/resources" onClick={() => setMobileOpen(false)} className="flex rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 font-500" style={{ fontWeight: 500 }}>Resources</Link>
                <div className="pt-2 border-t border-slate-100 flex gap-2">
                  <Link href="/login" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" size="sm" className="w-full h-9 text-xs font-600" style={{ fontWeight: 600 }}>Sign In</Button>
                  </Link>
                  <Link href="/onboarding" className="flex-1" onClick={() => setMobileOpen(false)}>
                    <Button size="sm" className="w-full h-9 text-xs font-700 gradient-brand border-0" style={{ fontWeight: 700 }}>Get Started</Button>
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
