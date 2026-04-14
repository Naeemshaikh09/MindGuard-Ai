"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, MessageSquare, BookOpen, Calendar, MoreHorizontal, X, Users, User, Sparkles } from "lucide-react";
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
  { href: "/profile",    label: "My Profile",   emoji: "👤", desc: "Account & settings", category: "Personal" },
  { href: "/care-path",  label: "Care Path",    emoji: "🧭", desc: "Your recommendation", category: "Wellness" },
  { href: "/programs",   label: "Programs",     emoji: "🌱", desc: "Recovery programs", category: "Wellness" },
  { href: "/progress",   label: "My Progress",  emoji: "📈", desc: "Charts & trends", category: "Wellness" },
  { href: "/assessment", label: "Assessment",   emoji: "🧠", desc: "PHQ-9 & GAD-7", category: "Wellness" },
  { href: "/vent",       label: "Vent Space",   emoji: "💭", desc: "Just say it", category: "Support" },
  { href: "/meditation", label: "Meditate",     emoji: "🧘", desc: "Pranayama & Yoga", category: "Support" },
  { href: "/groups",     label: "Groups",       emoji: "👥", desc: "Peer support", category: "Support" },
  { href: "/forum",      label: "Forum",        emoji: "💬", desc: "Community", category: "Support" },
  { href: "/doctors",    label: "Therapists",   emoji: "🩺", desc: "Book a session", category: "Professional" },
  { href: "/upgrade",    label: "Upgrade",      emoji: "⚡", desc: "Plus & Care plans", category: "Professional" },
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
      sheetRef.current.style.transform = `translateY(${Math.min(diff, 100)}px)`;
      sheetRef.current.style.opacity = `${Math.max(0.5, 1 - diff / 200)}`;
    }
  };
  const handleTouchEnd = () => {
    const diff = currentY.current - startY.current;
    if (diff > 80) {
      setShowMore(false);
    }
    if (sheetRef.current) {
      sheetRef.current.style.transform = "";
      sheetRef.current.style.opacity = "";
    }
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
        <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-slate-200/60 bg-white/95 backdrop-blur-2xl lg:hidden safe-area-bottom shadow-xl">
          <div className="flex items-center justify-around px-3 py-2">
            {DOCTOR_NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link key={item.href} href={item.href}
                  onClick={() => hapticLight()}
                  className={`group relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-4 py-3 transition-all duration-300 active:scale-95 ${
                    active 
                      ? "bg-gradient-to-br from-primary/10 to-purple-500/10 text-primary" 
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                  }`}>
                  
                  {/* Active pill background */}
                  {active && (
                    <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-purple-500/5 border border-primary/20" />
                  )}
                  
                  <div className="relative">
                    <Icon className={`h-6 w-6 transition-all duration-300 ${active ? "stroke-[2.5] scale-110" : "stroke-2 group-hover:scale-105"}`} />
                    {active && (
                      <div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-primary animate-pulse" />
                    )}
                  </div>
                  
                  <span className={`text-xs transition-all duration-300 ${active ? "font-bold" : "font-medium"}`}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
        <div className="h-20 lg:hidden" />
      </>
    );
  }

  // Group items by category for better organization
  const groupedItems = MORE_ITEMS.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, typeof MORE_ITEMS>);

  return (
    <>
      {/* Bottom nav — mobile only with enhanced design */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-slate-200/60 bg-white/95 backdrop-blur-2xl lg:hidden safe-area-bottom shadow-xl">
        <div className="flex items-center justify-around px-3 py-2">
          {NAV_ITEMS.map(item => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link key={item.href} href={item.href}
                onClick={() => hapticLight()}
                className={`group relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-4 py-3 transition-all duration-300 active:scale-95 ${
                  active 
                    ? "bg-gradient-to-br from-primary/10 to-purple-500/10 text-primary" 
                    : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
                }`}>
                
                {/* Active pill background */}
                {active && (
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-purple-500/5 border border-primary/20" />
                )}
                
                <div className="relative">
                  <Icon className={`h-6 w-6 transition-all duration-300 ${active ? "stroke-[2.5] scale-110" : "stroke-2 group-hover:scale-105"}`} />
                  {active && (
                    <div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-primary animate-pulse" />
                  )}
                </div>
                
                <span className={`text-xs transition-all duration-300 ${active ? "font-bold" : "font-medium"}`}>
                  {item.label}
                </span>
              </Link>
            );
          })}

          {/* More button - enhanced */}
          <button onClick={() => { hapticLight(); setShowMore(o => !o); }}
            className={`group relative flex min-h-[56px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-2xl px-4 py-3 transition-all duration-300 active:scale-95 ${
              showMore 
                ? "bg-gradient-to-br from-primary/10 to-purple-500/10 text-primary" 
                : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
            }`}>
            
            {/* Active state */}
            {showMore && (
              <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-primary/5 to-purple-500/5 border border-primary/20" />
            )}
            
            <div className="relative">
              <MoreHorizontal className={`h-6 w-6 transition-all duration-300 ${showMore ? "stroke-[2.5] scale-110 rotate-90" : "stroke-2 group-hover:scale-105"}`} />
              {showMore && (
                <div className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-primary animate-pulse" />
              )}
            </div>
            
            <span className={`text-xs transition-all duration-300 ${showMore ? "font-bold" : "font-medium"}`}>
              More
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom sheet overlay with blur */}
      {showMore && (
        <div
          className="fixed inset-0 z-50 lg:hidden backdrop-blur-sm"
          onClick={() => setShowMore(false)}
          style={{ background: "rgba(0,0,0,0.4)" }}
        />
      )}

      {/* Bottom sheet — enhanced with categories */}
      <div
        ref={sheetRef}
        className={`fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl bg-white shadow-2xl lg:hidden transition-all duration-500 ease-out ${showMore ? "translate-y-0" : "translate-y-full"}`}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Enhanced drag handle */}
        <div className="flex justify-center pt-4 pb-2">
          <div className="h-1.5 w-12 rounded-full bg-slate-300 transition-colors duration-300" />
        </div>

        {/* Header with better design */}
        <div className="px-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10">
              <Sparkles className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-lg text-slate-900" style={{ fontWeight: 800 }}>More Options</p>
              <p className="text-sm text-slate-500">Explore all features</p>
            </div>
          </div>
          <button 
            onClick={() => setShowMore(false)} 
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors duration-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Categorized grid */}
        <div className="px-6 pb-8 space-y-6 max-h-96 overflow-y-auto">
          {Object.entries(groupedItems).map(([category, items]) => (
            <div key={category}>
              <h3 className="text-sm text-slate-600 mb-3 flex items-center gap-2" style={{ fontWeight: 700 }}>
                <span className="h-px flex-1 bg-slate-200" />
                {category}
                <span className="h-px flex-1 bg-slate-200" />
              </h3>
              
              <div className="grid grid-cols-3 gap-3">
                {items.map(item => (
                  <Link key={item.href} href={item.href}
                    onClick={() => { hapticLight(); setShowMore(false); }}
                    className={`group flex flex-col items-center gap-3 rounded-2xl p-4 text-center transition-all duration-300 active:scale-95 hover:shadow-lg hover:-translate-y-1 ${
                      isActive(item.href) 
                        ? "bg-gradient-to-br from-primary/10 to-purple-500/10 border-2 border-primary/20" 
                        : "bg-slate-50 hover:bg-white border-2 border-transparent hover:border-slate-200"
                    }`}>
                    
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm group-hover:shadow-md group-hover:scale-110 transition-all duration-300">
                      <span className="text-2xl">{item.emoji}</span>
                    </div>
                    
                    <div>
                      <span className="text-sm text-slate-900 leading-tight block" style={{ fontWeight: 700 }}>
                        {item.label}
                      </span>
                      <span className="text-xs text-slate-500 leading-tight block mt-1">
                        {item.desc}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Safe area spacer */}
        <div className="h-safe-bottom" />
      </div>

      {/* Spacer so content isn't hidden behind bottom nav on mobile */}
      <div className="h-20 lg:hidden" />
    </>
  );
}
