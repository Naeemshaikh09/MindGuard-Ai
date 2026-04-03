import Link from "next/link";
import { ArrowRight } from "lucide-react";
import PageContainer from "../layout/PageContainer";
import { FEATURE_PREVIEW } from "@/lib/constants";

const COLORS = [
  "bg-violet-50 text-violet-600",
  "bg-indigo-50 text-indigo-600",
  "bg-sky-50 text-sky-600",
  "bg-rose-50 text-rose-600",
  "bg-amber-50 text-amber-600",
  "bg-emerald-50 text-emerald-600",
  "bg-teal-50 text-teal-600",
  "bg-pink-50 text-pink-600",
];

export default function FeaturePreview() {
  return (
    <section id="features" className="py-16">
      <PageContainer>
        <div className="mb-10 text-center">
          <p className="text-xs uppercase tracking-widest text-primary mb-3" style={{ fontWeight: 600 }}>Platform Features</p>
          <h2 className="text-3xl text-slate-900 md:text-4xl" style={{ fontWeight: 800 }}>
            Everything you need for mental wellness
          </h2>
          <p className="mt-3 text-slate-500 max-w-xl mx-auto">
            From AI chat to verified therapist booking — all in one platform, in your language.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURE_PREVIEW.map((feature, i) => (
            <div key={feature.title} className="card card-hover p-5 group">
              <div className={`mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs ${COLORS[i % COLORS.length]}`} style={{ fontWeight: 700 }}>
                {String(i + 1).padStart(2, "0")}
              </div>
              <h3 className="mb-1.5 text-sm text-slate-900" style={{ fontWeight: 700 }}>{feature.title}</h3>
              <p className="text-xs leading-relaxed text-slate-500">{feature.description}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link href="/onboarding" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline" style={{ fontWeight: 600 }}>
            Get started for free <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </PageContainer>
    </section>
  );
}
