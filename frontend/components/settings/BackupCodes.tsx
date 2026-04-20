"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import api from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  Shield, Download, Printer, Copy, AlertTriangle,
  CheckCircle2, Key, RefreshCw
} from "lucide-react";

interface BackupCodesProps {
  onCodesGenerated?: () => void;
}

export default function BackupCodes({ onCodesGenerated }: BackupCodesProps) {
  const [codes, setCodes] = useState<string[]>([]);
  const [status, setStatus] = useState<{ total: number; used: number; remaining: number } | null>(null);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [verifyCode, setVerifyCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [showVerifyInput, setShowVerifyInput] = useState(false);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const res = await api.get("/2fa/backup-codes/status");
      setStatus(res.data.data);
    } catch (err) {
      // Backup codes not generated yet
      setStatus(null);
    } finally {
      setLoading(false);
    }
  };

  const generateCodes = async () => {
    if (status && status.remaining > 0) {
      if (!confirm("Generating new backup codes will invalidate all existing codes. Continue?")) {
        return;
      }
    }

    setGenerating(true);
    try {
      const res = await api.post("/2fa/backup-codes/generate");
      setCodes(res.data.data.backupCodes);
      toast.success("Backup codes generated successfully");
      if (onCodesGenerated) onCodesGenerated();
      await loadStatus();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Failed to generate backup codes");
    } finally {
      setGenerating(false);
    }
  };

  const downloadCodes = () => {
    if (codes.length === 0) return;
    
    const text = `MindGuard AI - Backup Codes
Generated: ${new Date().toLocaleString()}

IMPORTANT: Keep these codes safe and secure!
Each code can only be used once.

${codes.map((code, i) => `${i + 1}. ${code}`).join("\n")}

Instructions:
- Use these codes if you lose access to your 2FA device
- Each code works only once
- Generate new codes if you run out
- Never share these codes with anyone
`;

    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `mindguard-backup-codes-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Backup codes downloaded");
  };

  const printCodes = () => {
    if (codes.length === 0) return;
    
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to print");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>MindGuard AI - Backup Codes</title>
          <style>
            body {
              font-family: 'Courier New', monospace;
              padding: 40px;
              max-width: 600px;
              margin: 0 auto;
            }
            h1 {
              font-size: 24px;
              margin-bottom: 10px;
            }
            .date {
              color: #666;
              font-size: 14px;
              margin-bottom: 30px;
            }
            .warning {
              background: #fff3cd;
              border: 2px solid #ffc107;
              padding: 15px;
              margin-bottom: 30px;
              border-radius: 8px;
            }
            .codes {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 15px;
              margin-bottom: 30px;
            }
            .code {
              background: #f8f9fa;
              padding: 12px;
              border: 1px solid #dee2e6;
              border-radius: 6px;
              font-size: 16px;
              font-weight: bold;
            }
            .instructions {
              font-size: 12px;
              color: #666;
              line-height: 1.6;
            }
            @media print {
              body { padding: 20px; }
            }
          </style>
        </head>
        <body>
          <h1>🔐 MindGuard AI - Backup Codes</h1>
          <div class="date">Generated: ${new Date().toLocaleString()}</div>
          
          <div class="warning">
            <strong>⚠️ IMPORTANT:</strong> Keep these codes safe and secure!<br>
            Each code can only be used once.
          </div>

          <div class="codes">
            ${codes.map((code, i) => `
              <div class="code">${i + 1}. ${code}</div>
            `).join("")}
          </div>

          <div class="instructions">
            <strong>Instructions:</strong><br>
            • Use these codes if you lose access to your 2FA device<br>
            • Each code works only once<br>
            • Generate new codes if you run out<br>
            • Never share these codes with anyone<br>
            • Store in a secure location (password manager, safe, etc.)
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  const copyCodes = () => {
    if (codes.length === 0) return;
    
    const text = codes.join("\n");
    navigator.clipboard.writeText(text).then(() => {
      toast.success("Backup codes copied to clipboard");
    }).catch(() => {
      toast.error("Failed to copy codes");
    });
  };

  const verifyBackupCode = async () => {
    if (!verifyCode.trim()) return;

    setVerifying(true);
    try {
      const res = await api.post("/2fa/backup-codes/use", { code: verifyCode });
      toast.success(`Backup code verified! ${res.data.data.remaining} codes remaining`);
      setVerifyCode("");
      setShowVerifyInput(false);
      await loadStatus();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Invalid backup code");
    } finally {
      setVerifying(false);
    }
  };

  // Load status on mount
  useState(() => {
    loadStatus();
  });

  return (
    <div className="space-y-4">
      {/* Status Card */}
      {status && (
        <div className="card p-5">
          <div className="flex items-start gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
              status.remaining <= 2 ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
            }`}>
              <Key className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                Backup Codes Status
              </p>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span>{status.remaining} of {status.total} codes remaining</span>
                {status.used > 0 && <span className="text-slate-400">({status.used} used)</span>}
              </div>
              {status.remaining <= 2 && (
                <div className="mt-2 flex items-center gap-2 text-xs text-amber-700">
                  <AlertTriangle className="h-3 w-3" />
                  <span style={{ fontWeight: 600 }}>Low on backup codes! Generate new ones.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Generate Codes */}
      {codes.length === 0 && (
        <div className="card p-5">
          <div className="flex items-start gap-4 mb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Shield className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                Backup Codes
              </p>
              <p className="text-xs text-slate-500 leading-relaxed">
                Generate 10 single-use backup codes for 2FA recovery. Use these if you lose access to your authenticator app.
              </p>
            </div>
          </div>

          <Button
            onClick={generateCodes}
            disabled={generating}
            className="h-10 rounded-xl px-6 text-sm gradient-brand border-0"
            style={{ fontWeight: 700 }}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${generating ? "animate-spin" : ""}`} />
            {generating ? "Generating..." : status ? "Regenerate Codes" : "Generate Backup Codes"}
          </Button>
        </div>
      )}

      {/* Display Generated Codes */}
      {codes.length > 0 && (
        <div className="card p-5">
          <div className="mb-4 rounded-xl border-2 border-amber-200 bg-amber-50 p-4">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-amber-900 mb-1" style={{ fontWeight: 700 }}>
                  Save These Codes Now!
                </p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  These codes will only be shown once. Download, print, or copy them to a secure location.
                  Each code can only be used once.
                </p>
              </div>
            </div>
          </div>

          {/* Codes Grid */}
          <div className="grid grid-cols-2 gap-3 mb-4">
            {codes.map((code, i) => (
              <div
                key={i}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <span className="text-xs text-slate-400 mr-2">{i + 1}.</span>
                <span className="font-mono text-sm text-slate-900" style={{ fontWeight: 700 }}>
                  {code}
                </span>
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={downloadCodes}
              className="h-9 rounded-xl text-xs border-slate-200"
              style={{ fontWeight: 600 }}
            >
              <Download className="h-3 w-3 mr-1" />
              Download
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={printCodes}
              className="h-9 rounded-xl text-xs border-slate-200"
              style={{ fontWeight: 600 }}
            >
              <Printer className="h-3 w-3 mr-1" />
              Print
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={copyCodes}
              className="h-9 rounded-xl text-xs border-slate-200"
              style={{ fontWeight: 600 }}
            >
              <Copy className="h-3 w-3 mr-1" />
              Copy
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCodes([])}
              className="ml-auto h-9 rounded-xl text-xs border-slate-200"
              style={{ fontWeight: 600 }}
            >
              Done
            </Button>
          </div>
        </div>
      )}

      {/* Test Backup Code */}
      {status && status.remaining > 0 && codes.length === 0 && (
        <div className="card p-5">
          <p className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>
            Test Backup Code
          </p>
          <p className="text-xs text-slate-500 mb-3">
            Verify that your backup codes work. This will consume one code.
          </p>
          
          {!showVerifyInput ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowVerifyInput(true)}
              className="h-9 rounded-xl text-xs border-slate-200"
              style={{ fontWeight: 600 }}
            >
              Test a Code
            </Button>
          ) : (
            <div className="flex gap-2">
              <Input
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Enter backup code (XXXX-XXXX)"
                maxLength={9}
                className="h-9 rounded-xl border-slate-200 bg-slate-50 text-sm flex-1 font-mono"
              />
              <Button
                size="sm"
                onClick={verifyBackupCode}
                disabled={verifying || !verifyCode.trim()}
                className="h-9 rounded-xl text-xs gradient-brand border-0"
                style={{ fontWeight: 700 }}
              >
                {verifying ? "Verifying..." : "Verify"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setShowVerifyInput(false);
                  setVerifyCode("");
                }}
                className="h-9 rounded-xl text-xs border-slate-200"
                style={{ fontWeight: 600 }}
              >
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Info Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <p className="text-xs text-slate-700 mb-2" style={{ fontWeight: 700 }}>
          About Backup Codes
        </p>
        <ul className="space-y-1.5 text-xs text-slate-600">
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Each code can only be used once</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Use backup codes if you lose your 2FA device</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Store codes in a secure location (password manager, safe)</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Generate new codes if you run out or suspect compromise</span>
          </li>
          <li className="flex gap-2">
            <span className="text-slate-400">•</span>
            <span>Codes are hashed with bcrypt (12 rounds) for security</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
