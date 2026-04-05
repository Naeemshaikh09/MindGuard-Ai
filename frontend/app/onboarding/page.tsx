"use client";
// Item 18: Onboarding progress persistence — saves step to localStorage

import { useState, useEffect } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import WelcomeCard from "@/components/onboarding/WelcomeCard";
import ConsentCard from "@/components/onboarding/ConsentCard";
import ProfileSetup from "@/components/onboarding/ProfileSetup";
import OnboardingExtended from "@/components/onboarding/OnboardingExtended";

const STEPS = ["Welcome", "Privacy", "Profile", "Your Needs", "Preferences"];
const STORAGE_KEY = "onboarding_step";

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [mounted, setMounted] = useState(false);

  // Restore progress on mount
  useEffect(() => {
    // Support ?reset=1 for test environments — forces step 1
    const url = new URL(window.location.href);
    if (url.searchParams.get('reset') === '1') {
      localStorage.removeItem(STORAGE_KEY);
      setMounted(true);
      return;
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const n = parseInt(saved, 10);
      if (n >= 1 && n <= STEPS.length) setStep(n);
    }
    setMounted(true);
  }, []);

  const goTo = (n: number) => {
    setStep(n);
    localStorage.setItem(STORAGE_KEY, String(n));
  };

  const finish = () => {
    localStorage.removeItem(STORAGE_KEY);
  };

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-slate-50/50">
      <Navbar />
      <section className="py-10 md:py-16">
        <PageContainer>
          {/* Progress stepper */}
          <div className="mx-auto mb-8 max-w-2xl">
            <div className="flex items-center gap-1.5 mb-3">
              {STEPS.map((_, i) => (
                <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${step > i ? "bg-primary" : step === i + 1 ? "bg-primary/60" : "bg-slate-200"}`} />
              ))}
            </div>
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400" style={{ fontWeight: 500 }}>
                Step {step} of {STEPS.length} — {STEPS[step - 1]}
              </p>
              <p className="text-xs text-slate-400">{Math.round((step / STEPS.length) * 100)}% complete</p>
            </div>
          </div>

          {step === 1 && <WelcomeCard onNext={() => goTo(2)} />}
          {step === 2 && <ConsentCard onBack={() => goTo(1)} onNext={() => goTo(3)} />}
          {step === 3 && <ProfileSetup onBack={() => goTo(2)} onNext={() => goTo(4)} />}
          {step === 4 && <OnboardingExtended step={4} onBack={() => goTo(3)} onNext={() => goTo(5)} />}
          {step === 5 && <OnboardingExtended step={5} onBack={() => goTo(4)} onNext={finish} />}
        </PageContainer>
      </section>
    </main>
  );
}
