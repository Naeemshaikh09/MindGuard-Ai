"use client";

import React, { createContext, useContext, useState, useEffect, useTransition, useCallback } from "react";
import { t as extT } from "@/lib/i18n";

type Language = "en" | "hi" | "mr";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
  isPending: boolean;
}

const translations = {
  en: {
    "nav.home": "Home",
    "nav.dashboard": "Dashboard",
    "nav.chat": "Chat",
    "nav.journal": "Journal",
    "nav.forum": "Forum",
    "nav.assessment": "Assessment",
    "nav.login": "Sign In",
    "nav.getStarted": "Get Started",
    "nav.logout": "Logout",
    "hero.title": "A calm, private, and intelligent space for emotional check-ins.",
    "hero.description": "MindGuard AI helps you reflect on your emotional state through gentle assessments and empathetic AI conversations.",
    "hero.cta.start": "Start Your Safe Check-In",
    "hero.cta.login": "Sign In to Your Space",
    "dashboard.welcome": "Welcome back",
    "dashboard.description": "Your mental wellness journey continues here.",
    "dashboard.wellness": "Your emotional overview",
    "dashboard.risk": "Risk level",
    "dashboard.streak": "Activity Streak",
    "dashboard.checkin": "Daily check-in",
    "dashboard.feeling": "How are you feeling right now?",
    "dashboard.moodPattern": "Mood pattern overview",
    "dashboard.reflections": "Recent Reflections",
    "dashboard.milestones": "Your Milestones",
  },
  hi: {
    "nav.home": "होम",
    "nav.dashboard": "डैशबोर्ड",
    "nav.chat": "चैट",
    "nav.journal": "जर्नल",
    "nav.forum": "फोरम",
    "nav.assessment": "आकलन",
    "nav.login": "लॉग इन करें",
    "nav.getStarted": "शुरू करें",
    "nav.logout": "लॉग आउट",
    "hero.title": "भावनात्मक जांच के लिए एक शांत, निजी और बुद्धिमान स्थान।",
    "hero.description": "माइंडगार्ड एआई आपको कोमल आकलन और सहानुभूतिपूर्ण एआई बातचीत के माध्यम से अपनी भावनात्मक स्थिति पर विचार करने में मदद करता है।",
    "hero.cta.start": "अपनी सुरक्षित जांच शुरू करें",
    "hero.cta.login": "अपने स्थान में लॉग इन करें",
    "dashboard.welcome": "स्वागत है",
    "dashboard.description": "आपकी मानसिक कल्याण यात्रा यहाँ जारी है।",
    "dashboard.wellness": "आपका भावनात्मक अवलोकन",
    "dashboard.risk": "जोखिम स्तर",
    "dashboard.streak": "गतिविधि स्ट्रीक",
    "dashboard.checkin": "दैनिक जांच",
    "dashboard.feeling": "अभी आप कैसा महसूस कर रहे हैं?",
    "dashboard.moodPattern": "मूड पैटर्न अवलोकन",
    "dashboard.reflections": "हाल के विचार",
    "dashboard.milestones": "आपके मील के पत्थर",
  },
  mr: {
    "nav.home": "होम",
    "nav.dashboard": "डॅशबोर्ड",
    "nav.chat": "चॅट",
    "nav.journal": "जर्नल",
    "nav.forum": "फोरम",
    "nav.assessment": "मूल्यांकन",
    "nav.login": "लॉग इन करा",
    "nav.getStarted": "सुरू करा",
    "nav.logout": "लॉग आउट",
    "hero.title": "भावनिक तपासणीसाठी एक शांत, खाजगी आणि बुद्धिमान जागा।",
    "hero.description": "माइंडगार्ड एआय तुम्हाला कोमल मूल्यांकन आणि सहानुभूतीपूर्ण एआई संवादाद्वारे तुमच्या भावनिक स्थितीवर विचार करण्यास मदत करते।",
    "hero.cta.start": "तुमची सुरक्षित तपासणी सुरू करा",
    "hero.cta.login": "तुमच्या जागेत लॉग इन करा",
    "dashboard.welcome": "स्वागत आहे",
    "dashboard.description": "तुमचा मानसिक आरोग्य प्रवास येथे सुरू आहे।",
    "dashboard.wellness": "तुमचे भावनिक विहंगावलोकन",
    "dashboard.risk": "धोका पातळी",
    "dashboard.streak": "ऍक्टिव्हिटी स्ट्रीक",
    "dashboard.checkin": "दैनिक तपासणी",
    "dashboard.feeling": "तुम्हाला सध्या कसे वाटते आहे?",
    "dashboard.moodPattern": "मूड पॅटर्न विहंगावलोकन",
    "dashboard.reflections": "अलीकडील विचार",
    "dashboard.milestones": "तुमचे टप्पे",
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  // useTransition = React Concurrent Mode / time slicing for non-urgent language switch
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const saved = localStorage.getItem("app_lang") as Language;
    if (saved && translations[saved]) setLanguageState(saved);
  }, []);

  const setLanguage = useCallback((lang: Language) => {
    // Mark language switch as non-urgent — React can interrupt it for higher priority updates
    startTransition(() => {
      setLanguageState(lang);
      localStorage.setItem("app_lang", lang);
    });
  }, [startTransition]);

  const t = useCallback((key: string): string => {
    // Check extended i18n translations first (imported at top, no require())
    const extended = extT(key, language);
    if (extended !== key) return extended;
    return (translations[language] as Record<string, string>)[key] ?? key;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, isPending }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within a LanguageProvider");
  return ctx;
}
