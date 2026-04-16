"use client";

import { Star } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";

const TESTIMONIALS = [
  { 
    text: "MindGuard helped me understand my anxiety and find the right therapist. The Hindi support made it so much easier.", 
    name: "Priya S.", 
    role: "Student, Mumbai", 
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Priya&backgroundColor=ffd5dc" 
  },
  { 
    text: "The AI chat is available at 2am when I need it most. It actually understands Hinglish!", 
    name: "Rahul M.", 
    role: "Software Engineer, Bangalore", 
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Rahul&backgroundColor=b6e3f4" 
  },
  { 
    text: "As a therapist, the AI intake summaries save me 20 minutes per session. My patients love it too.", 
    name: "Dr. Ananya K.", 
    role: "Psychologist, Chennai", 
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ananya&backgroundColor=c1f0c8" 
  },
];

export default function TestimonialsSection() {
  return (
    <section className="py-20 lg:py-28">
      <PageContainer>
        <div className="text-center mb-14">
          <p className="text-sm uppercase tracking-wider text-primary mb-3" style={{ fontWeight: 700 }}>
            Testimonials
          </p>
          <h2 className="text-4xl lg:text-5xl text-slate-900 mb-4" style={{ fontWeight: 900 }}>
            What people are saying
          </h2>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            Real stories from real people who found support with MindGuard
          </p>
        </div>
        
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto">
          {TESTIMONIALS.map((t, index) => (
            <div 
              key={t.name} 
              className="group relative rounded-3xl border-2 border-slate-200/60 bg-white p-8 hover:border-primary/30 hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
              style={{ animationDelay: `${index * 150}ms` }}
            >
              {/* Quote icon */}
              <div className="absolute top-6 right-6 text-6xl text-primary/10 leading-none" style={{ fontWeight: 900 }}>
                "
              </div>
              
              <div className="relative">
                {/* Star rating */}
                <div className="flex gap-1 mb-5">
                  {[1,2,3,4,5].map(i => (
                    <Star key={i} className="h-5 w-5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                
                {/* Testimonial text */}
                <p className="text-base text-slate-700 leading-relaxed mb-6" style={{ fontWeight: 500 }}>
                  "{t.text}"
                </p>
                
                {/* Author */}
                <div className="flex items-center gap-4 pt-4 border-t border-slate-100">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 overflow-hidden ring-2 ring-white shadow-sm">
                    <img src={t.avatar} alt={t.name} className="h-full w-full" loading="lazy" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-900 mb-0.5" style={{ fontWeight: 700 }}>
                      {t.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {t.role}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PageContainer>
    </section>
  );
}
