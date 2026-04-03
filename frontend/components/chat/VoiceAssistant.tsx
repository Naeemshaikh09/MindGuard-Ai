"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, X, Waves } from "lucide-react";

// ─── TYPES ────────────────────────────────────────────────────────────────────
export type VoiceStatus = "idle" | "listening" | "processing" | "speaking" | "error" | "unsupported";

type Props = {
  onTranscript: (text: string) => void;
  aiResponse: string | null;
  isAiTyping: boolean;
  onClose: () => void;
};

// ─── LANGUAGE DETECTION (mirrors backend — deeply trained) ───────────────────
function detectLang(text: string) {
  const lower = text.toLowerCase().trim();

  if (/[\u0900-\u097F]/.test(text)) {
    const mr = ["आहे","नाही","मला","तुम्ही","आपण","काय","कसे","मी","हे","ते","आणि","पण","होय","नको","सांगा","वाटते"];
    const hi = ["है","नहीं","मुझे","आप","क्या","कैसे","मैं","हूं","हो","था","और","पर","यह","वह","बहुत","अच्छा","ठीक","बताओ"];
    const ms = mr.filter(w => text.includes(w)).length;
    const hs = hi.filter(w => text.includes(w)).length;
    if (ms > hs) return { code: "mr", recogLang: "mr-IN", label: "मराठी" };
    return { code: "hi", recogLang: "hi-IN", label: "हिंदी" };
  }

  const hinglish = [
    "yaar","bhai","kya","nahi","haan","theek","accha","bol","kar","raha","karo",
    "mujhe","tujhe","tera","mera","aur","bas","suno","dekho","bata","lagta",
    "ho","gaya","gayi","tha","thi","woh","abhi","phir","toh","matlab",
    "kaise","kaisa","kaisi","batao","chahiye","hain","hun","hoon",
    "muje","tumhe","apna","apni","kuch","sab","bahut","thoda","zyada",
    "acha","bilkul","zaroor","samajh","pata","laga","lagi","dil","mann",
    "feel","chal","hua","exercise","bolo","karna","karta","karti",
  ];
  const words = lower.split(/\s+/);
  const matches = hinglish.filter(w => words.includes(w) || lower.includes(w)).length;
  if (matches >= 1) return { code: "hinglish", recogLang: "hi-IN", label: "Hinglish" };

  return { code: "en", recogLang: "en-IN", label: "English" };
}

// ─── PROACTIVE QUESTIONS (when user is silent) ────────────────────────────────
const PROACTIVE = {
  en: [
    "Hey, I'm here with you. How are you feeling right now?",
    "Take your time. Is there something on your mind you'd like to share?",
    "I'm listening. What's been going on in your life lately?",
    "No rush at all. Whenever you're ready, I'm right here.",
    "Sometimes just saying it out loud helps. What's weighing on you today?",
  ],
  hi: [
    "Yaar, main yahan hoon. Abhi kaisa feel ho raha hai tujhe?",
    "Koi baat nahi, apne time pe bata. Kya chal raha hai?",
    "Main sun raha hoon. Aajkal life mein kya ho raha hai?",
    "Koi rush nahi hai. Jab ready ho, bata do.",
    "Kabhi kabhi bol dene se halka lagta hai. Kya baat hai aaj?",
  ],
  mr: [
    "मी इथे आहे. आत्ता कसे वाटतेय तुम्हाला?",
    "घाई नाही. तयार असाल तेव्हा सांगा.",
    "मी ऐकतोय. आजकाल काय चाललंय?",
    "काहीही असो, सांगा मला. मी समजून घेईन.",
    "बोलल्याने मन हलकं होतं. काय आहे मनात?",
  ],
  hinglish: [
    "Yaar, main yahan hoon tere saath. Kaisa feel ho raha hai?",
    "Koi tension nahi, apne hisaab se bata. Kya chal raha hai life mein?",
    "Main sun raha hoon. Aaj kuch baat karni hai?",
    "No rush bhai. Jab ready ho, share kar.",
    "Bol do yaar — kabhi kabhi sirf bol dene se better lagta hai.",
  ],
};

