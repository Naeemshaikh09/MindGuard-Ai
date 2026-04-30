"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  ShieldAlert, AlertTriangle, Clock, Eye, Phone, Mail, 
  MessageSquare, Heart, Brain, Loader2, CheckCircle2, XCircle
} from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface CrisisAlert {
  _id: string;
  userId: {
    _id: string;
    displayName: string;
    avatar?: string;
    currentRiskLevel: string;
  };
  message: string;
  crisisLevel: 'high' | 'critical';
  crisisFlag: boolean;
  createdAt: string;
  resolved?: boolean;
}

interface CrisisManagementProps {
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function CrisisManagement({ className = "" }: CrisisManagementProps) {
  const [alerts, setAlerts] = useState<CrisisAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadCrisisAlerts();
  }, []);

  const loadCrisisAlerts = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await api.get('/admin/crisis-alerts');
      if (response.data.success) {
        setAlerts(response.data.data.alerts);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load crisis alerts');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveAlert = async (alertId: string) => {
    setActionLoading(alertId);
    try {
      // This would be implemented in the backend
      await api.post(`/admin/crisis-alerts/${alertId}/resolve`);
      await loadCrisisAlerts();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resolve alert');
    } finally {
      setActionLoading(null);
    }
  };

  const getCrisisLevelColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'bg-red-100 text-red-700 border-red-200';
      case 'high':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      default:
        return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    }
  };

  const getRiskLevelColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'bg-red-500';
      case 'high':
        return 'bg-orange-500';
      case 'moderate':
        return 'bg-amber-500';
      default:
        return 'bg-green-500';
    }
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className={`bg-white rounded-xl border border-slate-200 ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
              <ShieldAlert className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Crisis Management</h2>
              <p className="text-sm text-slate-600">
                {alerts.length} active crisis alerts
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={loadCrisisAlerts}
              variant="outline"
              size="sm"
              disabled={loading}
            >
              <Clock className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Crisis Stats */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-red-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-red-600">
              {alerts.filter(a => a.crisisLevel === 'critical').length}
            </div>
            <div className="text-sm text-red-700">Critical</div>
          </div>
          <div className="bg-orange-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">
              {alerts.filter(a => a.crisisLevel === 'high').length}
            </div>
            <div className="text-sm text-orange-700">High Risk</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">
              {alerts.filter(a => !a.resolved).length}
            </div>
            <div className="text-sm text-blue-700">Unresolved</div>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border-b border-red-200">
          <div className="flex items-center gap-2 text-red-700">
            <AlertTriangle className="w-4 h-4" />
            <span className="text-sm">{error}</span>
          </div>
        </div>
      )}

      {/* Crisis Alerts List */}
      <div className="p-6">
        {loading ? (
          <div className="text-center py-8">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
            <p className="text-slate-600">Loading crisis alerts...</p>
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-8">
            <Heart className="w-12 h-12 mx-auto mb-4 text-slate-300" />
            <p className="text-slate-600">No active crisis alerts</p>
            <p className="text-sm text-slate-500 mt-1">All users are safe</p>
          </div>
        ) : (
          <div className="space-y-4">
            {alerts.map((alert) => (
              <div
                key={alert._id}
                className={`border-2 rounded-lg p-4 ${getCrisisLevelColor(alert.crisisLevel)}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center">
                      <span className="text-white font-semibold text-sm">
                        {alert.userId.displayName.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <div className="font-medium text-slate-900">
                        {alert.userId.displayName}
                      </div>
                      <div className="flex items-center gap-2 text-sm text-slate-600">
                        <div className={`w-2 h-2 rounded-full ${getRiskLevelColor(alert.userId.currentRiskLevel)}`}></div>
                        <span className="capitalize">{alert.userId.currentRiskLevel} risk</span>
                        <span>•</span>
                        <span>{formatDate(alert.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-1 text-xs rounded-full font-medium uppercase ${
                      alert.crisisLevel === 'critical' 
                        ? 'bg-red-500 text-white' 
                        : 'bg-orange-500 text-white'
                    }`}>
                      {alert.crisisLevel}
                    </span>
                  </div>
                </div>

                <div className="mb-4">
                  <p className="text-slate-800 bg-white/50 rounded p-3 text-sm">
                    "{alert.message}"
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <MessageSquare className="w-4 h-4" />
                    <span>Crisis detected in AI chat</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-blue-600 border-blue-200 hover:bg-blue-50"
                    >
                      <Eye className="w-4 h-4 mr-1" />
                      View Profile
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-green-600 border-green-200 hover:bg-green-50"
                    >
                      <Phone className="w-4 h-4 mr-1" />
                      Contact
                    </Button>
                    
                    <Button
                      onClick={() => handleResolveAlert(alert._id)}
                      disabled={actionLoading === alert._id}
                      size="sm"
                      className="bg-green-600 hover:bg-green-700"
                    >
                      {actionLoading === alert._id ? (
                        <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 mr-1" />
                      )}
                      Resolve
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Emergency Contacts */}
      <div className="p-6 border-t border-slate-200 bg-slate-50">
        <h3 className="text-lg font-semibold text-slate-900 mb-4">Emergency Contacts</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Phone className="w-4 h-4 text-red-600" />
              <span className="font-medium text-slate-900">National Suicide Prevention</span>
            </div>
            <p className="text-lg font-bold text-red-600">1-800-273-8255</p>
          </div>
          
          <div className="bg-white rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-blue-600" />
              <span className="font-medium text-slate-900">Crisis Text Line</span>
            </div>
            <p className="text-lg font-bold text-blue-600">Text HOME to 741741</p>
          </div>
        </div>
      </div>
    </div>
  );
}