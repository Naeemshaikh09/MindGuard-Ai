"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import { Play, Pause, RotateCcw } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

type Session = { id: string; name: string; nameHi: string; duration: number; emoji: string; color: string; steps: { label: string; labelHi: string; seconds: number; instruction: string }[] };

const SESSIONS: Session[] = [
  { id: "pranayama", name: "Pranayama — Box Breathing", nameHi: "प्राणायाम — बॉक्स ब्रीदिंग", duration: 240, emoji: "🌬️", color: "from-sky-400 to-indigo-500",
    steps: [{ label: "Breathe In", labelHi: "सांस लो", seconds: 4, instruction: "Slowly inhale through your nose" }, { label: "Hold", labelHi: "रोको", seconds: 4, instruction: "Hold gently, stay relaxed" }, { label: "Breathe Out", labelHi: "सांस छोड़ो", seconds: 4, instruction: "Slowly exhale through your mouth" }, { label: "Hold", labelHi: "रोको", seconds: 4, instruction: "Hold empty, stay calm" }] },
  { id: "anulom", name: "Anulom Vilom", nameHi: "अनुलोम विलोम", duration: 300, emoji: "🧘", color: "from-violet-400 to-purple-600",
    steps: [{ label: "Close Right, Inhale Left", labelHi: "दाईं बंद, बाईं से सांस लो", seconds: 4, instruction: "Close right nostril, inhale through left" }, { label: "Hold", labelHi: "रोको", seconds: 4, instruction: "Hold both nostrils" }, { label: "Close Left, Exhale Right", labelHi: "बाईं बंद, दाईं से छोड़ो", seconds: 4, instruction: "Close left, exhale through right" }, { label: "Inhale Right", labelHi: "दाईं से सांस लो", seconds: 4, instruction: "Inhale through right nostril" }] },
  { id: "yoga-nidra", name: "Yoga Nidra — Body Scan", nameHi: "योग निद्रा", duration: 600, emoji: "🌙", color: "from-indigo-400 to-slate-600",
    steps: [{ label: "Settle In", labelHi: "स्थिर हो जाओ", seconds: 60, instruction: "Lie down comfortably. Close your eyes. Let your body sink." }, { label: "Right Side Scan", labelHi: "दाईं तरफ स्कैन", seconds: 90, instruction: "Feel your right hand... fingers... palm... wrist... arm..." }, { label: "Left Side Scan", labelHi: "बाईं तरफ स्कैन", seconds: 90, instruction: "Feel your left hand... fingers... palm... wrist... arm..." }, { label: "Rest in Stillness", labelHi: "शांति में विश्राम", seconds: 180, instruction: "Simply rest. No effort. Just be. You are safe." }] },
  { id: "om", name: "Om Chanting — 5 Minutes", nameHi: "ॐ जाप", duration: 300, emoji: "🕉️", color: "from-amber-400 to-orange-500",
    steps: [{ label: "Inhale Deeply", labelHi: "गहरी सांस लो", seconds: 4, instruction: "Take a deep breath in through your nose" }, { label: "Chant OM", labelHi: "ॐ का जाप करो", seconds: 8, instruction: "Exhale slowly chanting 'Ooooo...Mmmm' — feel the vibration" }, { label: "Silence", labelHi: "मौन", seconds: 4, instruction: "Rest in the silence after the chant" }] },
];

