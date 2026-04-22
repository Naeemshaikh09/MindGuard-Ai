"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Download, Loader2, FileText, Printer, Mail } from "lucide-react";
import api from "@/lib/api";

// ─── Types ────────────────────────────────────────────────────────────────────
interface InvoiceDownloadProps {
  bookingId: string;
  invoiceId?: string;
  variant?: "default" | "outline" | "ghost";
  size?: "default" | "sm" | "lg";
  showIcon?: boolean;
  className?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function InvoiceDownload({
  bookingId,
  invoiceId,
  variant = "outline",
  size = "default",
  showIcon = true,
  className = "",
}: InvoiceDownloadProps) {
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async () => {
    setDownloading(true);
    setError(null);

    try {
      // Request invoice PDF from backend
      const response = await api.get(`/bookings/${bookingId}/invoice`, {
        responseType: "blob",
      });

      // Create blob URL and trigger download
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `MindGuard-Invoice-${invoiceId || bookingId}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      console.error("Invoice download error:", err);
      setError(err.response?.data?.message || "Failed to download invoice");
    } finally {
      setDownloading(false);
    }
  };

  const handlePrint = async () => {
    try {
      // Open invoice in new window for printing
      const response = await api.get(`/bookings/${bookingId}/invoice`, {
        responseType: "blob",
      });

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const printWindow = window.open(url, "_blank");
      if (printWindow) {
        printWindow.onload = () => {
          printWindow.print();
        };
      }
    } catch (err: any) {
      console.error("Invoice print error:", err);
      setError(err.response?.data?.message || "Failed to print invoice");
    }
  };

  const handleEmail = async () => {
    try {
      await api.post(`/bookings/${bookingId}/email-invoice`);
      alert("Invoice sent to your registered email address!");
    } catch (err: any) {
      console.error("Invoice email error:", err);
      setError(err.response?.data?.message || "Failed to email invoice");
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Button
          onClick={handleDownload}
          disabled={downloading}
          variant={variant}
          size={size}
          className={className}
        >
          {downloading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Downloading...
            </>
          ) : (
            <>
              {showIcon && <Download className="w-4 h-4 mr-2" />}
              Download Invoice
            </>
          )}
        </Button>

        {/* Additional Actions */}
        <Button
          onClick={handlePrint}
          variant="ghost"
          size="sm"
          title="Print Invoice"
        >
          <Printer className="w-4 h-4" />
        </Button>

        <Button
          onClick={handleEmail}
          variant="ghost"
          size="sm"
          title="Email Invoice"
        >
          <Mail className="w-4 h-4" />
        </Button>
      </div>

      {error && (
        <div className="text-xs text-red-600">{error}</div>
      )}
    </div>
  );
}
