import PageContainer from "../layout/PageContainer";

const STEPS = [
  { step: "01", title: "Take the AI screening", desc: "PHQ-9, GAD-7, stress & sleep assessment in your language. Takes 5 minutes." },
  { step: "02", title: "Get matched", desc: "AI analyzes your results and suggests the right type of support — AI chat or verified therapist." },
  { step: "03", title: "Start your journey", desc: "Chat with AI 24/7, book a therapist session, or join peer support groups." },
  { step: "04", title: "Track your progress", desc: "See your mood trends, assessment history, and session reports over time." },
];

export default function EthicsSection() {
  return (
    <section id="how-it-works" className="py-16 bg-slate-50/50">
      <PageContainer>
        <div className="mb-10 text-center">
          <p className="text-xs uppercase tracking-widest text-primary mb-3" style={{ fontWeight: 600 }}>How It Works</p>
          <h2 className="text-3xl text-slate-900 md:text-4xl" style={{ fontWeight: 800 }}>
            From screening to support in minutes
          </h2>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <div key={s.step} className="relative">
              {i < STEPS.length - 1 && (
                <div className="absolute top-5 left-full hidden h-px w-full bg-gradient-to-r from-slate-200 to-transparent lg:block" style={{ zIndex: 0 }} />
              )}
              <div className="relative card p-5">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-sm text-primary" style={{ fontWeight: 800 }}>
                  {s.step}
                </div>
                <h3 className="mb-2 text-sm text-slate-900" style={{ fontWeight: 700 }}>{s.title}</h3>
                <p className="text-xs leading-relaxed text-slate-500">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Ethics note */}
        <div className="mt-10 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-800 text-center">
            <span style={{ fontWeight: 700 }}>Important:</span> MindGuard AI supports reflection and early guidance. It does not replace licensed professionals. In emergencies, please contact{" "}
            <span style={{ fontWeight: 700 }}>iCall: 9152987821</span> or{" "}
            <span style={{ fontWeight: 700 }}>Emergency: 112</span>.
          </p>
        </div>
      </PageContainer>
    </section>
  );
}
