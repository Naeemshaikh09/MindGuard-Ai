import { LockKeyhole, ShieldCheck, Globe2, HeartHandshake } from "lucide-react";
import PageContainer from "../layout/PageContainer";

const ITEMS = [
  {
    icon: LockKeyhole,
    title: "Anonymous by default",
    desc: "No real name required. Your identity stays private — always.",
    color: "bg-violet-50 text-violet-600",
  },
  {
    icon: ShieldCheck,
    title: "DPDP Act 2023 compliant",
    desc: "Your data rights are protected under India's digital privacy law.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Globe2,
    title: "8 Indian languages",
    desc: "Hindi, Marathi, Tamil, Telugu, Bengali, Gujarati, Punjabi & English.",
    color: "bg-sky-50 text-sky-600",
  },
  {
    icon: HeartHandshake,
    title: "AI + Human care",
    desc: "AI for 24/7 support. Verified therapists for when you need more.",
    color: "bg-rose-50 text-rose-600",
  },
];

export default function TrustSection() {
  return (
    <section className="py-16 bg-slate-50/50">
      <PageContainer>
        <div className="mb-10 text-center">
          <p className="text-xs font-600 uppercase tracking-widest text-primary mb-3" style={{ fontWeight: 600 }}>Why MindGuard</p>
          <h2 className="text-3xl text-slate-900 md:text-4xl" style={{ fontWeight: 800 }}>
            Built for India. Built for trust.
          </h2>
          <p className="mt-3 text-slate-500 max-w-xl mx-auto">
            Mental wellness technology should feel safe before it feels smart.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ITEMS.map(item => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="card card-hover p-6">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mb-2 text-sm text-slate-900" style={{ fontWeight: 700 }}>{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-500">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </PageContainer>
    </section>
  );
}
