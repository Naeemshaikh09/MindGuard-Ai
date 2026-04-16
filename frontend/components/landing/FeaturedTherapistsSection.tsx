"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { ArrowRight, CheckCircle2, Star } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";

export default function FeaturedTherapistsSection() {
  const [doctors, setDoctors] = useState<any[]>([]);
  
  useEffect(() => {
    api.get("/doctors?sort=rating&limit=3")
      .then(r => setDoctors(r.data.data.doctors?.slice(0, 3) || []))
      .catch(() => {});
  }, []);
  
  if (doctors.length === 0) return null;
  
  return (
    <section className="py-14 bg-slate-50/60 border-t border-slate-100">
      <PageContainer>
        <div className="text-center mb-8">
          <p className="text-xs uppercase tracking-widest text-primary mb-2" style={{ fontWeight: 600 }}>
            Verified professionals
          </p>
          <h2 className="text-2xl text-slate-900" style={{ fontWeight: 800 }}>
            Meet our top therapists
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            All professionals are identity-verified and credential-checked by our team.
          </p>
        </div>
        
        <div className="grid gap-4 sm:grid-cols-3 max-w-3xl mx-auto">
          {doctors.map(doc => (
            <div key={doc._id} className="rounded-2xl border border-slate-100 bg-white p-5 text-center">
              <div className="relative mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 overflow-hidden">
                {doc.photo && (doc.photo.startsWith("http://") || doc.photo.startsWith("https://")) ? (
                  <img src={doc.photo} alt={doc.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-2xl text-slate-400" style={{ fontWeight: 800 }}>
                    {doc.name?.charAt(0)}
                  </span>
                )}
                {doc.isVerified && (
                  <div className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 border-2 border-white">
                    <CheckCircle2 className="h-3 w-3 text-white" />
                  </div>
                )}
              </div>
              
              <p className="text-sm text-slate-900 mb-0.5" style={{ fontWeight: 700 }}>
                {doc.name}
              </p>
              <p className="text-xs text-slate-500 capitalize mb-2">
                {doc.category?.replace("_", " ")}
              </p>
              
              <div className="flex items-center justify-center gap-1 mb-3">
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span className="text-xs text-slate-700" style={{ fontWeight: 700 }}>
                  {doc.rating}
                </span>
                <span className="text-[10px] text-slate-400">
                  ({doc.reviewCount})
                </span>
              </div>
              
              <div className="flex flex-wrap justify-center gap-1 mb-3">
                {doc.specializations?.slice(0, 2).map((s: string) => (
                  <span 
                    key={s} 
                    className="rounded-full bg-primary/8 px-2 py-0.5 text-[10px] text-primary" 
                    style={{ fontWeight: 600 }}
                  >
                    {s}
                  </span>
                ))}
              </div>
              
              <p className="text-xs text-slate-500 mb-3">
                Starting ₹{doc.sessionFees?.thirtyMin}/30min
              </p>
              
              <Link href={`/doctors/${doc._id}`}>
                <Button 
                  size="sm" 
                  variant="outline" 
                  className="w-full h-8 rounded-xl text-xs border-slate-200" 
                  style={{ fontWeight: 600 }}
                >
                  View Profile
                </Button>
              </Link>
            </div>
          ))}
        </div>
        
        <div className="text-center mt-6">
          <Link href="/doctors">
            <Button 
              variant="outline" 
              className="h-10 rounded-xl px-8 text-sm border-slate-200 gap-2" 
              style={{ fontWeight: 600 }}
            >
              View All Therapists <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </PageContainer>
    </section>
  );
}
