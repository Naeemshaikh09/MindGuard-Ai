import Link from "next/link";
import { HeartHandshake, MoonStar, NotebookPen, Sparkles, Stethoscope, Phone, Brain } from "lucide-react";

export default function SupportPanel() {
  return (
    <div className="space-y-4">
      {/* About the AI */}
      <div className="card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Brain className="h-4 w-4 text-primary" />
          <h3 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>About MindGuard AI</h3>
        </div>
        <p className="text-xs text-slate-500 leading-relaxed">
          The AI responds gently, acknowledges emotions, and offers safe next steps. It understands Hindi, Marathi, English, and Hinglish.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {["Hindi", "Marathi", "English", "Hinglish"].map(l => (
            <span key={l} className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] text-primary" style={{ fontWeight: 600 }}>{l}</span>
          ))}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-5">
        <h3 className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Helpful next steps</h3>
        <div className="space-y-2">
          <Link href="/journal">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100 transition-colors cursor-pointer">
              <NotebookPen className="mt-0.5 h-4 w-4 text-indigo-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-900" style={{ fontWeight: 600 }}>Write a journal entry</p>
                <p className="text-[10px] text-slate-400">Surface hidden emotional patterns</p>
              </div>
            </div>
          </Link>
          <Link href="/meditation">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100 transition-colors cursor-pointer">
              <MoonStar className="mt-0.5 h-4 w-4 text-sky-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-900" style={{ fontWeight: 600 }}>Try a calming exercise</p>
                <p className="text-[10px] text-slate-400">Pranayama, Yoga Nidra, Om Chanting</p>
              </div>
            </div>
          </Link>
          <Link href="/doctors">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100 transition-colors cursor-pointer">
              <Stethoscope className="mt-0.5 h-4 w-4 text-emerald-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-900" style={{ fontWeight: 600 }}>Book a therapist</p>
                <p className="text-[10px] text-slate-400">Verified professionals from ₹199</p>
              </div>
            </div>
          </Link>
          <Link href="/assessment">
            <div className="flex items-start gap-3 rounded-xl bg-slate-50 p-3 hover:bg-slate-100 transition-colors cursor-pointer">
              <Sparkles className="mt-0.5 h-4 w-4 text-amber-500 shrink-0" />
              <div>
                <p className="text-xs text-slate-900" style={{ fontWeight: 600 }}>Take an assessment</p>
                <p className="text-[10px] text-slate-400">PHQ-9 & GAD-7 screening</p>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* Crisis resources */}
      <div className="rounded-2xl border border-red-100 bg-red-50/50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Phone className="h-4 w-4 text-red-500" />
          <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>Crisis Helplines</p>
        </div>
        <div className="space-y-2">
          {[
            { name: "iCall", number: "9152987821", hours: "Mon–Sat 8am–10pm" },
            { name: "Vandrevala", number: "1860-2662-345", hours: "24/7" },
            { name: "Emergency", number: "112", hours: "24/7" },
          ].map(h => (
            <a key={h.name} href={`tel:${h.number}`}
              className="flex items-center justify-between rounded-xl bg-white border border-red-100 px-3 py-2 hover:bg-red-50 transition-colors">
              <div>
                <p className="text-xs text-slate-900" style={{ fontWeight: 700 }}>{h.name}</p>
                <p className="text-[10px] text-slate-400">{h.hours}</p>
              </div>
              <span className="text-xs text-red-600" style={{ fontWeight: 700 }}>{h.number}</span>
            </a>
          ))}
        </div>
        <Link href="/therapist" className="mt-2 block text-center text-[10px] text-red-500 hover:underline" style={{ fontWeight: 600 }}>
          View all helplines →
        </Link>
      </div>

      {/* Privacy note */}
      <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
        <p className="text-[10px] text-slate-400">🔒 All conversations are private and encrypted. No real name required.</p>
      </div>
    </div>
  );
}
