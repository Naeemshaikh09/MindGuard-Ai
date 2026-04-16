"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Calendar, MessageSquare, Clock, Shield, Lock } from "lucide-react";
import TrustBar from "@/components/shared/TrustBar";

type NextSlot = { date: string; time: string; day: string };

type SessionFees = {
  thirtyMin: number;
  fortyFiveMin: number;
  sixtyMin: number;
};

export default function BookingPanel({
  doctorId,
  sessionFees,
  nextSlots,
  slotsLoading,
}: {
  doctorId: string;
  sessionFees: SessionFees;
  nextSlots: NextSlot[];
  slotsLoading: boolean;
}) {
  return (
    <div className="lg:sticky lg:top-8 lg:h-fit">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-lg">
        <div className="space-y-6">
          {/* Pricing */}
          <div>
            <h3 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 800 }}>
              Session Pricing
            </h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="text-sm text-slate-600" style={{ fontWeight: 600 }}>
                  30 minutes
                </span>
                <span className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                  ₹{sessionFees.thirtyMin}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                <span className="text-sm text-slate-600" style={{ fontWeight: 600 }}>
                  45 minutes
                </span>
                <span className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
                  ₹{sessionFees.fortyFiveMin}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-primary/5 rounded-xl border border-primary/20">
                <span className="text-sm text-primary" style={{ fontWeight: 600 }}>
                  60 minutes
                </span>
                <div className="text-right">
                  <span className="text-lg text-primary" style={{ fontWeight: 800 }}>
                    ₹{sessionFees.sixtyMin}
                  </span>
                  <p className="text-xs text-primary/70">Most popular</p>
                </div>
              </div>
            </div>
          </div>

          {/* Next Available Slots */}
          <div>
            <h4 className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>
              Next Available
            </h4>
            {slotsLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-10 bg-slate-200 rounded-lg animate-pulse" />
                ))}
              </div>
            ) : nextSlots.length > 0 ? (
              <div className="space-y-2">
                {nextSlots.slice(0, 3).map((slot, i) => (
                  <div 
                    key={i} 
                    className="flex items-center justify-between p-3 bg-emerald-50 rounded-xl border border-emerald-200"
                  >
                    <div>
                      <p className="text-sm text-emerald-900" style={{ fontWeight: 600 }}>
                        {slot.day}
                      </p>
                      <p className="text-xs text-emerald-600">
                        {new Date(slot.date).toLocaleDateString('en-IN', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </p>
                    </div>
                    <span className="text-sm text-emerald-700" style={{ fontWeight: 700 }}>
                      {slot.time}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 text-center py-4">
                No slots available this week
              </p>
            )}
          </div>

          {/* CTA Buttons */}
          <div className="space-y-3">
            <Link href={`/doctors/${doctorId}/book`}>
              <Button 
                className="w-full h-14 rounded-2xl text-base gradient-brand border-0 shadow-brand hover:shadow-xl hover:scale-105 transition-all duration-300 gap-3 group" 
                style={{ fontWeight: 700 }}
              >
                <Calendar className="h-5 w-5" />
                Book Session
                <span className="group-hover:translate-x-1 transition-transform">→</span>
              </Button>
            </Link>
            
            <Button 
              variant="outline" 
              className="w-full h-12 rounded-xl text-sm border-slate-200 hover:bg-slate-50 gap-2" 
              style={{ fontWeight: 600 }}
            >
              <MessageSquare className="h-4 w-4" />
              Send Message
            </Button>
          </div>

          {/* Trust Indicators */}
          <div className="pt-4 border-t border-slate-200">
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-3 bg-slate-50 rounded-xl">
                <Shield className="h-5 w-5 text-blue-500 mx-auto mb-1" />
                <p className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                  Verified
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl">
                <Lock className="h-5 w-5 text-green-500 mx-auto mb-1" />
                <p className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                  Encrypted
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Trust Bar */}
      <div className="mt-6">
        <TrustBar variant="compact" />
      </div>
    </div>
  );
}