export default function MeditationPage() {
  const [selected, setSelected] = useState<Session | null>(null);
  const [running, setRunning] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [stepTime, setStepTime] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [lang, setLang] = useState<"en" | "hi">("en");
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { t } = useLanguage();

  const start = useCallback((s: Session) => { setSelected(s); setRunning(true); setStepIdx(0); setStepTime(s.steps[0].seconds); setTotalTime(0); }, []);
  const reset = useCallback(() => { setRunning(false); setSelected(null); setStepIdx(0); setStepTime(0); setTotalTime(0); if (timerRef.current) clearInterval(timerRef.current); }, []);

  useEffect(() => {
    if (!running || !selected) return;
    timerRef.current = setInterval(() => {
      setStepTime(prev => {
        if (prev > 1) return prev - 1;
        setStepIdx(si => { const next = si + 1; if (next >= selected.steps.length) { setStepTime(selected.steps[0].seconds); return 0; } setStepTime(selected.steps[next].seconds); return next; });
        return prev;
      });
      setTotalTime(t => { if (t + 1 >= selected.duration) { setRunning(false); if (timerRef.current) clearInterval(timerRef.current); } return t + 1; });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [running, selected, stepIdx]);

  const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  const progress = selected ? (totalTime / selected.duration) * 100 : 0;
  const step = selected?.steps[stepIdx];

  return (
    <AuthGuard>
      <main className="min-h-screen bg-indigo-50/20 pb-16">
        <Navbar />
        <PageContainer>
          <div className="mx-auto max-w-3xl py-6">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>{t("meditate.title")}</h1>
                <p className="text-xs text-slate-500">Indian techniques — Pranayama, Yoga Nidra, Om Chanting</p>
              </div>
              <button onClick={() => setLang(l => l === "en" ? "hi" : "en")}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 hover:border-indigo-200 hover:text-indigo-600 transition-colors" style={{ fontWeight: 600 }}>
                {lang === "en" ? "हिंदी में" : "In English"}
              </button>
            </div>

            {!selected ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 flex items-center gap-2">
                  <span className="text-sm">🕉️</span>
                  <p className="text-xs text-slate-600" style={{ fontWeight: 500 }}>Indian techniques — Pranayama, Yoga Nidra, Om Chanting</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SESSIONS.map(s => (
                    <button key={s.id} onClick={() => start(s)}
                      className="card card-hover p-5 text-left">
                      <div className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${s.color} text-2xl shadow-md`}>{s.emoji}</div>
                      <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{lang === "hi" ? s.nameHi : s.name}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500" style={{ fontWeight: 500 }}>{fmt(s.duration)}</span>
                        <span className="text-xs text-primary" style={{ fontWeight: 600 }}>Start →</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="card p-8 text-center">
                {/* Progress ring */}
                <div className="relative mx-auto mb-6 flex h-40 w-40 items-center justify-center">
                  <svg className="absolute h-full w-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="#e2e8f0" strokeWidth="5" />
                    <circle cx="50" cy="50" r="45" fill="none" stroke="#6c63ff" strokeWidth="5"
                      strokeDasharray={`${2 * Math.PI * 45}`}
                      strokeDashoffset={`${2 * Math.PI * 45 * (1 - progress / 100)}`}
                      strokeLinecap="round" className="transition-all duration-1000" />
                  </svg>
                  <div>
                    <div className="text-4xl">{selected.emoji}</div>
                    <p className="text-xl text-slate-900" style={{ fontWeight: 900 }}>{stepTime}</p>
                  </div>
                </div>

                <p className="text-lg text-slate-900 mb-1" style={{ fontWeight: 800 }}>{lang === "hi" ? step?.labelHi : step?.label}</p>
                <p className="text-sm text-slate-500 mb-2">{step?.instruction}</p>
                <p className="text-xs text-slate-400 mb-6">{fmt(totalTime)} / {fmt(selected.duration)}</p>

                {!running && totalTime >= selected.duration && (
                  <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                    <p className="text-sm text-emerald-700" style={{ fontWeight: 700 }}>Session complete! Well done. 💙</p>
                  </div>
                )}

                <div className="flex justify-center gap-3">
                  <Button onClick={() => setRunning(r => !r)} className="h-10 rounded-xl px-6 text-sm gradient-brand border-0 shadow-brand hover:opacity-90 gap-2" style={{ fontWeight: 700 }}>
                    {running ? <><Pause className="h-4 w-4" /> {t("meditate.pause")}</> : <><Play className="h-4 w-4" /> {t("meditate.resume")}</>}
                  </Button>
                  <Button onClick={reset} variant="outline" className="h-10 rounded-xl px-6 text-sm border-slate-200 gap-2" style={{ fontWeight: 600 }}>
                    <RotateCcw className="h-4 w-4" /> {t("meditate.end")}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}