// ─── INDIAN ACCENT VOICE SELECTOR ────────────────────────────────────────────
function getJarvisVoice(voiceLang: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  const code = voiceLang.split("-")[0]; // "hi", "mr", "en"

  if (code === "hi" || code === "mr") {
    // Priority order for Indian Hindi male voice
    const priority = [
      (v: SpeechSynthesisVoice) => v.lang === "hi-IN" && v.name.toLowerCase().includes("hemant"),
      (v: SpeechSynthesisVoice) => v.lang === "hi-IN" && v.name.toLowerCase().includes("google"),
      (v: SpeechSynthesisVoice) => v.lang === "hi-IN" && !v.name.toLowerCase().includes("kalpana"),
      (v: SpeechSynthesisVoice) => v.lang === "hi-IN",
      (v: SpeechSynthesisVoice) => v.lang === "mr-IN",
      (v: SpeechSynthesisVoice) => v.lang.startsWith("hi"),
    ];
    for (const fn of priority) {
      const found = voices.find(fn);
      if (found) return found;
    }
    return null;
  }

  // English — deep Indian-accented male voice
  const priority = [
    (v: SpeechSynthesisVoice) => v.lang === "en-IN" && v.name.toLowerCase().includes("google"),
    (v: SpeechSynthesisVoice) => v.lang === "en-IN",
    (v: SpeechSynthesisVoice) => v.name.includes("Google UK English Male"),
    (v: SpeechSynthesisVoice) => v.name.includes("Microsoft David"),
    (v: SpeechSynthesisVoice) => v.name.includes("Daniel"),
    (v: SpeechSynthesisVoice) => v.lang.startsWith("en") && v.name.toLowerCase().includes("male"),
    (v: SpeechSynthesisVoice) => v.lang.startsWith("en"),
  ];
  for (const fn of priority) {
    const found = voices.find(fn);
    if (found) return found;
  }
  return null;
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
export default function VoiceAssistant({ onTranscript, aiResponse, isAiTyping, onClose }: Props) {
  const [status, setStatus] = useState<VoiceStatus>("idle");
  const [transcript, setTranscript]   = useState("");
  const [isMuted, setIsMuted]         = useState(false);
  const [voicesReady, setVoicesReady] = useState(false);
  const [lastSpoken, setLastSpoken]   = useState("");
  const [lang, setLang] = useState({ code: "en", recogLang: "en-IN", label: "English" });
  const [proactiveIdx, setProactiveIdx] = useState(0);

  const recognitionRef  = useRef<any>(null);
  const synthRef        = useRef<SpeechSynthesis | null>(null);
  const silenceTimer    = useRef<ReturnType<typeof setTimeout> | null>(null);
  const proactiveTimer  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isListening     = useRef(false);
  const isSpeaking      = useRef(false);
  const statusRef       = useRef<VoiceStatus>("idle");

  const setStatusSafe = (s: VoiceStatus) => {
    statusRef.current = s;
    setStatus(s);
  };

  // ─── INIT ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setStatusSafe("unsupported"); return; }

    synthRef.current = window.speechSynthesis;

    const loadVoices = () => setVoicesReady(true);
    if (window.speechSynthesis.getVoices().length > 0) setVoicesReady(true);
    else window.speechSynthesis.addEventListener("voiceschanged", loadVoices);

    const rec = new SR();
    rec.continuous      = true;
    rec.interimResults  = true;
    rec.maxAlternatives = 1;
    rec.lang            = "hi-IN"; // broad Indian recognition

    rec.onstart = () => {
      isListening.current = true;
      setStatusSafe("listening");
      setTranscript("");
      scheduleProactive();
    };

    rec.onresult = (e: any) => {
      clearProactive();
      let interim = "", final = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) final += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      const current = final || interim;
      setTranscript(current);

      if (current.length > 2) {
        const detected = detectLang(current);
        setLang(detected);
        rec.lang = detected.recogLang;
      }

      if (silenceTimer.current) clearTimeout(silenceTimer.current);
      if (final.trim()) {
        silenceTimer.current = setTimeout(() => {
          stopListening();
          setStatusSafe("processing");
          onTranscript(final.trim());
          setTranscript("");
        }, 1000);
      }
    };

    rec.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      setStatusSafe("error");
      isListening.current = false;
      setTimeout(() => { if (statusRef.current === "error") setStatusSafe("idle"); }, 2000);
    };

    rec.onend = () => {
      isListening.current = false;
      if (statusRef.current === "listening") setStatusSafe("idle");
    };

    recognitionRef.current = rec;

    // Auto-start listening immediately on mount
    setTimeout(() => startListening(), 300);

    return () => {
      rec.abort();
      window.speechSynthesis.cancel();
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
      clearProactive();
    };
  }, []);

  // ─── PROACTIVE SILENCE QUESTIONS ──────────────────────────────────────────
  const scheduleProactive = useCallback(() => {
    clearProactive();
    proactiveTimer.current = setTimeout(() => {
      if (statusRef.current === "listening" && !isSpeaking.current) {
        const questions = PROACTIVE[lang.code as keyof typeof PROACTIVE] || PROACTIVE.en;
        const q = questions[proactiveIdx % questions.length];
        setProactiveIdx(i => i + 1);
        speakText(q, lang.recogLang);
      }
    }, 8000); // 8s of silence → ask a question
  }, [lang, proactiveIdx]);

  const clearProactive = () => {
    if (proactiveTimer.current) clearTimeout(proactiveTimer.current);
  };

  // ─── SPEAK AI RESPONSE ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!aiResponse || isMuted || !voicesReady || aiResponse === lastSpoken || isAiTyping) return;
    setLastSpoken(aiResponse);
    speakText(aiResponse, lang.recogLang);
  }, [aiResponse, isAiTyping, isMuted, voicesReady]);

  useEffect(() => {
    if (!isAiTyping && statusRef.current === "processing") {
      setStatusSafe("speaking");
    }
  }, [isAiTyping]);

  const speakText = useCallback((text: string, voiceLang: string) => {
    if (!synthRef.current) return;
    synthRef.current.cancel();
    isSpeaking.current = true;

    // Clean text for natural speech
    const clean = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/📞|💙|🧠|✨|🌱|💜|😊|😌|😐|😔|😰|🔥|💎|🌟|🌈|🎭|🌻|🐬|🦉|🌙/g, "")
      .replace(/\n+/g, ". ")
      .replace(/\.{2,}/g, ".")
      .trim();

    const utt = new SpeechSynthesisUtterance(clean);
    utt.lang = voiceLang;

    // Indian Hindi/Marathi: slower rate, natural Indian cadence
    const isIndian = voiceLang === "hi-IN" || voiceLang === "mr-IN";
    utt.rate   = isIndian ? 0.82 : 0.88;  // slower for Hindi = more natural
    utt.pitch  = isIndian ? 0.90 : 0.85;  // slightly higher for Hindi naturalness
    utt.volume = 1;

    if (voicesReady) {
      const v = getJarvisVoice(voiceLang);
      if (v) utt.voice = v;
    }

    utt.onstart = () => { isSpeaking.current = true; setStatusSafe("speaking"); };
    utt.onend   = () => {
      isSpeaking.current = false;
      setStatusSafe("idle");
      setTimeout(() => startListening(), 500);
    };
    utt.onerror = () => { isSpeaking.current = false; setStatusSafe("idle"); };

    synthRef.current.speak(utt);
  }, [voicesReady]);

  const startListening = useCallback(() => {
    if (!recognitionRef.current || isListening.current || isSpeaking.current) return;
    synthRef.current?.cancel();
    setTranscript("");
    try {
      // Always set lang before starting — picks up latest detected language
      recognitionRef.current.lang = lang.recogLang;
      recognitionRef.current.start();
    } catch (_) {}
  }, [lang.recogLang]);

  const stopListening = useCallback(() => {
    clearProactive();
    if (!recognitionRef.current) return;
    try { recognitionRef.current.stop(); } catch (_) {}
    isListening.current = false;
  }, []);

  const handleMicToggle = () => {
    if (status === "listening") { stopListening(); setStatusSafe("idle"); }
    else if (status === "idle" || status === "error") startListening();
  };

  const handleMuteToggle = () => {
    setIsMuted(m => { if (!m) synthRef.current?.cancel(); return !m; });
  };

  const handleClose = () => {
    stopListening();
    synthRef.current?.cancel();
    onClose();
  };

  if (status === "unsupported") return null;

  // ─── STATUS CONFIG ─────────────────────────────────────────────────────────
  const cfg = {
    idle:       { label: "Tap mic to speak",      color: "text-slate-500",   glow: "",                        ring: "ring-slate-200",    bg: "bg-slate-100"    },
    listening:  { label: "Listening...",           color: "text-emerald-600", glow: "shadow-emerald-200",      ring: "ring-emerald-400",  bg: "bg-emerald-50"   },
    processing: { label: "Understanding you...",   color: "text-indigo-600",  glow: "shadow-indigo-200",       ring: "ring-indigo-400",   bg: "bg-indigo-50"    },
    speaking:   { label: "Speaking...",            color: "text-violet-600",  glow: "shadow-violet-200",       ring: "ring-violet-400",   bg: "bg-violet-50"    },
    error:      { label: "Mic error — try again",  color: "text-rose-500",    glow: "",                        ring: "ring-rose-300",     bg: "bg-rose-50"      },
    unsupported:{ label: "Not supported",          color: "text-slate-400",   glow: "",                        ring: "ring-slate-200",    bg: "bg-slate-100"    },
  }[status];

  const BARS = [18, 10, 28, 14, 32, 8, 24, 16, 30, 12, 26, 20];
  const isActive = status === "listening" || status === "speaking";

  return (
    <div className="flex flex-col overflow-hidden rounded-[2rem] border border-slate-100 bg-white shadow-2xl shadow-slate-200/60">
      {/* ── HEADER ── */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-gradient-to-r from-violet-50 to-indigo-50 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 shadow-lg shadow-violet-200">
            <Waves className="h-5 w-5 text-white" />
            {isActive && (
              <span className="absolute -right-0.5 -top-0.5 flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500" />
              </span>
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">MindGuard Voice</p>
            <p className="text-xs font-semibold text-slate-400">
              {lang.label} &nbsp;·&nbsp; {cfg.label}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleMuteToggle}
            className={`flex h-8 w-8 items-center justify-center rounded-xl text-xs transition-all ${isMuted ? "bg-rose-100 text-rose-500" : "bg-slate-100 text-slate-500 hover:bg-slate-200"}`}
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            onClick={handleClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-all hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div className="flex flex-col items-center px-6 py-7">
        {/* Mic orb */}
        <button
          onClick={handleMicToggle}
          disabled={status === "processing" || status === "speaking"}
          className={`relative flex h-28 w-28 items-center justify-center rounded-full transition-all duration-300 disabled:cursor-not-allowed ${cfg.bg} ring-4 ${cfg.ring} shadow-xl ${cfg.glow} hover:scale-105 active:scale-95 disabled:opacity-70`}
        >
          {status === "listening" && (
            <>
              <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-300 opacity-25" />
              <span className="absolute h-[130%] w-[130%] animate-ping rounded-full bg-emerald-200 opacity-15 [animation-delay:400ms]" />
            </>
          )}
          {status === "speaking" && (
            <span className="absolute h-full w-full animate-ping rounded-full bg-violet-300 opacity-25" />
          )}
          {status === "listening"
            ? <MicOff className={`h-11 w-11 ${cfg.color}`} />
            : <Mic    className={`h-11 w-11 ${cfg.color}`} />
          }
        </button>

        {/* Waveform */}
        <div className="mt-5 flex h-9 items-end gap-[3px]">
          {BARS.map((h, i) => (
            <div
              key={i}
              className={`w-[5px] rounded-full transition-all duration-500 ${
                status === "listening" ? "bg-emerald-400"
                : status === "speaking" ? "bg-violet-400"
                : "bg-slate-200"
              }`}
              style={{
                height: isActive ? `${h}px` : "5px",
                transitionDelay: `${i * 45}ms`,
              }}
            />
          ))}
        </div>

        {/* Live transcript */}
        <div className="mt-5 min-h-[48px] w-full">
          {transcript ? (
            <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-center text-sm font-medium text-slate-700">
              &ldquo;{transcript}&rdquo;
            </div>
          ) : (
            <p className={`text-center text-sm font-semibold ${cfg.color}`}>
              {status === "idle" ? "Tap the mic and speak freely" : cfg.label}
            </p>
          )}
        </div>

        {/* Language pills */}
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          {(["English","हिंदी","मराठी","Hinglish"] as const).map((l) => (
            <span
              key={l}
              className={`rounded-full px-3 py-1 text-xs font-bold transition-all ${
                lang.label === l
                  ? "bg-violet-100 text-violet-700 ring-1 ring-violet-300"
                  : "bg-slate-50 text-slate-400"
              }`}
            >
              {l}
            </span>
          ))}
        </div>

        <p className="mt-4 text-center text-[11px] leading-5 text-slate-400">
          Speak in any language — Hindi, Marathi, English or Hinglish.<br />
          The assistant will understand and reply in the same language.
        </p>
      </div>
    </div>
  );
}
