import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import BreathingExercise from "@/components/resources/BreathingExercise";
import GroundingCard from "@/components/resources/GroundingCard";
import HelplineCard from "@/components/resources/HelplineCard";
import SupportOptions from "@/components/resources/SupportOptions";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export default function ResourcesPage() {
  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-6">
          <div className="mb-6">
            <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Support Resources</h1>
            <p className="text-xs text-slate-500">Guided calming tools, grounding techniques, and immediate support pathways.</p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <BreathingExercise />
            <GroundingCard />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <SupportOptions />
            <HelplineCard />
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500 text-center">
              Need to talk to a verified therapist?{" "}
              <Link href="/therapist" className="text-primary hover:underline inline-flex items-center gap-1" style={{ fontWeight: 600 }}>
                Find free helplines <ArrowRight className="h-3 w-3" />
              </Link>
            </p>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}
