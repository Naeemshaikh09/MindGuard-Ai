"use client";

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { Shield, Eye, Lock, Database, UserCheck, Clock } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-8 max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <Shield className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h1 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>Privacy Policy</h1>
            <p className="text-sm text-slate-600">How we collect, use, and protect your personal information</p>
            <p className="text-xs text-slate-400 mt-2">Last updated: April 30, 2026</p>
          </div>

          {/* Quick Summary */}
          <div className="card p-6 mb-8 border-primary/20 bg-primary/5">
            <h2 className="text-lg text-slate-900 mb-4" style={{ fontWeight: 700 }}>Privacy at a Glance</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="flex items-start gap-3">
                <Lock className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 600 }}>End-to-End Encryption</p>
                  <p className="text-xs text-slate-600">Your journal entries and sensitive data are encrypted with AES-256</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Eye className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 600 }}>No Data Selling</p>
                  <p className="text-xs text-slate-600">We never sell your personal data to third parties</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <UserCheck className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-slate-900 mb-1" style={{ fontWeight: 600 }}>Your Control</p>
                  <p className="text-xs text-slate-600">Export or delete your data anytime</p>
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-slate max-w-none">
            <div className="card p-8 space-y-8">
              
              {/* Information We Collect */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>1. Information We Collect</h2>
                
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Information You Provide</h3>
                <ul className="text-sm text-slate-600 space-y-2 mb-4">
                  <li><strong>Account Information:</strong> Display name, email address, phone number (optional), age group, gender (optional)</li>
                  <li><strong>Health Data:</strong> Mood logs, journal entries, assessment responses (PHQ-9, GAD-7), chat conversations with AI</li>
                  <li><strong>Profile Data:</strong> Profile photo, bio, preferences, notification settings</li>
                  <li><strong>Payment Information:</strong> Processed securely through Razorpay (we don't store card details)</li>
                </ul>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Information We Collect Automatically</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>Usage Data:</strong> Pages visited, features used, time spent in app</li>
                  <li><strong>Device Information:</strong> Browser type, operating system, IP address</li>
                  <li><strong>Cookies:</strong> Authentication tokens, preferences, analytics (see Cookie Policy)</li>
                </ul>
              </section>

              {/* How We Use Information */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>2. How We Use Your Information</h2>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>Provide Services:</strong> AI chat responses, mood tracking, care path recommendations</li>
                  <li><strong>Personalization:</strong> Tailored insights, doctor matching, content recommendations</li>
                  <li><strong>Communication:</strong> Booking confirmations, session reminders, important updates</li>
                  <li><strong>Safety:</strong> Crisis detection, risk assessment, emergency response</li>
                  <li><strong>Improvement:</strong> Analyze usage patterns to improve our services (anonymized data only)</li>
                  <li><strong>Legal Compliance:</strong> Comply with applicable laws and regulations</li>
                </ul>
              </section>

              {/* Data Sharing */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>3. How We Share Your Information</h2>
                
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
                  <p className="text-sm text-green-800" style={{ fontWeight: 600 }}>
                    ✅ We never sell your personal data to advertisers or data brokers.
                  </p>
                </div>

                <p className="text-sm text-slate-600 mb-3">We only share your information in these limited circumstances:</p>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>With Your Consent:</strong> When you explicitly choose to share assessment results with a therapist</li>
                  <li><strong>Service Providers:</strong> Trusted partners who help us operate (hosting, analytics, payment processing)</li>
                  <li><strong>Legal Requirements:</strong> When required by law or to protect safety</li>
                  <li><strong>Emergency Situations:</strong> To prevent imminent harm (crisis intervention)</li>
                  <li><strong>Anonymized Research:</strong> Only if you opt-in, and data is fully anonymized</li>
                </ul>
              </section>

              {/* Data Security */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>4. Data Security</h2>
                <p className="text-sm text-slate-600 mb-3">We implement industry-standard security measures:</p>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>Encryption:</strong> AES-256 encryption for sensitive data, TLS 1.3 for data in transit</li>
                  <li><strong>Access Controls:</strong> Role-based access, 2FA for staff, regular access reviews</li>
                  <li><strong>Infrastructure:</strong> Secure cloud hosting, regular security audits, penetration testing</li>
                  <li><strong>Monitoring:</strong> 24/7 security monitoring, incident response procedures</li>
                </ul>
              </section>

              {/* Your Rights */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>5. Your Privacy Rights</h2>
                <p className="text-sm text-slate-600 mb-3">Under the DPDP Act 2023 and international privacy laws, you have the right to:</p>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>Access:</strong> Request a copy of all your personal data</li>
                  <li><strong>Correction:</strong> Update or correct inaccurate information</li>
                  <li><strong>Deletion:</strong> Request deletion of your account and data (30-day grace period)</li>
                  <li><strong>Portability:</strong> Export your data in a machine-readable format</li>
                  <li><strong>Consent Withdrawal:</strong> Change your privacy preferences anytime</li>
                  <li><strong>Restriction:</strong> Limit how we process your data</li>
                </ul>
                <p className="text-sm text-slate-600 mt-3">
                  To exercise these rights, visit your <a href="/settings/privacy" className="text-primary hover:underline">Privacy Settings</a> or contact us at privacy@mindguard.ai
                </p>
              </section>

              {/* Data Retention */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>6. Data Retention</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-2 text-slate-900" style={{ fontWeight: 600 }}>Data Type</th>
                        <th className="text-left py-2 text-slate-900" style={{ fontWeight: 600 }}>Retention Period</th>
                        <th className="text-left py-2 text-slate-900" style={{ fontWeight: 600 }}>Reason</th>
                      </tr>
                    </thead>
                    <tbody className="text-slate-600">
                      <tr className="border-b border-slate-100">
                        <td className="py-2">Active user data</td>
                        <td className="py-2">Until account deletion</td>
                        <td className="py-2">Service provision</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-2">Chat & mood logs</td>
                        <td className="py-2">2 years</td>
                        <td className="py-2">Trend analysis</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-2">Assessment results</td>
                        <td className="py-2">5 years</td>
                        <td className="py-2">Medical records</td>
                      </tr>
                      <tr className="border-b border-slate-100">
                        <td className="py-2">Payment records</td>
                        <td className="py-2">7 years</td>
                        <td className="py-2">Tax compliance</td>
                      </tr>
                      <tr>
                        <td className="py-2">Audit logs</td>
                        <td className="py-2">7 years</td>
                        <td className="py-2">Security & compliance</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              {/* International Transfers */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>7. International Data Transfers</h2>
                <p className="text-sm text-slate-600">
                  Your data is primarily stored in India. When we use international service providers (like cloud hosting), 
                  we ensure adequate protection through standard contractual clauses and security measures equivalent to 
                  Indian data protection standards.
                </p>
              </section>

              {/* Children's Privacy */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>8. Children's Privacy</h2>
                <p className="text-sm text-slate-600">
                  MindGuard AI is intended for users 18 years and older. We do not knowingly collect personal information 
                  from children under 18. If you believe we have collected information from a child, please contact us 
                  immediately at privacy@mindguard.ai
                </p>
              </section>

              {/* Changes to Policy */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>9. Changes to This Policy</h2>
                <p className="text-sm text-slate-600">
                  We may update this Privacy Policy from time to time. We'll notify you of significant changes via email 
                  or in-app notification. Your continued use of MindGuard AI after changes become effective constitutes 
                  acceptance of the updated policy.
                </p>
              </section>

              {/* Contact */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>10. Contact Us</h2>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-2">
                    If you have questions about this Privacy Policy or your personal data:
                  </p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li><strong>Email:</strong> privacy@mindguard.ai</li>
                    <li><strong>Data Protection Officer:</strong> dpo@mindguard.ai</li>
                    <li><strong>Address:</strong> MindGuard AI Pvt. Ltd., Bangalore, India</li>
                    <li><strong>Response Time:</strong> We respond to privacy requests within 30 days</li>
                  </ul>
                </div>
              </section>

            </div>
          </div>

          {/* Footer */}
          <div className="text-center mt-8 pt-8 border-t border-slate-200">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-slate-400" />
              <span className="text-xs text-slate-500">Last updated: April 30, 2026</span>
            </div>
            <p className="text-xs text-slate-400">
              This policy is compliant with the Digital Personal Data Protection Act 2023 (India) and international privacy standards.
            </p>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}