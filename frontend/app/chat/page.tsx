"use client";

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import ChatWindow from "@/components/chat/ChatWindow";
import SupportPanel from "@/components/chat/SupportPanel";
import AuthGuard from "@/components/auth/AuthGuard";
import ErrorBoundary from "@/components/common/ErrorBoundary";

export default function ChatPage() {
  return (
    <AuthGuard>
      <main data-testid="chat-page" className="flex min-h-screen flex-col bg-slate-50/50">
        <Navbar />
        <section className="flex flex-1 flex-col py-4">
          <PageContainer className="flex flex-1 flex-col">
            <div className="mb-4">
              <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>AI Chat</h1>
              <p className="text-xs text-slate-500">
                Talk in Hindi, Marathi, English or Hinglish — the AI understands and responds in your language.
              </p>
            </div>
            <div className="grid flex-1 gap-4 xl:grid-cols-[1.3fr_0.7fr]" style={{ minHeight: "600px" }}>
              <ErrorBoundary>
                <ChatWindow />
              </ErrorBoundary>
              <ErrorBoundary>
                <SupportPanel />
              </ErrorBoundary>
            </div>
          </PageContainer>
        </section>
      </main>
    </AuthGuard>
  );
}
