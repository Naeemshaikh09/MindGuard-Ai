import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "@/context/LanguageContext";
import { SocketProvider } from "@/context/SocketContext";
import { ThemeProvider } from "@/context/ThemeContext";
import PWARegister from "../components/PWARegister";
import MoodReminder from "../components/MoodReminder";
import BottomNav from "../components/layout/BottomNav";
import { Toaster } from "sonner";
import PushNotificationPrompt from "../components/common/PushNotificationPrompt";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata: Metadata = {
  title: { default: "MindGuard AI — Mental Wellness Platform", template: "%s | MindGuard AI" },
  description: "India's first AI-powered multilingual mental wellness platform. Chat in Hindi, Marathi, English or Hinglish. PHQ-9/GAD-7 assessments, crisis detection, verified therapist booking.",
  keywords: ["mental health India", "AI therapy Hindi", "online counselling India", "mental wellness app", "PHQ-9 GAD-7", "anxiety depression support India", "therapist booking India", "mindguard"],
  manifest: "/manifest.json",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "MindGuard AI" },
  openGraph: {
    title: "MindGuard AI — Mental Wellness Platform",
    description: "India's first AI-powered multilingual mental wellness platform. Anonymous, DPDP-compliant, in your language.",
    type: "website",
    siteName: "MindGuard AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "MindGuard AI",
    description: "AI mental wellness in Hindi, Marathi, English & Hinglish.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#6c63ff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#6c63ff" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="MindGuard AI" />
        <link rel="apple-touch-icon" href="/icon-192.svg" />
        {/* Early redirect script — runs synchronously before React hydrates */}
        <script dangerouslySetInnerHTML={{ __html: `
          (function() {
            var PROTECTED = ['/dashboard','/chat','/bookings','/progress','/journal','/settings','/notifications','/assessment','/report','/upgrade','/vent','/groups','/meditation','/forum','/search','/student','/doctor-dashboard','/doctor-profile','/care-path','/programs','/developer'];
            var path = window.location.pathname;
            var isProtected = PROTECTED.some(function(p) { return path === p || path.startsWith(p + '/'); });
            if (isProtected) {
              var token = localStorage.getItem('mindguard_token') || localStorage.getItem('token') || localStorage.getItem('accessToken');
              if (!token) {
                window.location.replace('/login?redirect=' + encodeURIComponent(path));
              }
            }
          })();
        ` }} />
      </head>
      <body style={{ fontFamily: "var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        <LanguageProvider>
          <ThemeProvider>
          <SocketProvider>
            <PWARegister />
            <MoodReminder />
            <BottomNav />
            <PushNotificationPrompt />
            {children}
            <Toaster position="bottom-right" richColors closeButton />
          </SocketProvider>
          </ThemeProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
