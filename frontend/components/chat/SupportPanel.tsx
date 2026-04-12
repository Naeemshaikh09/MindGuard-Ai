"use client";
import { useState } from "react";
import Link from "next/link";
import { HeartHandshake, MoonStar, NotebookPen, Sparkles, Stethoscope, Phone, Brain, ChevronDown, ChevronUp } from "lucide-react";

const HELPLINES = [
  { name: "iCall", number: "9152987821", hours: "Mon-Sat 8am-10pm" },
  { name: "Vandrevala", number: "1860-2662-345", hours: "24/7" },
  { name: "Emergency", number: "112", hours: "24/7" },
];

const LINKS = [
  { href: "/journal", icon: NotebookPen, color: "text-indigo-500", label: "Write a journal entry", sub: "Surface hidden emotional patterns" },
  { href: "/meditation", icon: MoonStar, color: "text-sky-500", label: "Try a calming exercise", sub: "Pranayama, Yoga Nidra, Om Chanting" },
  { href: "/doctors", icon: Stethoscope, color: "text-emerald-500", label: "Book a therapist", sub: "Verified professionals from Rs.199" },
  { href: "/assessment", icon: Sparkles, color: "text-amber-500", label: "Take an assessment", sub: "PHQ-9 & GAD-7 screening" },
];

function PanelContent() {
  return (
    <div className="space-y-4">
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="h-4 w-4 text-primary" />
          <h3 className="text-sm font-bold text-slate-900">About MindGuard AI</h3>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">The AI responds gently, acknowledges emotions, and offers safe next steps. It understands Hindi, Marathi, English, and Hinglish.</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["Hindi", "Marathi", "English", "Hinglish"].map(l => (
            <span key={l} className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] text-primary font-semibold">{l}</span>
          ))}
        </div>
      </div>
      <div className="card p-5">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Helpful next steps</h3>
        <div className="space-y-2">
          {LINKS.map(({ href, icon: Icon, color, label, sub }) => (
            <Link key={href} href={href}>
              <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100 transition-colors cursor-pointer">
                <Icon className={`mt-0.5 h-4 w-4 ${color} shrink-0`} />
                <div>
                  <p className="text-xs font-semibold text-slate-900">{label}</p>
                  <p className="text-[10px] text-slate-400">{sub}</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-red-100 bg-red-50/50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Phone className="h-4 w-4 text-red-500" />
          <p className="text-xs font-bold text-slate-900">Crisis Helplines</p>
        </div>
        <div className="space-y-2">
          {HELPLINES.map(h => (
            <a key={h.name} href={`tel:${h.number}`} className="flex items-center justify-between rounded-xl bg-white border border-red-100 px-3 py-2 hover:bg-red-50 transition-colors">
              <div>
                <p className="text-xs font-bold text-slate-900">{h.name}</p>
                <p className="text-[10px] text-slate-400">{h.hours}</p>
              </div>
              <span className="text-xs font-bold text-red-600">{h.number}</span>
            </a>
          ))}
        </div>
        <Link href="/therapist" className="mt-2 block text-center text-[10px] font-semibold text-red-500 hover:underline">View all helplines</Link>
      </div>
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
        <p className="text-[10px] text-slate-400">All conversations are private and encrypted. No real name required.</p>
      </div>
    </div>
  );
}

export default function SupportPanel() {
  const [open, setOpen] = useState(false);
  return (
    <>
      {/* Desktop: always visible */}
      <div className="hidden xl:block"><PanelContent /></div>
      {/* Mobile: collapsible */}
      <div className="xl:hidden">
        <button
          onClick={() => setOpen(v => !v)}
          className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm"
          aria-expanded={open}
          aria-label="Toggle support resources"
        >
          <div className="flex items-center gap-2">
            <HeartHandshake className="h-4 w-4 text-primary" />
            <span className="text-sm font-semibold text-slate-700">Support Resources</span>
          </div>
          {open ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
        </button>
        {open && <div className="mt-3"><PanelContent /></div>}
      </div>
    </>
  );
}
