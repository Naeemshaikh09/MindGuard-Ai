"use client";

import { useEffect, useState } from "react";
import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import AuthGuard from "@/components/auth/AuthGuard";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";
import Link from "next/link";
import {
  Shield, Download, Trash2, Eye, EyeOff, 
  AlertTriangle, CheckCircle2, Settings, 
  FileText, Clock, Database
} from "lucide-react";
import { toast } from "@/lib/toast";

type ConsentSettings = {
  assessmentSharing: boolean;
  anonymizedResearch: boolean;
  personalizedRecommendations: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  whatsappNotifications: boolean;
  pushNotifications: boolean;
};

type DataSummary = {
  totalMoodLogs: number;
  totalChats: number;
  totalAssessments: number;
  totalJournals: number;
  totalBookings: number;
  accountAge: string;
};

export default function PrivacySettingsPage() {
  const [consents, setConsents] = useState<ConsentSettings>({
    assessmentSharing: false,
    anonymizedResearch: false,
    personalizedRecommendations: true,
    emailNotifications: true,
    smsNotifications: false,
    whatsappNotifications: false,
    pushNotifications: true,
  });
  const [dataSummary, setDataSummary] = useState<DataSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadPrivacySettings();
  }, []);

  const loadPrivacySettings = async () => {
    try {
      const [consentRes, summaryRes] = await Promise.allSettled([
        api.get("/user/consent-settings"),
        api.get("/user/data-summary"),
      ]);

      if (consentRes.status === "fulfilled") {
        setConsents(consentRes.value.data.data || consents);
      }

      if (summaryRes.status === "fulfilled") {
        setDataSummary(summaryRes.value.data.data || null);
      }
    } catch (error) {
      console.error("Failed to load privacy settings:", error);
    } finally {
      setLoading(false);
    }
  };

  const updateConsent = async (key: keyof ConsentSettings, value: boolean) => {
    setSaving(true);
    try {
      await api.put("/user/consent", { [key]: value });
      setConsents(prev => ({ ...prev, [key]: value }));
      toast.success("Privacy setting updated");
    } catch (error) {
      toast.error("Failed to update setting");
    } finally {
      setSaving(false);
    }
  };

  const exportData = async () => {
    setExporting(true);
    try {
      const response = await api.get("/export/my-data", {
        responseType: 'blob'
      });
      
      const blob = new Blob([response.data], { type: 'application/json' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `mindguard-data-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success("Data exported successfully");
    } catch (error: any) {
      if (error.response?.status === 429) {
        toast.error("Export limited to once per 24 hours. Please try again later.");
      } else {
        toast.error("Failed to export data");
      }
    } finally {
      setExporting(false);
    }
  };

  const deleteAccount = async () => {
    if (deleteConfirmText !== "DELETE MY ACCOUNT") {
      toast.error("Please type the confirmation text exactly");
      return;
    }

    setDeleting(true);
    try {
      await api.delete("/user/account");
      toast.success("Account deletion scheduled. You have 30 days to cancel.");
      // Redirect to login after a delay
      setTimeout(() => {
        window.location.href = "/login";
      }, 3000);
    } catch (error) {
      toast.error("Failed to delete account");
    } finally {
      setDeleting(false);
    }
  };

  const consentOptions = [
    {
      key: "assessmentSharing" as keyof ConsentSettings,
      title: "Share Assessment Results",
      description: "Allow sharing your PHQ-9 and GAD-7 results with assigned therapists",
      icon: <FileText className="h-4 w-4" />,
      category: "Medical Data"
    },
    {
      key: "anonymizedResearch" as keyof ConsentSettings,
      title: "Anonymized Research",
      description: "Contribute to mental health research with anonymized data",
      icon: <Database className="h-4 w-4" />,
      category: "Research"
    },
    {
      key: "personalizedRecommendations" as keyof ConsentSettings,
      title: "Personalized Recommendations",
      description: "Use your data to provide personalized care path suggestions",
      icon: <Settings className="h-4 w-4" />,
      category: "Personalization"
    },
    {
      key: "emailNotifications" as keyof ConsentSettings,
      title: "Email Notifications",
      description: "Receive booking confirmations and reminders via email",
      icon: <CheckCircle2 className="h-4 w-4" />,
      category: "Communications"
    },
    {
      key: "whatsappNotifications" as keyof ConsentSettings,
      title: "WhatsApp Notifications",
      description: "Receive session reminders and updates via WhatsApp",
      icon: <CheckCircle2 className="h-4 w-4" />,
      category: "Communications"
    },
    {
      key: "pushNotifications" as keyof ConsentSettings,
      title: "Push Notifications",
      description: "Receive mood reminders and app notifications",
      icon: <CheckCircle2 className="h-4 w-4" />,
      category: "Communications"
    },
  ];

  if (loading) {
    return (
      <AuthGuard>
        <main className="min-h-screen bg-slate-50/50 pb-16">
          <Navbar />
          <PageContainer>
            <div className="py-6 max-w-2xl mx-auto">
              <div className="space-y-4">
                {[1,2,3,4].map(i => <div key={i} className="card h-20 skeleton" />)}
              </div>
            </div>
          </PageContainer>
        </main>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <main className="min-h-screen bg-slate-50/50 pb-16">
        <Navbar />
        <PageContainer>
          <div className="py-6 max-w-2xl mx-auto">
            {/* Header */}
            <div className="mb-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Shield className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>Privacy & Data</h1>
                  <p className="text-xs text-slate-500">Control how your data is used and shared</p>
                </div>
              </div>
            </div>

            {/* Data Summary */}
            {dataSummary && (
              <div className="card p-5 mb-6">
                <h2 className="text-sm text-slate-900 mb-3" style={{ fontWeight: 700 }}>Your Data Summary</h2>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-2xl text-primary" style={{ fontWeight: 900 }}>{dataSummary.totalMoodLogs}</p>
                    <p className="text-xs text-slate-500">Mood Logs</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl text-primary" style={{ fontWeight: 900 }}>{dataSummary.totalChats}</p>
                    <p className="text-xs text-slate-500">AI Chats</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl text-primary" style={{ fontWeight: 900 }}>{dataSummary.totalJournals}</p>
                    <p className="text-xs text-slate-500">Journal Entries</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl text-primary" style={{ fontWeight: 900 }}>{dataSummary.totalBookings}</p>
                    <p className="text-xs text-slate-500">Sessions</p>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-slate-400" />
                    <span className="text-xs text-slate-500">Account created {dataSummary.accountAge}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Consent Settings */}
            <div className="space-y-4 mb-6">
              <h2 className="text-sm text-slate-900" style={{ fontWeight: 700 }}>Privacy Preferences</h2>
              
              {consentOptions.map((option) => (
                <div key={option.key} className="card p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3 flex-1">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 shrink-0">
                        {option.icon}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>{option.title}</p>
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500" style={{ fontWeight: 500 }}>
                            {option.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">{option.description}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => updateConsent(option.key, !consents[option.key])}
                      disabled={saving}
                      className={`flex h-6 w-11 items-center rounded-full transition-colors ${
                        consents[option.key] ? "bg-primary" : "bg-slate-200"
                      }`}
                    >
                      <div className={`h-4 w-4 rounded-full bg-white transition-transform ${
                        consents[option.key] ? "translate-x-6" : "translate-x-1"
                      }`} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Data Export */}
            <div className="card p-5 mb-6">
              <div className="flex items-start gap-3 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                  <Download className="h-4 w-4 text-blue-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>Export Your Data</h3>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    Download all your data in JSON format. Includes mood logs, chat history, assessments, and journal entries.
                  </p>
                </div>
              </div>
              <Button
                onClick={exportData}
                disabled={exporting}
                className="w-full h-9 rounded-xl text-xs bg-blue-600 hover:bg-blue-700 border-0 gap-2"
                style={{ fontWeight: 700 }}
              >
                <Download className="h-3.5 w-3.5" />
                {exporting ? "Exporting..." : "Download My Data"}
              </Button>
              <p className="text-[10px] text-slate-400 mt-2 text-center">
                Limited to once per 24 hours. Compliant with DPDP Act 2023.
              </p>
            </div>

            {/* Account Deletion */}
            <div className="card p-5 border-red-200 bg-red-50">
              <div className="flex items-start gap-3 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-100">
                  <Trash2 className="h-4 w-4 text-red-600" />
                </div>
                <div className="flex-1">
                  <h3 className="text-sm text-red-900 mb-1" style={{ fontWeight: 700 }}>Delete Account</h3>
                  <p className="text-xs text-red-700 leading-relaxed mb-3">
                    Permanently delete your account and all associated data. This action cannot be undone after 30 days.
                  </p>
                  <div className="rounded-lg bg-red-100 border border-red-200 p-3 mb-4">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs text-red-800 mb-2" style={{ fontWeight: 600 }}>What will be deleted:</p>
                        <ul className="text-[10px] text-red-700 space-y-1">
                          <li>• All mood logs and journal entries</li>
                          <li>• Chat history and AI conversations</li>
                          <li>• Assessment results and progress data</li>
                          <li>• Booking history and session summaries</li>
                          <li>• Profile information and preferences</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {!showDeleteConfirm ? (
                <Button
                  onClick={() => setShowDeleteConfirm(true)}
                  variant="outline"
                  className="w-full h-9 rounded-xl text-xs border-red-300 text-red-700 hover:bg-red-100"
                  style={{ fontWeight: 700 }}
                >
                  Delete My Account
                </Button>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-red-800 mb-2 block" style={{ fontWeight: 600 }}>
                      Type "DELETE MY ACCOUNT" to confirm:
                    </label>
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      className="w-full h-9 rounded-lg border border-red-300 bg-white px-3 text-xs focus:border-red-500 focus:outline-none"
                      placeholder="DELETE MY ACCOUNT"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        setShowDeleteConfirm(false);
                        setDeleteConfirmText("");
                      }}
                      variant="outline"
                      className="flex-1 h-9 rounded-xl text-xs border-slate-300"
                      style={{ fontWeight: 600 }}
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={deleteAccount}
                      disabled={deleting || deleteConfirmText !== "DELETE MY ACCOUNT"}
                      className="flex-1 h-9 rounded-xl text-xs bg-red-600 hover:bg-red-700 border-0"
                      style={{ fontWeight: 700 }}
                    >
                      {deleting ? "Deleting..." : "Confirm Delete"}
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Legal Links */}
            <div className="mt-6 text-center space-y-2">
              <div className="flex justify-center gap-4">
                <Link href="/privacy-policy" className="text-xs text-slate-500 hover:text-slate-700 underline">
                  Privacy Policy
                </Link>
                <Link href="/terms" className="text-xs text-slate-500 hover:text-slate-700 underline">
                  Terms of Service
                </Link>
                <Link href="/data-policy" className="text-xs text-slate-500 hover:text-slate-700 underline">
                  Data Policy
                </Link>
              </div>
              <p className="text-[10px] text-slate-400">
                MindGuard AI is compliant with DPDP Act 2023 and follows international privacy standards.
              </p>
            </div>
          </div>
        </PageContainer>
      </main>
    </AuthGuard>
  );
}