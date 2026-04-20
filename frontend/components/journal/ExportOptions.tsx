"use client";

import { useState } from "react";
import { 
  Download, 
  FileText, 
  Calendar,
  Filter,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import api from "@/lib/api";

interface ExportOptionsProps {
  onClose?: () => void;
  className?: string;
}

export default function ExportOptions({ onClose, className = "" }: ExportOptionsProps) {
  const [exportFormat, setExportFormat] = useState<'json' | 'pdf'>('json');
  const [dateRange, setDateRange] = useState<'all' | 'last_month' | 'last_3_months' | 'custom'>('all');
  const [customDateFrom, setCustomDateFrom] = useState('');
  const [customDateTo, setCustomDateTo] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleExport = async () => {
    try {
      setExporting(true);
      setExportStatus('idle');
      setErrorMessage('');

      // Build query parameters
      const params = new URLSearchParams();
      params.append('format', exportFormat);

      // Handle date range
      if (dateRange === 'last_month') {
        const lastMonth = new Date();
        lastMonth.setMonth(lastMonth.getMonth() - 1);
        params.append('dateFrom', lastMonth.toISOString().split('T')[0]);
      } else if (dateRange === 'last_3_months') {
        const threeMonthsAgo = new Date();
        threeMonthsAgo.setMonth(threeMonthsAgo.getMonth() - 3);
        params.append('dateFrom', threeMonthsAgo.toISOString().split('T')[0]);
      } else if (dateRange === 'custom') {
        if (customDateFrom) params.append('dateFrom', customDateFrom);
        if (customDateTo) params.append('dateTo', customDateTo);
      }

      // Choose endpoint based on format
      const endpoint = exportFormat === 'pdf' ? '/journal/export/pdf' : '/journal/export';
      
      // Make request
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'}${endpoint}?${params}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || 'Export failed');
      }

      // Handle file download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Get filename from response headers or generate one
      const contentDisposition = response.headers.get('content-disposition');
      let filename = `mindguard-journal-export-${new Date().toISOString().split('T')[0]}`;
      
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      } else {
        filename += exportFormat === 'pdf' ? '.pdf' : '.json';
      }
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      setExportStatus('success');
      
      // Auto-close after success
      setTimeout(() => {
        onClose?.();
      }, 2000);

    } catch (error: any) {
      setExportStatus('error');
      setErrorMessage(error.message || 'Export failed. Please try again.');
    } finally {
      setExporting(false);
    }
  };

  const getDateRangeLabel = () => {
    switch (dateRange) {
      case 'last_month': return 'Last 30 days';
      case 'last_3_months': return 'Last 3 months';
      case 'custom': return 'Custom date range';
      default: return 'All entries';
    }
  };

  return (
    <div className={`rounded-2xl border border-slate-200 bg-white shadow-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-6 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-purple-500/10 border border-primary/20">
            <Download className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg text-slate-900" style={{ fontWeight: 800 }}>
              Export Journal Entries
            </h3>
            <p className="text-sm text-slate-500">
              Download your journal entries for backup or sharing
            </p>
          </div>
        </div>
        
        {onClose && (
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="p-6 space-y-6">
        {/* Export Format */}
        <div>
          <label className="text-sm font-semibold text-slate-900 mb-3 block">
            Export Format
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => setExportFormat('json')}
              className={`p-4 rounded-xl border-2 transition-all ${
                exportFormat === 'json'
                  ? 'border-primary bg-primary/5'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <FileText className={`h-6 w-6 mx-auto mb-2 ${
                exportFormat === 'json' ? 'text-primary' : 'text-slate-400'
              }`} />
              <div className="text-sm font-semibold text-slate-900">JSON</div>
              <div className="text-xs text-slate-600">Machine readable</div>
            </button>
            
            <button
              onClick={() => setExportFormat('pdf')}
              className={`p-4 rounded-xl border-2 transition-all ${
                exportFormat === 'pdf'
                  ? 'border-primary bg-primary/5'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <FileText className={`h-6 w-6 mx-auto mb-2 ${
                exportFormat === 'pdf' ? 'text-primary' : 'text-slate-400'
              }`} />
              <div className="text-sm font-semibold text-slate-900">PDF</div>
              <div className="text-xs text-slate-600">Human readable</div>
            </button>
          </div>
        </div>

        {/* Date Range */}
        <div>
          <label className="text-sm font-semibold text-slate-900 mb-3 block">
            Date Range
          </label>
          <div className="space-y-2">
            {[
              { value: 'all', label: 'All entries' },
              { value: 'last_month', label: 'Last 30 days' },
              { value: 'last_3_months', label: 'Last 3 months' },
              { value: 'custom', label: 'Custom date range' }
            ].map((option) => (
              <label key={option.value} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition-colors">
                <input
                  type="radio"
                  name="dateRange"
                  value={option.value}
                  checked={dateRange === option.value}
                  onChange={(e) => setDateRange(e.target.value as any)}
                  className="text-primary focus:ring-primary"
                />
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-medium text-slate-900">{option.label}</span>
                </div>
              </label>
            ))}
          </div>

          {/* Custom Date Inputs */}
          {dateRange === 'custom' && (
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 block">From Date</label>
                <input
                  type="date"
                  value={customDateFrom}
                  onChange={(e) => setCustomDateFrom(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700 mb-1 block">To Date</label>
                <input
                  type="date"
                  value={customDateTo}
                  onChange={(e) => setCustomDateTo(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          )}
        </div>

        {/* Export Summary */}
        <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 mb-2">
            <Filter className="h-4 w-4 text-slate-600" />
            <span className="text-sm font-semibold text-slate-900">Export Summary</span>
          </div>
          <div className="text-sm text-slate-600 space-y-1">
            <div>Format: <span className="font-medium">{exportFormat.toUpperCase()}</span></div>
            <div>Range: <span className="font-medium">{getDateRangeLabel()}</span></div>
          </div>
        </div>

        {/* Status Messages */}
        {exportStatus === 'success' && (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 rounded-xl border border-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-emerald-900">Export successful!</p>
              <p className="text-xs text-emerald-700">Your journal entries have been downloaded.</p>
            </div>
          </div>
        )}

        {exportStatus === 'error' && (
          <div className="flex items-center gap-3 p-4 bg-red-50 rounded-xl border border-red-200">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <div>
              <p className="text-sm font-semibold text-red-900">Export failed</p>
              <p className="text-xs text-red-700">{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Button
            onClick={handleExport}
            disabled={exporting || exportStatus === 'success'}
            className="flex-1 h-10 rounded-xl gradient-brand border-0 shadow-brand hover:opacity-90"
            style={{ fontWeight: 700 }}
          >
            {exporting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Exporting...
              </>
            ) : exportStatus === 'success' ? (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Downloaded
              </>
            ) : (
              <>
                <Download className="mr-2 h-4 w-4" />
                Export {exportFormat.toUpperCase()}
              </>
            )}
          </Button>
          
          {onClose && (
            <Button
              onClick={onClose}
              variant="outline"
              className="h-10 rounded-xl border-slate-200"
              style={{ fontWeight: 600 }}
            >
              Cancel
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}