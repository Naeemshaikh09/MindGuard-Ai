"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { Languages, X } from "lucide-react";
import { Button } from "../ui/button";

export default function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const hasChosen = localStorage.getItem("app_lang");
    if (!hasChosen) {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  const handleSelect = (lang: "en" | "hi" | "mr") => {
    setLanguage(lang);
    setShow(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-500">
      <div className="w-full max-w-xl rounded-[3rem] bg-white p-10 shadow-2xl shadow-slate-900/20 md:p-16">
        <div className="text-center">
          <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 text-primary">
            <Languages className="h-10 w-10" />
          </div>
          <h2 className="text-4xl font-black tracking-tight text-slate-900">Choose your language</h2>
          <p className="mt-4 text-xl font-medium text-slate-500">
            Select your preferred language to begin your safe space journey.
          </p>
        </div>

        <div className="mt-12 grid gap-4">
          {[
            { id: "en", label: "English", sub: "Primary support language" },
            { id: "hi", label: "हिंदी (Hindi)", sub: "प्राथमिक सहायता भाषा" },
            { id: "mr", label: "मराठी (Marathi)", sub: "प्राथमिक आधार भाषा" },
          ].map((lang) => (
            <button
              key={lang.id}
              onClick={() => handleSelect(lang.id as any)}
              className="flex items-center justify-between rounded-[2rem] border-2 border-slate-100 bg-slate-50/50 p-8 transition-all hover:border-primary hover:bg-white hover:shadow-xl hover:shadow-slate-200/50 group"
            >
              <div className="text-left">
                <p className="text-2xl font-black text-slate-900 group-hover:text-primary transition-colors">{lang.label}</p>
                <p className="mt-1 text-base font-bold text-slate-400">{lang.sub}</p>
              </div>
              <div className="h-10 w-10 rounded-full border-2 border-slate-200 group-hover:border-primary group-hover:bg-primary/10 flex items-center justify-center transition-all">
                <div className="h-3 w-3 rounded-full bg-primary scale-0 group-hover:scale-100 transition-transform" />
              </div>
            </button>
          ))}
        </div>

        <button 
          onClick={() => setShow(false)}
          className="mt-10 w-full text-center text-sm font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors"
        >
          Skip for now
        </button>
      </div>
    </div>
  );
}
