import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Phone, Globe, Clock, Shield } from "lucide-react";
import Link from "next/link";

const HELPLINES = [
  { name: "iCall", type: "Free Counselling", phone: "9152987821", website: "https://icallhelpline.org", hours: "Mon–Sat, 8am–10pm", price: "Free", languages: ["Hindi", "English"], color: "border-emerald-200 bg-emerald-50" },
  { name: "Vandrevala Foundation", type: "24/7 Crisis Helpline", phone: "1860-2662-345", website: "https://vandrevalafoundation.com", hours: "24/7", price: "Free", languages: ["Hindi", "English", "Marathi"], color: "border-indigo-200 bg-indigo-50" },
  { name: "NIMHANS", type: "Government Mental Health", phone: "080-46110007", website: "https://nimhans.ac.in", hours: "24/7", price: "Free / Subsidized", languages: ["Hindi", "English", "Kannada"], color: "border-violet-200 bg-violet-50" },
  { name: "Snehi", type: "Emotional Support", phone: "044-24640050", website: "https://snehi.org", hours: "8am–10pm daily", price: "Free", languages: ["Hindi", "English", "Tamil"], color: "border-rose-200 bg-rose-50" },
  { name: "Fortis Stress Helpline", type: "Mental Health Support", phone: "8376804102", website: "https://fortishealthcare.com", hours: "24/7", price: "Free", languages: ["Hindi", "English"], color: "border-amber-200 bg-amber-50" },
  { name: "Aasra", type: "Suicide Prevention", phone: "9820466627", website: "https://aasra.info", hours: "24/7", price: "Free", languages: ["Hindi", "English"], color: "border-sky-200 bg-sky-50" },
];

const PLATFORMS = [
  { name: "YourDOST", desc: "Online counselling. Hindi & English.", url: "https://yourdost.com", price: "₹500+" },
  { name: "Wysa", desc: "AI + human therapist. Free AI chat.", url: "https://wysa.io", price: "Free+" },
  { name: "Practo", desc: "Book verified psychiatrists online.", url: "https://practo.com", price: "₹300+" },
  { name: "1to1help", desc: "Counselling in 10+ languages.", url: "https://1to1help.net", price: "₹400+" },
];

export default function TherapistPage() {
  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-6">
          <div className="mb-6">
            <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Connect with Real Support</h1>
            <p className="text-xs text-slate-500">MindGuard AI is a companion, not a replacement. These trusted Indian resources are here — most are free.</p>
          </div>

          {/* Free Helplines */}
          <div className="mb-6">
            <p className="mb-3 text-sm text-slate-700" style={{ fontWeight: 700 }}>Free Helplines — Call Now</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {HELPLINES.map(h => (
                <div key={h.name} className={`rounded-xl border p-4 ${h.color}`}>
                  <div className="mb-2 flex items-start justify-between">
                    <div>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{h.name}</p>
                      <p className="text-xs text-slate-500">{h.type}</p>
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 text-xs text-emerald-600 shadow-xs" style={{ fontWeight: 700 }}>{h.price}</span>
                  </div>
                  <div className="space-y-1.5">
                    <a href={`tel:${h.phone}`} className="flex items-center gap-1.5 text-xs text-slate-900 hover:text-primary transition-colors" style={{ fontWeight: 700 }}>
                      <Phone className="h-3 w-3" /> {h.phone}
                    </a>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Clock className="h-3 w-3" /> {h.hours}
                    </div>
                    <a href={h.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-primary transition-colors">
                      <Globe className="h-3 w-3" /> {h.website.replace("https://", "")}
                    </a>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {h.languages.map(l => <span key={l} className="rounded-full bg-white/70 px-1.5 py-0.5 text-[10px] text-slate-500">{l}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Online Platforms */}
          <div className="mb-6">
            <p className="mb-3 text-sm text-slate-700" style={{ fontWeight: 700 }}>Online Therapy Platforms</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {PLATFORMS.map(p => (
                <a key={p.name} href={p.url} target="_blank" rel="noopener noreferrer"
                  className="card card-hover p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{p.name}</p>
                    <span className="text-xs text-primary" style={{ fontWeight: 700 }}>{p.price}</span>
                  </div>
                  <p className="text-xs text-slate-500">{p.desc}</p>
                  <p className="mt-2 text-xs text-primary" style={{ fontWeight: 600 }}>Visit →</p>
                </a>
              ))}
            </div>
          </div>

          {/* Emergency */}
          <div className="rounded-xl bg-slate-900 p-5 text-white">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 shrink-0 text-primary mt-0.5" />
              <div>
                <p className="text-sm" style={{ fontWeight: 700 }}>If you are in immediate danger</p>
                <p className="mt-1 text-xs text-slate-300">
                  Call <strong className="text-white">112</strong> (Emergency) or go to your nearest hospital immediately. You matter, and help is available right now.
                </p>
              </div>
            </div>
          </div>

          {/* Book a therapist CTA */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 text-center">
            <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Want professional support?</p>
            <p className="text-xs text-slate-500 mb-3">Book a session with a verified, RCI-registered therapist on MindGuard.</p>
            <a href="/doctors">
              <button className="rounded-xl gradient-brand px-6 py-2 text-xs text-white" style={{ fontWeight: 700 }}>
                Find a Verified Therapist →
              </button>
            </a>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
