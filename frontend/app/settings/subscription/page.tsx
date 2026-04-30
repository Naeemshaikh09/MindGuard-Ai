"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuthGuard from "@/components/auth/AuthGuard";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import SubscriptionManager from "@/components/settings/SubscriptionManager";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function SubscriptionSettingsPage() {
  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-20">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-4xl mx-auto">
            {/* Header */}
            <div className="mb-6">
              <Link 
                href="/profile" 
                className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors mb-4"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Profile
              </Link>
              <h1 className="text-2xl font-bold text-slate-900 mb-2">
                Subscription Management
              </h1>
              <p className="text-sm text-slate-600">
                Manage your MindGuard subscription, view usage, and update your plan.
              </p>
            </div>

            {/* Subscription Manager Component */}
            <SubscriptionManager />
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}