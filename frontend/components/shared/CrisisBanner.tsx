'use client';

import { AlertTriangle, Phone, MessageCircle, X } from 'lucide-react';
import { useState } from 'react';

interface CrisisBannerProps {
  variant?: 'alert' | 'info' | 'emergency' | 'expanded';
  dismissible?: boolean;
  onDismiss?: () => void;
  className?: string;
}

/**
 * CrisisBanner Component
 * 
 * Displays crisis support information when:
 * - Crisis keywords detected in chat
 * - User expresses suicidal ideation
 * - High-risk assessment results
 * - Emergency situations
 * 
 * Features:
 * - Multiple variants (alert, info, emergency)
 * - Emergency contact numbers
 * - Quick action buttons
 * - Dismissible option
 */
export default function CrisisBanner({
  variant = 'alert',
  dismissible = false,
  onDismiss,
  className = '',
}: CrisisBannerProps) {
  const [isVisible, setIsVisible] = useState(true);

  const handleDismiss = () => {
    setIsVisible(false);
    onDismiss?.();
  };

  if (!isVisible) return null;

  const crisisContacts = [
    {
      name: 'AASRA',
      number: '91-9820466726',
      hours: '24/7',
    },
    {
      name: 'Vandrevala Foundation',
      number: '1860-2662-345',
      hours: '24/7',
    },
    {
      name: 'iCall',
      number: '9152987821',
      hours: 'Mon-Sat, 8am-10pm',
    },
  ];

  // Emergency variant - highest priority
  if (variant === 'emergency') {
    return (
      <div className={`bg-red-600 text-white rounded-xl p-6 shadow-xl ${className}`}>
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold mb-2">Immediate Help Available</h3>
            <p className="text-white/90 mb-4">
              If you're in crisis or having thoughts of self-harm, please reach out immediately. 
              You're not alone, and help is available 24/7.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
              {crisisContacts.map((contact, index) => (
                <a
                  key={index}
                  href={`tel:${contact.number}`}
                  className="bg-white text-red-600 rounded-lg p-3 hover:bg-red-50 transition flex items-center gap-3"
                >
                  <Phone className="w-5 h-5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">{contact.name}</p>
                    <p className="text-xs">{contact.number}</p>
                    <p className="text-xs opacity-75">{contact.hours}</p>
                  </div>
                </a>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href="tel:112"
                className="flex items-center gap-2 px-4 py-2 bg-white text-red-600 rounded-lg font-semibold hover:bg-red-50 transition"
              >
                <Phone className="w-4 h-4" />
                Emergency: 112
              </a>
              <a
                href="/chat"
                className="flex items-center gap-2 px-4 py-2 bg-white/20 text-white rounded-lg font-semibold hover:bg-white/30 transition"
              >
                <MessageCircle className="w-4 h-4" />
                Talk to AI Support
              </a>
            </div>
          </div>

          {dismissible && (
            <button
              onClick={handleDismiss}
              className="text-white/80 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Alert variant - moderate priority
  if (variant === 'alert') {
    return (
      <div className={`bg-orange-50 border-2 border-orange-200 rounded-xl p-4 ${className}`}>
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-orange-600" />
          </div>
          <div className="flex-1">
            <h3 className="font-semibold text-orange-900 mb-1">Support Available</h3>
            <p className="text-sm text-orange-800 mb-3">
              We noticed you might be going through a difficult time. Remember, professional help is available.
            </p>
            <div className="flex flex-wrap gap-2">
              {crisisContacts.slice(0, 2).map((contact, index) => (
                <a
                  key={index}
                  href={`tel:${contact.number}`}
                  className="text-xs px-3 py-1.5 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition font-medium"
                >
                  {contact.name}: {contact.number}
                </a>
              ))}
            </div>
          </div>

          {dismissible && (
            <button
              onClick={handleDismiss}
              className="text-orange-600 hover:text-orange-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>
    );
  }

  // Info variant - informational
  return (
    <div className={`bg-blue-50 border border-blue-200 rounded-xl p-4 ${className}`}>
      <div className="flex items-start gap-3">
        <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
          <Phone className="w-4 h-4 text-blue-600" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-blue-900 mb-1 text-sm">Crisis Support</h3>
          <p className="text-xs text-blue-800 mb-2">
            24/7 helplines available if you need immediate support
          </p>
          <div className="flex flex-wrap gap-2 text-xs">
            {crisisContacts.map((contact, index) => (
              <span key={index} className="text-blue-700">
                {contact.name}: <a href={`tel:${contact.number}`} className="font-semibold hover:underline">{contact.number}</a>
              </span>
            ))}
          </div>
        </div>

        {dismissible && (
          <button
            onClick={handleDismiss}
            className="text-blue-600 hover:text-blue-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
