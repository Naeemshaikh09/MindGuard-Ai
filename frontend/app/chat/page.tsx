"use client";

/**
 * Chat page — v2
 * Fluid layout: fills viewport height so ChatWindow can grow/shrink with keyboard.
 * Per design.md §6: fixed header + scrollable message area + fixed composer.
 */

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import ChatWindow from "@/components/chat/ChatWindow";
import SupportPanel from "@/components/chat/SupportPanel";
import AuthGuard from "@/components/auth/AuthGuard";
import ErrorBoundary from "@/components/common/ErrorBoundary";

export default function ChatPage() {
  return (
    <AuthGuard>
      <main
        data-testid="chat-page"
        className="flex flex-col bg-slate-50/50"
        // Fill viewport height so the chat window can use flex-1 properly
        style={{ minHeight: "100dvh" }}
      >
        <Navbar />
        {/* flex-1 so this section fills remaining height after Navbar */}
        <section className="flex flex-1 flex-col py-4">
          <PageContainer className="flex flex-1 flex-col">
            <div className="mb-4">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>AI Chat</h1>
              <p className="text-xs text-slate-500">
                Talk in Hindi, Marathi, English or Hinglish — the AI understands and responds in your language.
              </p>
            </div>
            {/*
              Grid: on xl screens, chat (1.3fr) + support panel (0.7fr) side by side.
              flex-1 + min-h-0 ensures the grid fills available height without overflow.
            */}
            <div
              className="grid flex-1 gap-4 xl:grid-cols-[1.3fr_0.7fr]"
              style={{ minHeight: 0 }}
            >
              <ErrorBoundary>
                <ChatWindow />
              </ErrorBoundary>
              {/* Support panel: hidden on mobile (xl:block), visible on desktop */}
              <div className="hidden xl:block">
                <ErrorBoundary>
                  <SupportPanel />
                </ErrorBoundary>
              </div>
            </div>
          </PageContainer>
        </section>
      </main>
    </AuthGuard>
  );
}
