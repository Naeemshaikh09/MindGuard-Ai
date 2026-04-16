'use client';

import { AlertTriangle, Phone, MessageCircle } from 'lucide-react';
import { useState } from 'react';

interface CrisisBannerProps {
  severity?: 'high' | 'critical';
  variant?: 'alert' | 'info' | 'emergency' | 'expanded';
  message?: string;
  onDismiss?: () => void;
}

export default function CrisisBanner({ 
  severity = 'high', 
  message,
  onDismiss 
}: CrisisBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  if (!isVisible) return null;

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  const isCritical = severity === 'critical';

  return (
    <div 
      className={`
        fixed top-0 left-0 right-0 z-50 
        ${isCritical ? 'bg-red-600' : 'bg-orange-500'}
        text-white shadow-lg animate-slideDown
      `}
      role="alert"
      aria-live="assertive"
    >
      <div className="max-w-7xl mx-auto px-4 py-3">
        <div className="flex items-start gap-3">
          {/* Icon */}
          <AlertTriangle className="w-6 h-6 flex-shrink-0 mt-0.5" />

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-lg mb-1">
              {isCritical ? '🚨 Crisis Support Needed' : '⚠️ We\'re Here to Help'}
            </h3>
            <p className="text-sm opacity-95 mb-3">
              {message || 'If you\'re experiencing a mental health crisis, please reach out for immediate support.'}
            </p>

            {/* Crisis Resources */}
            <div className="flex flex-wrap gap-3">
              {/* National Helpline */}
              <a
                href="tel:9152987821"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white text-gray-900 rounded-lg font-semibold text-sm hover:bg-gray-100 transition-colors"
              >
                <Phone className="w-4 h-4" />
                Call: 9152987821
              </a>

              {/* KIRAN Helpline */}
              <a
                href="tel:18005990019"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/30 rounded-lg font-semibold text-sm hover:bg-white/20 transition-colors"
              >
                <Phone className="w-4 h-4" />
                KIRAN: 1800-599-0019
              </a>

              {/* Chat Support */}
              <a
                href="/chat"
                className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm border border-white/30 rounded-lg font-semibold text-sm hover:bg-white/20 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                Chat Now
              </a>
            </div>

            {/* Additional Info */}
            <p className="text-xs opacity-75 mt-3">
              Available 24/7 • Confidential • Free
            </p>
          </div>

          {/* Dismiss Button */}
          {onDismiss && (
            <button
              onClick={handleDismiss}
              className="flex-shrink-0 p-1 hover:bg-white/10 rounded transition-colors"
              aria-label="Dismiss crisis banner"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
