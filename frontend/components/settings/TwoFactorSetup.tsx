"use client";

import { useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, ShieldCheck, QrCode, KeyRound, AlertTriangle } from "lucide-react";
import { toast } from "@/lib/toast";
import BackupCodes from "./BackupCodes";

type Props = {
  enabled: boolean;
  required: boolean; // true for admins
  onStatusChange: (enabled: boolean) => void;
};

export default function TwoFactorSetup({ enabled, required, onStatusChange }: Props) {
  const [step, setStep] = useState<"idle" | "setup" | "verify" | "disable">("idle");
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [showBackupCodes, setShowBackupCodes] = useState(false);

  const startSetup = async () => {
    setLoading(true);
    try {
      const res = await api.post("/2fa/setup");
      setQrCode(res.data.data.qrCode);
      setSecret(res.data.data.secret);
      setStep("setup");
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Failed to start 2FA setup.");
    } finally { setLoading(false); }
  };

  const verifyAndEnable = async () => {
    if (!token.trim()) return;
    setLoading(true);
    try {
      await api.post("/2fa/verify", { token });
      toast.success("2FA enabled successfully!");
      setStep("idle");
      setToken("");
      onStatusChange(true);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Invalid code. Try again.");
    } finally { setLoading(false); }
  };

  const disableConfirm = async () => {
    if (!token.trim()) return;
    setLoading(true);
    try {
      await api.post("/2fa/disable", { token });
      toast.success("2FA disabled.");
      setStep("idle");
      setToken("");
      onStatusChange(false);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Invalid code.");
    } finally { setLoading(false); }
  };

  return (
    <div className="card p-5">
      <div className="flex items-start gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${enabled ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"}`}>
          {enabled ? <ShieldCheck className="h-4 w-4" /> : <Shield className="h-4 w-4" />}
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Two-Factor Authentication</p>
            {enabled && (
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700" style={{ fontWeight: 600 }}>Active</span>
            )}
            {required && !enabled && (
              <span className="flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] text-amber-700" style={{ fontWeight: 600 }}>
                <AlertTriangle className="h-2.5 w-2.5" /> Required
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mb-3">
            {enabled
              ? "Your account is protected with an authenticator app."
              : "Add an extra layer of security using Google Authenticator or Authy."}
          </p>

          {step === "idle" && (
            <div className="space-y-3">
              <div className="flex gap-2">
                {!enabled ? (
                  <Button size="sm" onClick={startSetup} disabled={loading}
                    className="h-8 rounded-lg text-xs gradient-brand border-0 shadow-brand hover:opacity-90" style={{ fontWeight: 700 }}>
                    <QrCode className="h-3.5 w-3.5 mr-1.5" />
                    {loading ? "Setting up..." : "Enable 2FA"}
                  </Button>
                ) : (
                  <>
                    <Button size="sm" variant="outline" onClick={() => setShowBackupCodes(!showBackupCodes)}
                      className="h-8 rounded-lg text-xs border-slate-200" style={{ fontWeight: 600 }}>
                      <KeyRound className="h-3.5 w-3.5 mr-1.5" />
                      {showBackupCodes ? "Hide" : "Backup Codes"}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setStep("disable")}
                      className="h-8 rounded-lg text-xs border-red-200 text-red-500 hover:bg-red-50" style={{ fontWeight: 600 }}>
                      Disable 2FA
                    </Button>
                  </>
                )}
              </div>
              
              {/* Backup Codes Section */}
              {enabled && showBackupCodes && (
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <BackupCodes />
                </div>
              )}
            </div>
          )}

          {step === "setup" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-slate-700 mb-3" style={{ fontWeight: 600 }}>
                  1. Open Google Authenticator or Authy
                </p>
                <p className="text-xs text-slate-700 mb-3" style={{ fontWeight: 600 }}>
                  2. Scan this QR code:
                </p>
                {qrCode && (
                  <div className="flex justify-center mb-3">
                    <img src={qrCode} alt="2FA QR Code" className="h-40 w-40 rounded-lg border border-slate-200" />
                  </div>
                )}
                <p className="text-xs text-slate-500 mb-1">Or enter manually:</p>
                <code className="block rounded-lg bg-slate-100 px-3 py-2 text-xs text-slate-700 break-all" style={{ fontFamily: "monospace" }}>
                  {secret}
                </code>
              </div>
              <div>
                <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 600 }}>
                  3. Enter the 6-digit code from your app:
                </p>
                <div className="flex gap-2">
                  <Input
                    value={token}
                    onChange={e => setToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    maxLength={6}
                    className="h-9 w-32 rounded-lg border-slate-200 bg-white text-center text-lg tracking-widest font-mono"
                    onKeyDown={e => { if (e.key === "Enter") verifyAndEnable(); }}
                  />
                  <Button onClick={verifyAndEnable} disabled={loading || token.length !== 6}
                    className="h-9 rounded-lg px-4 text-xs gradient-brand border-0" style={{ fontWeight: 700 }}>
                    {loading ? "Verifying..." : "Verify & Enable"}
                  </Button>
                  <Button variant="outline" onClick={() => { setStep("idle"); setToken(""); }}
                    className="h-9 rounded-lg px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}

          {step === "disable" && (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">Enter your current 2FA code to disable:</p>
              <div className="flex gap-2">
                <Input
                  value={token}
                  onChange={e => setToken(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  className="h-9 w-32 rounded-lg border-slate-200 bg-white text-center text-lg tracking-widest font-mono"
                />
                <Button onClick={disableConfirm} disabled={loading || token.length !== 6}
                  className="h-9 rounded-lg px-4 text-xs bg-red-500 hover:bg-red-600 text-white border-0" style={{ fontWeight: 700 }}>
                  {loading ? "..." : "Confirm Disable"}
                </Button>
                <Button variant="outline" onClick={() => { setStep("idle"); setToken(""); }}
                  className="h-9 rounded-lg px-3 text-xs border-slate-200" style={{ fontWeight: 600 }}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
