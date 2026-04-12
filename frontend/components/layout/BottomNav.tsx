"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageSquare, BookOpen, Calendar, MoreHorizontal, X, Users, User } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { hapticLight } from "@/lib/haptic";
import { TOKEN_KEY, USER_KEY } from "@/lib/storage";

const NAV_ITEMS = [
  { href: "/dashboard",  icon: LayoutDashboard, label: "Home" },
  { href: "/chat",       icon: MessageSquare,   label: "Chat" },
  { href: "/journal",    icon: BookOpen,        label: "Journal" },
  { href: "/bookings",   icon: Calendar,        label: "Sessions" },
];

// Doctor-specific bottom nav items
const DOCTOR_NAV_ITEMS = [
  { href: "/doctor-dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/doctor-dashboard?tab=sessions", icon: Calendar, label: "Sessions" },
  { href: "/doctor-dashboard?tab=patients", icon: Users, label: "Patients" },
  { href: "/doctor-dashboard?tab=messages", icon: MessageSquare, label: "Messages" },
  { href: "/doctor-profile", icon: User, label: "Profile" },
];

const MORE_ITEMS = [
  { href: "/profile",    label: "My Profile",   emoji: "👤", desc: "Account & settings" },
  { href: "/care-path",  label: "Care Path",    emoji: "🧭", desc: "Your recommendation" },
  { href: "/programs",   label: "Programs",     emoji: "🌱", desc: "Recovery programs" },
  { href: "/progress",   label: "My Progress",  emoji: "📈", desc: "Charts & trends" },
  { href: "/assessment", label: "Assessment",   emoji: "🧠", desc: "PHQ-9 & GAD-7" },
  { href: "/vent",       label: "Vent Space",   emoji: "💭", desc: "Just say it" },
  { href: "/meditation", label: "Meditate",     emoji: "🧘", desc: "Pranayama & Yoga" },
  { href: "/groups",     label: "Groups",       emoji: "👥", desc: "Peer support" },
  { href: "/forum",      label: "Forum",        emoji: "💬", desc: "Community" },
  { href: "/doctors",    label: "Therapists",   emoji: "🩺", desc: "Book a session" },
  { href: "/upgrade",    label: "Upgrade",      emoji: "⚡", desc: "Plus & Care plans" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isDoctor, setIsDoctor] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);
  const startY = useRef(0);
  const currentY = useRef(0);

  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(USER_KEY);
      if (stored) {
        const u = JSON.parse(stored);
        setIsDoctor(u?.role === "doctor");
      }
    } catch { /* silent */ }
  }, []);

  // Close on route change
  useEffect(() => { setShowMore(false); }, [pathname]);

  // Touch swipe down to close
  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    currentY.current = e.touches[0].clientY;
    const diff = currentY.current - startY.current;
    if (diff > 0 && sheetRef.current) {
      sheetRef.current.style.transform = `translateY(${diff}px)`;
    }
  };
  const handleTouchEnd = () => {
    const diff = currentY.current - startY.current;
    if (diff > 80) {
      setShowMore(false);
    }
    if (sheetRef.current) sheetRef.current.style.transform = "";
  };

  if (!mounted) return null;

  const hideOn = [
    "/", "/login", "/onboarding", "/doctor-login", "/forgot-password",
    "/pricing", "/for-doctors", "/for-institutions", "/therapist", "/resources",
    "/developer",
  ];

  const token = localStorage.getItem(TOKEN_KEY);
  if (!token || hideOn.includes(pathname) || pathname.startsWith("/session/")) return null;

  const isActive = (href: string) => {
    const base = href.split("?")[0];
    return pathname === base || pathname.startsWith(base + "/");
  };

  // Doctor-specific bottom nav — no user features
  if (isDoctor) {
    return (
      <>
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xl lg:hidden safe-area-bottom">
          <div className="flex items-center justify-around px-2 py-1">
            {DOCTOR_NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link key={item.href} href={item.href}
                  onClick={() => hapticLight()}
                  className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2 transition-all active:scale-95 ${active ? "text-primary" : "text-slate-400"}`}>
                  <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : "stroke-2"}`} />
                  <span className="text-[10px]" style={{ fontWeight: active ? 700 : 500 }}>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
        <div className="h-16 lg:hidden" />
      </>
    );
  }

  return (
    <>
      {/* Bottom nav — mobile only */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xl lg:hidden safe-area-bottom">
        <div className="flex items-center justify-around px-2 py-1">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}
                onClick={() => hapticLight()}
                className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2 transition-all active:scale-95 ${active ? "text-primary" : "text-slate-400"}`}>
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : "stroke-2"}`} />
                <span className="text-[10px]" style={{ fontWeight: active ? 700 : 500 }}>{item.label}</span>
              </Link>
            );
          })}

          {/* More button */}
          <button onClick={() => { hapticLight(); setShowMore(o => !o); }}
            className={`flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-2 transition-all active:scale-95 ${showMore ? "text-primary" : "text-slate-400"}`}>
            <MoreHorizontal className="h-5 w-5 stroke-2" />
            <span className="text-[10px]" style={{ fontWeight: 500 }}>More</span>
          </button>
        </div>
      </nav>

      {/* Bottom sheet overlay */}
      {showMore && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          onClick={() => setShowMore(false)}
          style={{ background: "rgba(0,0,0,0.4)" }}
        />
      )}

      {/* Bottom sheet — swipeable */}
      <div
        ref={sheetRef}
        className={`fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl bg-white shadow-2xl lg:hidden transition-transform duration-300 ${showMore ? "translate-y-0" : "translate-y-full"}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Drag handle */}
        <div className="flex justify-center pt-3 pb-1">
          <div className="h-1 w-10 rounded-full bg-slate-200" />
        </div>

        <div className="px-4 pb-2 flex items-center justify-between">
          <p className="text-xs text-slate-500 uppercase tracking-wider" style={{ fontWeight: 600 }}>More</p>
          <button onClick={() => setShowMore(false)} className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 px-3 pb-6">
          {MORE_ITEMS.map(item => (
            <Link key={item.href} href={item.href}
              onClick={() => { hapticLight(); setShowMore(false); }}
              className={`flex flex-col items-center gap-1 rounded-2xl p-3 text-center transition-all active:scale-95 ${isActive(item.href) ? "bg-primary/8" : "hover:bg-slate-50"}`}>
              <span className="text-2xl">{item.emoji}</span>
              <span className="text-[10px] text-slate-700 leading-tight" style={{ fontWeight: 600 }}>{item.label}</span>
              <span className="text-[9px] text-slate-400 leading-tight hidden sm:block">{item.desc}</span>
            </Link>
          ))}
        </div>

        {/* Safe area spacer */}
        <div className="h-safe-bottom" />
      </div>

      {/* Spacer so content isn't hidden behind bottom nav on mobile */}
      <div className="h-16 lg:hidden" />
    </>
  );
}
