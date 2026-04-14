'use client';

import { Shield, Lock, Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';

interface PrivacyMessageProps {
  variant?: 'inline' | 'banner' | 'tooltip';
  context?: 'chat' | 'assessment' | 'booking' | 'general';
  showDetails?: boolean;
  className?: string;
}

/**
 * PrivacyMessage Component
 * 
 * Displays privacy and security information to build trust:
 * - Chat privacy (end-to-end encryption)
 * - Assessment confidentiality
 * - Booking data protection
 * - General DPDP compliance
 * 
 * Features:
 * - Multiple variants (inline, banner, tooltip)
 * - Context-specific messages
 * - Expandable details
 * - Trust indicators
 */
export default function PrivacyMessage({
  variant = 'inline',
  context = 'general',
  showDetails = false,
  className = '',
}: PrivacyMessageProps) {
  const [isExpanded, setIsExpanded] = useState(showDetails);

  const contextMessages = {
    chat: {
      title: 'Your conversations are private',
      message: 'All chat messages are end-to-end encrypted. Only you and your therapist can read them.',
      details: [
        'Messages encrypted with AES-256-GCM',
        'No AI training on your conversations',
        'Automatic deletion after 90 days (optional)',
        'DPDP Act 2023 compliant',
      ],
    },
    assessment: {
      title: 'Your responses are confidential',
      message: 'Assessment results are stored securely and only shared with professionals you choose.',
      details: [
        'Results encrypted at rest',
        'Access controlled by you',
        'Not shared with third parties',
        'Compliant with medical data regulations',
      ],
    },
    booking: {
      title: 'Your booking is secure',
      message: 'Payment and personal details are protected with bank-grade encryption.',
      details: [
        'PCI-DSS compliant payment processing',
        'Bank details encrypted (AES-256-GCM)',
        'Secure document storage',
        'No data sold to advertisers',
      ],
    },
    general: {
      title: 'Your privacy is protected',
      message: 'We follow strict data protection standards to keep your information safe.',
      details: [
        'DPDP Act 2023 compliant',
        'ISO 27001 certified',
        'Regular security audits',
        'You control your data',
      ],
    },
  };

  const content = contextMessages[context];

  // Tooltip variant - minimal
  if (variant === 'tooltip') {
    return (
      <div className={`inline-flex items-center gap-1.5 text-xs text-gray-600 ${className}`}>
        <Shield className="w-3.5 h-3.5 text-green-600" />
        <span>{content.message}</span>
      </div>
    );
  }

  // Banner variant - prominent
  if (variant === 'banner') {
    return (
      <div className={`bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-xl p-4 ${className}`}>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Lock className="w-5 h-5 text-green-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-gray-900 mb-1">{content.title}</h3>
            <p className="text-sm text-gray-700 mb-3">{content.message}</p>

            {isExpanded && (
              <ul className="space-y-1.5 mb-3">
                {content.details.map((detail, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                    <Shield className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
                    <span>{detail}</span>
                  </li>
                ))}
              </ul>
            )}

            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-sm text-green-700 font-medium hover:text-green-800 transition flex items-center gap-1"
            >
              {isExpanded ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  Show less
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  Learn more
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Inline variant (default) - subtle
  return (
    <div className={`flex items-start gap-2 text-sm ${className}`}>
      <Shield className="w-4 h-4 text-green-600 flex-shrink-0 mt-0.5" />
      <div className="flex-1">
        <p className="text-gray-700">
          <span className="font-medium text-gray-900">{content.title}.</span> {content.message}
        </p>
        {isExpanded && (
          <ul className="mt-2 space-y-1">
            {content.details.map((detail, index) => (
              <li key={index} className="text-gray-600 text-xs flex items-start gap-1.5">
                <span className="text-green-600">•</span>
                <span>{detail}</span>
              </li>
            ))}
          </ul>
        )}
        {!showDetails && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs text-green-700 font-medium hover:text-green-800 transition mt-1"
          >
            {isExpanded ? 'Show less' : 'Learn more'}
          </button>
        )}
      </div>
    </div>
  );
}
