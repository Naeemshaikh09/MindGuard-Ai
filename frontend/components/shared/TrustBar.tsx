'use client';

import { Shield, CheckCircle, Lock, Award } from 'lucide-react';

interface TrustBarProps {
  variant?: 'default' | 'compact' | 'detailed';
  className?: string;
}

/**
 * TrustBar Component
 * 
 * Displays trust indicators to build user confidence.
 * Used on landing page, doctor profiles, booking flow, etc.
 * 
 * Variants:
 * - default: Full trust indicators with icons
 * - compact: Minimal version for mobile
 * - detailed: Extended version with descriptions
 */
export default function TrustBar({ variant = 'default', className = '' }: TrustBarProps) {
  const trustIndicators = [
    {
      icon: Shield,
      label: 'DPDP Compliant',
      description: 'Your data is protected under India\'s Digital Personal Data Protection Act 2023',
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      icon: Lock,
      label: 'End-to-End Encrypted',
      description: 'All conversations and personal data are encrypted with bank-grade security',
      color: 'text-green-600',
      bgColor: 'bg-green-50',
    },
    {
      icon: CheckCircle,
      label: 'Verified Professionals',
      description: '3-layer verification process for all mental health professionals',
      color: 'text-purple-600',
      bgColor: 'bg-purple-50',
    },
    {
      icon: Award,
      label: 'ISO Certified',
      description: 'Platform meets international standards for healthcare data security',
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
    },
  ];

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-4 overflow-x-auto py-2 ${className}`}>
        {trustIndicators.map((indicator, index) => {
          const Icon = indicator.icon;
          return (
            <div
              key={index}
              className="flex items-center gap-2 flex-shrink-0 px-3 py-1.5 bg-white rounded-full border border-gray-200 shadow-sm"
            >
              <Icon className={`w-4 h-4 ${indicator.color}`} />
              <span className="text-xs font-medium text-gray-700 whitespace-nowrap">
                {indicator.label}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  if (variant === 'detailed') {
    return (
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
        {trustIndicators.map((indicator, index) => {
          const Icon = indicator.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition"
            >
              <div className={`w-10 h-10 ${indicator.bgColor} rounded-lg flex items-center justify-center mb-3`}>
                <Icon className={`w-5 h-5 ${indicator.color}`} />
              </div>
              <h3 className="font-semibold text-gray-900 mb-1">{indicator.label}</h3>
              <p className="text-sm text-gray-600">{indicator.description}</p>
            </div>
          );
        })}
      </div>
    );
  }

  // Default variant
  return (
    <div className={`bg-gradient-to-r from-brand-50 to-purple-50 border border-brand-100 rounded-xl p-4 ${className}`}>
      <div className="flex items-center justify-center gap-6 flex-wrap">
        {trustIndicators.map((indicator, index) => {
          const Icon = indicator.icon;
          return (
            <div key={index} className="flex items-center gap-2">
              <div className={`w-8 h-8 ${indicator.bgColor} rounded-lg flex items-center justify-center`}>
                <Icon className={`w-4 h-4 ${indicator.color}`} />
              </div>
              <span className="text-sm font-medium text-gray-800">{indicator.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
