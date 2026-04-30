"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Settings, Shield, Mail, Bell, Database, Key, 
  Globe, Palette, Save, AlertTriangle, CheckCircle2
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AdminSettingsProps {
  className?: string;
}

interface SettingsData {
  platform: {
    siteName: string;
    siteUrl: string;
    supportEmail: string;
    maintenanceMode: boolean;
  };
  security: {
    sessionTimeout: number;
    maxLoginAttempts: number;
    passwordMinLength: number;
    require2FA: boolean;
  };
  notifications: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    crisisAlerts: boolean;
    systemAlerts: boolean;
  };
  features: {
    userRegistration: boolean;
    doctorRegistration: boolean;
    aiChat: boolean;
    videoSessions: boolean;
  };
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function AdminSettings({ className = "" }: AdminSettingsProps) {
  const [settings, setSettings] = useState<SettingsData>({
    platform: {
      siteName: "MindGuard AI",
      siteUrl: "https://mindguard.ai",
      supportEmail: "support@mindguard.ai",
      maintenanceMode: false,
    },
    security: {
      sessionTimeout: 30,
      maxLoginAttempts: 5,
      passwordMinLength: 8,
      require2FA: false,
    },
    notifications: {
      emailNotifications: true,
      smsNotifications: false,
      crisisAlerts: true,
      systemAlerts: true,
    },
    features: {
      userRegistration: true,
      doctorRegistration: true,
      aiChat: true,
      videoSessions: true,
    },
  });

  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState("platform");

  const handleSave = async () => {
    setLoading(true);
    setError(null);

    try {
      // Mock save - would be replaced with actual API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } catch (err: any) {
      setError('Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (section: keyof SettingsData, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [key]: value,
      },
    }));
  };

  const sections = [
    { id: "platform", label: "Platform", icon: Globe },
    { id: "security", label: "Security", icon: Shield },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "features", label: "Features", icon: Settings },
  ];

  const renderPlatformSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Site Name
        </label>
        <Input
          value={settings.platform.siteName}
          onChange={(e) => updateSetting('platform', 'siteName', e.target.value)}
          placeholder="Enter site name"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Site URL
        </label>
        <Input
          value={settings.platform.siteUrl}
          onChange={(e) => updateSetting('platform', 'siteUrl', e.target.value)}
          placeholder="Enter site URL"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Support Email
        </label>
        <Input
          type="email"
          value={settings.platform.supportEmail}
          onChange={(e) => updateSetting('platform', 'supportEmail', e.target.value)}
          placeholder="Enter support email"
        />
      </div>

      <div className="flex items-center justify-between p-4 bg-amber-50 border border-amber-200 rounded-lg">
        <div>
          <div className="font-medium text-amber-900">Maintenance Mode</div>
          <div className="text-sm text-amber-700">
            Temporarily disable the platform for maintenance
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={settings.platform.maintenanceMode}
            onChange={(e) => updateSetting('platform', 'maintenanceMode', e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
        </label>
      </div>
    </div>
  );

  const renderSecuritySettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Session Timeout (minutes)
        </label>
        <Input
          type="number"
          value={settings.security.sessionTimeout}
          onChange={(e) => updateSetting('security', 'sessionTimeout', parseInt(e.target.value))}
          min="5"
          max="120"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Max Login Attempts
        </label>
        <Input
          type="number"
          value={settings.security.maxLoginAttempts}
          onChange={(e) => updateSetting('security', 'maxLoginAttempts', parseInt(e.target.value))}
          min="3"
          max="10"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">
          Minimum Password Length
        </label>
        <Input
          type="number"
          value={settings.security.passwordMinLength}
          onChange={(e) => updateSetting('security', 'passwordMinLength', parseInt(e.target.value))}
          min="6"
          max="20"
        />
      </div>

      <div className="flex items-center justify-between p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <div>
          <div className="font-medium text-blue-900">Require 2FA for Admins</div>
          <div className="text-sm text-blue-700">
            Force two-factor authentication for all admin accounts
          </div>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            checked={settings.security.require2FA}
            onChange={(e) => updateSetting('security', 'require2FA', e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
        </label>
      </div>
    </div>
  );

  const renderNotificationSettings = () => (
    <div className="space-y-6">
      {[
        { key: 'emailNotifications', label: 'Email Notifications', desc: 'Send email notifications to users' },
        { key: 'smsNotifications', label: 'SMS Notifications', desc: 'Send SMS notifications to users' },
        { key: 'crisisAlerts', label: 'Crisis Alerts', desc: 'Immediate alerts for crisis situations' },
        { key: 'systemAlerts', label: 'System Alerts', desc: 'Technical system notifications' },
      ].map((item) => (
        <div key={item.key} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div>
            <div className="font-medium text-slate-900">{item.label}</div>
            <div className="text-sm text-slate-600">{item.desc}</div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.notifications[item.key as keyof typeof settings.notifications]}
              onChange={(e) => updateSetting('notifications', item.key, e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
          </label>
        </div>
      ))}
    </div>
  );

  const renderFeatureSettings = () => (
    <div className="space-y-6">
      {[
        { key: 'userRegistration', label: 'User Registration', desc: 'Allow new users to register' },
        { key: 'doctorRegistration', label: 'Doctor Registration', desc: 'Allow doctors to apply' },
        { key: 'aiChat', label: 'AI Chat', desc: 'Enable AI-powered chat feature' },
        { key: 'videoSessions', label: 'Video Sessions', desc: 'Enable video consultation sessions' },
      ].map((item) => (
        <div key={item.key} className="flex items-center justify-between p-4 bg-slate-50 border border-slate-200 rounded-lg">
          <div>
            <div className="font-medium text-slate-900">{item.label}</div>
            <div className="text-sm text-slate-600">{item.desc}</div>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.features[item.key as keyof typeof settings.features]}
              onChange={(e) => updateSetting('features', item.key, e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
          </label>
        </div>
      ))}
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "platform":
        return renderPlatformSettings();
      case "security":
        return renderSecuritySettings();
      case "notifications":
        return renderNotificationSettings();
      case "features":
        return renderFeatureSettings();
      default:
        return renderPlatformSettings();
    }
  };

  return (
    <div className={`bg-white rounded-xl border border-slate-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
              <Settings className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Admin Settings</h2>
              <p className="text-sm text-slate-600">
                Configure platform settings and preferences
              </p>
            </div>
          </div>
          
          <Button
            onClick={handleSave}
            disabled={loading}
            className="bg-green-600 hover:bg-green-700"
          >
            {loading ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
            ) : saved ? (
              <CheckCircle2 className="w-4 h-4 mr-2" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            {saved ? 'Saved!' : 'Save Changes'}
          </Button>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <div className="w-64 border-r border-slate-200 p-4">
          <nav className="space-y-2">
            {sections.map((section) => {
              const IconComponent = section.icon;
              return (
                <button
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                    activeSection === section.id
                      ? "bg-primary text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <IconComponent className="w-4 h-4" />
                  {section.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 p-6">
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-700">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm">{error}</span>
              </div>
            </div>
          )}

          {saved && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-700">
                <CheckCircle2 className="w-4 h-4" />
                <span className="text-sm">Settings saved successfully!</span>
              </div>
            </div>
          )}

          <div className="max-w-2xl">
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}