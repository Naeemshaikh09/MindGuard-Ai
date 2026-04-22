"use client";

import { Award, ExternalLink, Calendar, CheckCircle2 } from "lucide-react";

type Certification = {
  name: string;
  issuingOrganization: string;
  issueDate?: string;
  expiryDate?: string;
  credentialId?: string;
  credentialUrl?: string;
};

type CertificationsProps = {
  certifications: Certification[];
  awards?: Array<{
    title: string;
    issuingOrganization: string;
    date?: string;
    description?: string;
  }>;
};

export default function Certifications({ certifications, awards }: CertificationsProps) {
  if (!certifications?.length && !awards?.length) return null;

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    try {
      return new Date(dateString).toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      });
    } catch {
      return null;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
      <h3 className="text-lg text-slate-900 mb-4 flex items-center gap-2" style={{ fontWeight: 800 }}>
        <Award className="h-5 w-5 text-primary" />
        Certifications & Awards
      </h3>

      <div className="space-y-6">
        {/* Certifications */}
        {certifications && certifications.length > 0 && (
          <div>
            <h4 className="text-sm text-slate-700 mb-3" style={{ fontWeight: 700 }}>
              Professional Certifications
            </h4>
            <div className="space-y-3">
              {certifications.map((cert, index) => (
                <div
                  key={index}
                  className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0" />
                        <p className="text-sm text-slate-900" style={{ fontWeight: 700 }}>
                          {cert.name}
                        </p>
                      </div>
                      <p className="text-xs text-slate-600 mb-2">
                        {cert.issuingOrganization}
                      </p>
                      
                      {/* Date range */}
                      {(cert.issueDate || cert.expiryDate) && (
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {formatDate(cert.issueDate)}
                            {cert.expiryDate && ` - ${formatDate(cert.expiryDate)}`}
                            {!cert.expiryDate && ' - Present'}
                          </span>
                        </div>
                      )}
                      
                      {/* Credential ID */}
                      {cert.credentialId && (
                        <p className="text-xs text-slate-400 mt-1">
                          ID: {cert.credentialId}
                        </p>
                      )}
                    </div>
                    
                    {/* Verify link */}
                    {cert.credentialUrl && (
                      <a
                        href={cert.credentialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 transition-colors shrink-0"
                        style={{ fontWeight: 600 }}
                      >
                        Verify
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Awards */}
        {awards && awards.length > 0 && (
          <div>
            <h4 className="text-sm text-slate-700 mb-3" style={{ fontWeight: 700 }}>
              Awards & Recognition
            </h4>
            <div className="space-y-3">
              {awards.map((award, index) => (
                <div
                  key={index}
                  className="p-4 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl border border-amber-200"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 shrink-0">
                      <Award className="h-5 w-5 text-amber-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 700 }}>
                        {award.title}
                      </p>
                      <p className="text-xs text-slate-600 mb-1">
                        {award.issuingOrganization}
                      </p>
                      {award.date && (
                        <p className="text-xs text-slate-500">
                          {formatDate(award.date)}
                        </p>
                      )}
                      {award.description && (
                        <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                          {award.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Trust indicator */}
      <div className="mt-4 p-3 bg-emerald-50 rounded-xl border border-emerald-200">
        <p className="text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span style={{ fontWeight: 600 }}>
            All credentials verified by MindGuard Care
          </span>
        </p>
      </div>
    </div>
  );
}
