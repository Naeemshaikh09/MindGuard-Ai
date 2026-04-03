"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageSquare, BookOpen, Calendar, MoreHorizontal } from "lucide-react";
import { useState, useEffect } from "react";

const NAV_ITEMS = [
  { href: "/dashboard",  icon: LayoutDashboard, label: "Home" },
  { href: "/chat",       icon: MessageSquare,   label: "Chat" },
  { href: "/journal",    icon: BookOpen,        label: "Journal" },
  { href: "/bookings",   icon: Calendar,        label: "Sessions" },
];

const MORE_ITEMS = [
  { href: "/progress",   label: "My Progress",  emoji: "📈" },
  { href: "/assessment", label: "Assessment",   emoji: "🧠" },
  { href: "/vent",       label: "Vent Space",   emoji: "💭" },
  { href: "/meditation", label: "Meditate",     emoji: "🧘" },
  { href: "/groups",     label: "Groups",       emoji: "👥" },
  { href: "/forum",      label: "Forum",        emoji: "💬" },
  { href: "/doctors",    label: "Therapists",   emoji: "🩺" },
  { href: "/upgrade",    label: "Upgrade",      emoji: "⚡" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // Don't render until mounted — prevents SSR/client hydration mismatch
  if (!mounted) return null;

  const hideOn = [
    "/", "/login", "/onboarding", "/doctor-login", "/forgot-password",
    "/pricing", "/for-doctors", "/for-institutions", "/therapist", "/resources",
  ];

  const token = localStorage.getItem("mindguard_token");
  if (!token || hideOn.includes(pathname) || pathname.startsWith("/session/")) return null;

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {/* Bottom nav — mobile only */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-xl lg:hidden">
        <div className="flex items-center justify-around px-2 py-2">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}
                className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 transition-all ${active ? "text-primary" : "text-slate-400 hover:text-slate-600"}`}>
                <Icon className={`h-5 w-5 ${active ? "stroke-[2.5]" : "stroke-2"}`} />
                <span className="text-[10px]" style={{ fontWeight: active ? 700 : 500 }}>{item.label}</span>
              </Link>
            );
          })}

          {/* More button */}
          <button onClick={() => setShowMore(o => !o)}
            className={`flex flex-col items-center gap-0.5 rounded-xl px-3 py-2 transition-all ${showMore ? "text-primary" : "text-slate-400 hover:text-slate-600"}`}>
            <MoreHorizontal className="h-5 w-5 stroke-2" />
            <span className="text-[10px]" style={{ fontWeight: 500 }}>More</span>
          </button>
        </div>
      </nav>

      {/* More drawer */}
      {showMore && (
        <>
          <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setShowMore(false)} />
          <div className="fixed bottom-16 left-0 right-0 z-40 rounded-t-2xl border-t border-slate-200 bg-white p-4 lg:hidden shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs text-slate-500 uppercase tracking-wider" style={{ fontWeight: 600 }}>More</p>
              <button onClick={() => setShowMore(false)} className="text-slate-400 hover:text-slate-600 text-lg leading-none">×</button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {MORE_ITEMS.map(item => (
                <Link key={item.href} href={item.href} onClick={() => setShowMore(false)}
                  className={`flex flex-col items-center gap-1.5 rounded-xl p-3 text-center transition-all hover:bg-slate-50 ${isActive(item.href) ? "bg-primary/5" : ""}`}>
                  <span className="text-xl">{item.emoji}</span>
                  <span className="text-[10px] text-slate-600" style={{ fontWeight: 500 }}>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Spacer so content isn't hidden behind bottom nav on mobile */}
      <div className="h-16 lg:hidden" />
    </>
  );
}
