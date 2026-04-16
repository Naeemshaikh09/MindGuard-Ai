"use client";

/**
 * Chat page — Optimized with dynamic imports
 * Lazy loads ChatWindow and SupportPanel for better performance
 */

import dynamic from "next/dynamic";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import ErrorBoundary from "@/components/common/ErrorBoundary";
import CrisisBanner from "@/components/shared/CrisisBanner";
import { Shield, MessageSquare, Brain, Clock } from "lucide-react";

// ============================================================================
// DYNAMIC IMPORTS - Lazy load heavy components
// ============================================================================

// ChatWindow - loads after initial render (heavy component with SSE streaming)
const ChatWindow = dynamic(
  () => import("@/components/chat/ChatWindow"),
  {
    loading: () => (
      <div className="flex flex-col rounded-[2.5rem] border border-slate-200 bg-white shadow-xl overflow-hidden animate-pulse" style={{ minHeight: "520px", height: "100%" }}>
        {/* Header skeleton */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 bg-slate-200 rounded-2xl" />
            <div className="space-y-2">
              <div className="h-4 bg-slate-200 rounded w-24" />
              <div className="h-3 bg-slate-200 rounded w-32" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-8 w-16 bg-slate-200 rounded-xl" />
            <div className="h-8 w-20 bg-slate-200 rounded-2xl" />
          </div>
        </div>
        
        {/* Quick prompts skeleton */}
        <div className="shrink-0 flex flex-wrap gap-2 border-b border-slate-50 px-5 py-3">
          {[1,2,3,4].map(i => (
            <div key={i} className="h-7 w-24 bg-slate-200 rounded-full" />
          ))}
        </div>
        
        {/* Messages skeleton */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-4">
            {[1,2,3].map(i => (
              <div key={i} className="flex items-end gap-3">
                <div className="h-8 w-8 bg-slate-200 rounded-xl" />
                <div className="flex-1 max-w-md">
                  <div className="h-20 bg-slate-200 rounded-[1.5rem]" />
                </div>
              </div>
            ))}
          </div>
        </div>
        
        {/* Input skeleton */}
        <div className="shrink-0 border-t border-slate-100 bg-white px-5 py-4">
          <div className="h-12 bg-slate-200 rounded-2xl" />
        </div>
      </div>
    ),
    ssr: false
  }
);

// SupportPanel - loads after ChatWindow (below fold on mobile)
const SupportPanel = dynamic(
  () => import("@/components/chat/SupportPanel"),
  {
    loading: () => (
      <div className="space-y-4 animate-pulse">
        {[1,2,3].map(i => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="h-4 bg-slate-200 rounded w-32 mb-3" />
            <div className="space-y-2">
              <div className="h-3 bg-slate-200 rounded w-full" />
              <div className="h-3 bg-slate-200 rounded w-3/4" />
            </div>
          </div>
        ))}
      </div>
    ),
    ssr: false
  }
);

// ============================================================================
// MAIN COMPONENT
// ============================================================================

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
              {/* Main Chat Area - Lazy Loaded */}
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
              
              {/* Support Panel - Lazy Loaded */}
              <div className="xl:w-80 xl:shrink-0">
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
