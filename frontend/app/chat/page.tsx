"use client";

/**
 * Chat page — Enhanced v3
 * Professional design with crisis banner, trust indicators, and better visual hierarchy
 */

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import ChatWindow from "@/components/chat/ChatWindow";
import SupportPanel from "@/components/chat/SupportPanel";
import AuthGuard from "@/components/auth/AuthGuard";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import CrisisBanner from "@/components/shared/CrisisBanner";
import { Shield, MessageSquare, Brain, Clock } from "lucide-react";
import UsageCounter from "@/components/chat/UsageCounter";

export default function ChatPage() {
  return (
    <AuthGuard>
      <main
        data-testid="chat-page"
        className="flex flex-col bg-gradient-to-br from-slate-50 via-white to-purple-50/20"
        style={{ minHeight: "100dvh" }}
      >
        <Navbar />
        
        {/* Crisis Banner - Always visible at top */}
        <div className="border-b border-slate-100 bg-white shadow-sm">
          <PageContainer>
            <div className="py-3">
              <CrisisBanner variant="info" className="max-w-4xl mx-auto" />
            </div>
          </PageContainer>
        </div>
        
        <section className="flex flex-1 flex-col py-6">
          <PageContainer className="flex flex-1 flex-col">
            {/* Enhanced Header */}
            <div className="mb-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
                  <MessageSquare className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl text-slate-900 mb-1" style={{ fontWeight: 900 }}>AI Mental Health Support</h1>
                  <p className="text-sm text-slate-600">
                    24/7 multilingual support in Hindi, Marathi, English & Hinglish
                  </p>
                </div>
              </div>
              
              {/* Trust indicators */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500">
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <Shield className="h-3.5 w-3.5 text-emerald-600" />
                  </div>
                  <span>100% Anonymous</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-lg bg-blue-100 flex items-center justify-center">
                    <Brain className="h-3.5 w-3.5 text-blue-600" />
                  </div>
                  <span>Crisis Detection</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-6 w-6 rounded-lg bg-purple-100 flex items-center justify-center">
                    <Clock className="h-3.5 w-3.5 text-purple-600" />
                  </div>
                  <span>Available 24/7</span>
                </div>
              </div>
            </div>
            
            {/* Chat Layout */}
            <div
              className="flex flex-1 flex-col gap-6 xl:flex-row"
              style={{ minHeight: 0 }}
            >
              {/* Main Chat Area */}
              <div className="flex-1 relative" style={{ minHeight: 0 }}>
                {/* Background decoration */}
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br from-purple-100/40 to-blue-100/40 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-gradient-to-br from-violet-100/40 to-pink-100/40 rounded-full blur-2xl pointer-events-none" />
                
                <div className="relative">
                  <ErrorBoundary>
                    <ChatWindow />
                  </ErrorBoundary>
                </div>
              </div>
              
              {/* Support Panel */}
              <div className="xl:w-80 xl:shrink-0 space-y-4">
                {/* Usage Counter */}
                <UsageCounter />
                
                <ErrorBoundary>
                  <SupportPanel />
                </ErrorBoundary>
              </div>
            </div>
            
            {/* Footer Trust Message */}
            <div className="mt-6 text-center">
              <p className="text-xs text-slate-400">
                Your conversations are encrypted and anonymous. We're here to support you.
              </p>
            </div>
          </PageContainer>
        </section>
      </main>
    </AuthGuard>
  );
}
