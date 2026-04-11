"use client";

import { memo } from "react";
import Link from "next/link";
import { MessageSquare, BookOpen, BarChart2, Heart, Brain, Users, Sparkles, TrendingUp, Stethoscope } from "lucide-react";

const ACTIONS = [
  { href: "/chat",       icon: MessageSquare, label: "Chat",       color: "bg-violet-50 text-violet-600" },
  { href: "/journal",    icon: BookOpen,      label: "Journal",    color: "bg-indigo-50 text-indigo-600" },
  { href: "/assessment", icon: BarChart2,     label: "Assessment", color: "bg-sky-50 text-sky-600" },
  { href: "/vent",       icon: Heart,         label: "Vent",       color: "bg-rose-50 text-rose-600" },
  { href: "/meditation", icon: Brain,         label: "Meditate",   color: "bg-emerald-50 text-emerald-600" },
  { href: "/groups",     icon: Users,         label: "Groups",     color: "bg-amber-50 text-amber-600" },
  { href: "/progress",   icon: TrendingUp,    label: "Progress",   color: "bg-teal-50 text-teal-600" },
  { href: "/programs",   icon: Sparkles,      label: "Programs",   color: "bg-violet-50 text-violet-600" },
  { href: "/doctors",    icon: Stethoscope,   label: "Therapist",  color: "bg-pink-50 text-pink-600" },
];

const QuickActions = memo(function QuickActions() {
  return (
    <div className="card p-5">
      <p className="mb-3 text-sm text-slate-900" style={{ fontWeight: 700 }}>Quick Access</p>
      <div className="grid grid-cols-4 gap-2">
        {ACTIONS.map(a => {
          const Icon = a.icon;
          return (
            <Link key={a.href} href={a.href}
              className={`flex flex-col items-center gap-1.5 rounded-xl border border-transparent p-2.5 text-center transition-all hover:scale-105 hover:border-slate-200 hover:shadow-sm ${a.color}`}>
              <Icon className="h-4 w-4" />
              <span className="text-[10px]" style={{ fontWeight: 700 }}>{a.label}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
});

export default QuickActions;
