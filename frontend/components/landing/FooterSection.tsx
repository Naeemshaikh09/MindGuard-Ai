"use client";

import Link from "next/link";
import { Shield } from "lucide-react";
import PageContainer from "@/components/layout/PageContainer";

export default function FooterSection() {
  return (
    <footer className="border-t-2 border-slate-200/60 bg-slate-50 py-12">
      <PageContainer>
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl gradient-brand shadow-brand">
                <span className="text-xl">🧠</span>
              </div>
              <div>
                <p className="text-base text-slate-900" style={{ fontWeight: 800 }}>
                  MindGuard AI
                </p>
                <p className="text-xs text-slate-500">
                  Mental Wellness Platform
                </p>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed mb-4">
              India's most trusted mental health platform. Anonymous, secure, and always here for you.
            </p>
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-100">
                <Shield className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <span className="text-xs text-slate-600" style={{ fontWeight: 600 }}>
                DPDP Act 2023 Compliant
              </span>
            </div>
          </div>

          {/* Product */}
          <div>
            <h3 className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>
              Product
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/chat" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  AI Chat
                </Link>
              </li>
              <li>
                <Link href="/doctors" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Find Therapist
                </Link>
              </li>
              <li>
                <Link href="/assessment" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Assessment
                </Link>
              </li>
              <li>
                <Link href="/pricing" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>
              Company
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/for-doctors" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  For Doctors
                </Link>
              </li>
              <li>
                <Link href="/for-institutions" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  For Organizations
                </Link>
              </li>
              <li>
                <Link href="/resources" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Resources
                </Link>
              </li>
              <li>
                <Link href="/therapist" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Crisis Helplines
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-sm text-slate-900 mb-4" style={{ fontWeight: 700 }}>
              Legal
            </h3>
            <ul className="space-y-2.5">
              <li>
                <Link href="/profile" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  Cookie Policy
                </Link>
              </li>
              <li>
                <Link href="/profile" className="text-sm text-slate-600 hover:text-primary transition-colors">
                  DPDP Compliance
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-slate-500">
            © 2026 MindGuard AI. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <span className="text-xs text-slate-400">Made with ❤️ in India</span>
          </div>
        </div>
      </PageContainer>
    </footer>
  );
}
