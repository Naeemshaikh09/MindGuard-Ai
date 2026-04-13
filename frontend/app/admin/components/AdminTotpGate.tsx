"use client";
import { useState, useEffect } from "react";
import { getTotpToken, setTotpToken, getStoredUser } from "@/lib/storage";
import { Shield } from "lucide-react";

interface Props { children: React.ReactNode; }

export default function AdminTotpGate({ children }: Props) {
  const [verified, setVerified] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    // In development, skip 2FA gate for developer/admin roles
    const user = getStoredUser();
    const isDev = process.env.NODE_ENV === "development";
    const isDevRole = user?.role === "developer" || user?.role === "admin";
    if (isDev && isDevRole) { setVerified(true); return; }

    const existing = getTotpToken();
    setVerified(!!existing);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.replace(/\s/g, "");
    if (trimmed.length !== 6 || !/^\d{6}$/.test(trimmed)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setTotpToken(trimmed);
    setVerified(true);
  };

  if (verified === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  if (verified) return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 mb-3">
            <Shield className="h-6 w-6 text-violet-600" />
          </div>
          <h1 className="text-base text-slate-900" style={{ fontWeight: 800 }}>Admin 2FA Required</h1>
          <p className="text-xs text-slate-500 mt-1 text-center">
            Enter the 6-digit code from your authenticator app.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            value={code}
            onChange={e => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
            placeholder="• • • • • •"
            maxLength={6}
            autoFocus
            className="w-full h-14 rounded-xl border border-slate-200 px-4 text-center text-2xl font-mono tracking-[0.4em] outline-none focus:border-violet-400"
          />
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
          <button type="submit" disabled={code.length !== 6}
            className="w-full rounded-xl bg-violet-600 py-3 text-sm text-white hover:bg-violet-700 disabled:opacity-50"
            style={{ fontWeight: 700 }}>
            Verify & Enter Admin Console
          </button>
        </form>
      </div>
    </div>
  );
}

interface Props {
  children: React.ReactNode;
}

export default function AdminTotpGate({ children }: Props) {
  // Start as null (unknown) to avoid flash of gate or content
  const [verified, setVerified] = useState<boolean | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const existing = getTotpToken();
    setVerified(!!existing);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.replace(/\s/g, "");
    if (trimmed.length !== 6 || !/^\d{6}$/.test(trimmed)) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    setTotpToken(trimmed);
    setVerified(true);
  };

  // Still checking — show nothing to prevent premature API calls
  if (verified === null) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  if (verified) return <>{children}</>;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 mb-3">
            <Shield className="h-6 w-6 text-violet-600" />
          </div>
          <h1 className="text-base text-slate-900" style={{ fontWeight: 800 }}>Admin 2FA Required</h1>
          <p className="text-xs text-slate-500 mt-1 text-center">
            Enter the 6-digit code from your authenticator app to access the admin console.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            value={code}
            onChange={e => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
            placeholder="• • • • • •"
            maxLength={6}
            autoFocus
            className="w-full h-14 rounded-xl border border-slate-200 px-4 text-center text-2xl font-mono tracking-[0.4em] outline-none focus:border-violet-400"
            data-testid="totp-input"
          />
          {error && <p className="text-xs text-red-500 text-center">{error}</p>}
          <button
            type="submit"
            disabled={code.length !== 6}
            className="w-full rounded-xl bg-violet-600 py-3 text-sm text-white hover:bg-violet-700 disabled:opacity-50 transition-colors"
            style={{ fontWeight: 700 }}
            data-testid="totp-submit"
          >
            Verify & Enter Admin Console
          </button>
        </form>

        <p className="mt-4 text-center text-[10px] text-slate-400">
          Get the code from Google Authenticator.<br />
          Run <span className="font-mono bg-slate-100 px-1 rounded">node utils/enableAdmin2FA.js</span> if not set up.
        </p>
      </div>
    </div>
  );
}
