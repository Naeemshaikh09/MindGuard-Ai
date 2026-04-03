"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import WelcomeCard from "@/components/onboarding/WelcomeCard";
import ConsentCard from "@/components/onboarding/ConsentCard";
import ProfileSetup from "@/components/onboarding/ProfileSetup";
import OnboardingExtended from "@/components/onboarding/OnboardingExtended";

const STEPS = ["Welcome", "Privacy", "Profile", "Your Needs", "Preferences"];

export default function OnboardingPage() {
  const [step, setStep] = useState(1);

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

          {step === 1 && <WelcomeCard onNext={() => setStep(2)} />}
          {step === 2 && <ConsentCard onBack={() => setStep(1)} onNext={() => setStep(3)} />}
          {step === 3 && <ProfileSetup onBack={() => setStep(2)} onNext={() => setStep(4)} />}
          {step === 4 && <OnboardingExtended step={4} onBack={() => setStep(3)} onNext={() => setStep(5)} />}
          {step === 5 && <OnboardingExtended step={5} onBack={() => setStep(4)} onNext={() => {}} />}
        </PageContainer>
      </section>
    </main>
  );
}
