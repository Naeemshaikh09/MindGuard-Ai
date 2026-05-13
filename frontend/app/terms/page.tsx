"use client";

import Navbar from "@/components/layout/Navbar";
import PageContainer from "@/components/layout/PageContainer";
import { FileText, AlertTriangle, Shield, Clock, Scale } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-slate-50/50 pb-16">
      <Navbar />
      <PageContainer>
        <div className="py-8 max-w-4xl mx-auto">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex justify-center mb-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                <FileText className="h-8 w-8 text-primary" />
              </div>
            </div>
            <h1 className="text-2xl text-slate-900 mb-2" style={{ fontWeight: 800 }}>Terms of Service</h1>
            <p className="text-sm text-slate-600">Legal terms and conditions for using MindGuard AI</p>
            <p className="text-xs text-slate-400 mt-2">Last updated: April 30, 2026</p>
          </div>

          {/* Important Notice */}
          <div className="card p-6 mb-8 border-amber-200 bg-amber-50">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm text-amber-900 mb-2" style={{ fontWeight: 700 }}>Important Medical Disclaimer</h2>
                <p className="text-xs text-amber-800 leading-relaxed">
                  MindGuard AI provides mental wellness support and connects you with licensed professionals. 
                  Our AI chat and tools are not a substitute for professional medical advice, diagnosis, or treatment. 
                  Always consult qualified healthcare providers for medical concerns.
                </p>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-slate max-w-none">
            <div className="card p-8 space-y-8">
              
              {/* Acceptance */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>1. Acceptance of Terms</h2>
                <p className="text-sm text-slate-600 mb-3">
                  By accessing or using MindGuard AI ("Service"), you agree to be bound by these Terms of Service ("Terms"). 
                  If you disagree with any part of these terms, you may not access the Service.
                </p>
                <p className="text-sm text-slate-600">
                  These Terms apply to all visitors, users, and others who access or use the Service.
                </p>
              </section>

              {/* Description of Service */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>2. Description of Service</h2>
                <p className="text-sm text-slate-600 mb-3">MindGuard AI provides:</p>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>AI Mental Wellness Chat:</strong> 24/7 AI-powered conversations for emotional support</li>
                  <li><strong>Mood Tracking:</strong> Tools to log and analyze your emotional patterns</li>
                  <li><strong>Mental Health Assessments:</strong> Standardized screening tools (PHQ-9, GAD-7)</li>
                  <li><strong>Therapist Marketplace:</strong> Platform to find and book sessions with licensed professionals</li>
                  <li><strong>Digital Journal:</strong> Secure, encrypted personal journaling with AI insights</li>
                  <li><strong>Recovery Programs:</strong> Structured self-help programs for various mental health concerns</li>
                </ul>
              </section>

              {/* User Accounts */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>3. User Accounts</h2>
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Account Creation</h3>
                <ul className="text-sm text-slate-600 space-y-2 mb-4">
                  <li>You must be at least 18 years old to create an account</li>
                  <li>You must provide accurate and complete information</li>
                  <li>You are responsible for maintaining the security of your account</li>
                  <li>You must notify us immediately of any unauthorized use</li>
                </ul>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Account Responsibilities</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li>Keep your login credentials confidential</li>
                  <li>Use strong passwords and enable two-factor authentication</li>
                  <li>You are liable for all activities under your account</li>
                  <li>One account per person (no sharing or multiple accounts)</li>
                </ul>
              </section>

              {/* Acceptable Use */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>4. Acceptable Use Policy</h2>
                
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>You May:</h3>
                <ul className="text-sm text-slate-600 space-y-2 mb-4">
                  <li>Use the Service for personal mental wellness support</li>
                  <li>Share your experiences in community forums respectfully</li>
                  <li>Book and attend therapy sessions through our platform</li>
                  <li>Export your personal data as permitted</li>
                </ul>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>You May Not:</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li>Use the Service for any illegal or unauthorized purpose</li>
                  <li>Harass, abuse, or harm other users or healthcare providers</li>
                  <li>Share false, misleading, or harmful information</li>
                  <li>Attempt to gain unauthorized access to our systems</li>
                  <li>Use automated tools to scrape or extract data</li>
                  <li>Impersonate others or create fake accounts</li>
                  <li>Share graphic content related to self-harm or suicide methods</li>
                  <li>Promote or sell products/services without permission</li>
                </ul>
              </section>

              {/* Medical Disclaimer */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>5. Medical Disclaimer</h2>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <p className="text-sm text-red-800" style={{ fontWeight: 600 }}>
                    ⚠️ MindGuard AI is not a medical device and does not provide medical advice.
                  </p>
                </div>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>Not Medical Advice:</strong> Our AI chat and tools provide general wellness support, not medical diagnosis or treatment</li>
                  <li><strong>Emergency Situations:</strong> For mental health emergencies, contact emergency services (112) or crisis helplines immediately</li>
                  <li><strong>Professional Care:</strong> Always consult licensed healthcare providers for medical concerns</li>
                  <li><strong>Medication:</strong> Never start, stop, or change medications based on our Service alone</li>
                  <li><strong>Crisis Support:</strong> Our crisis detection is supplementary - seek immediate professional help when needed</li>
                </ul>
              </section>

              {/* Therapist Services */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>6. Therapist Services</h2>
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Platform Role</h3>
                <ul className="text-sm text-slate-600 space-y-2 mb-4">
                  <li>MindGuard AI is a platform that connects users with independent licensed therapists</li>
                  <li>We verify therapist credentials but are not responsible for the quality of their services</li>
                  <li>Therapeutic relationships are between you and the individual therapist</li>
                  <li>We facilitate booking and payment but are not party to the therapeutic relationship</li>
                </ul>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Booking & Cancellation</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li><strong>Cancellation Policy:</strong> 24+ hours: full refund, 12-24 hours: 50% refund, under 12 hours: no refund</li>
                  <li><strong>No-Show Policy:</strong> Therapist no-shows receive full refund + ₹200 credit</li>
                  <li><strong>Rescheduling:</strong> Subject to therapist availability and cancellation policy</li>
                  <li><strong>Technical Issues:</strong> We'll provide full refund for platform-related session disruptions</li>
                </ul>
              </section>

              {/* Payment Terms */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>7. Payment Terms</h2>
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Subscription Plans</h3>
                <ul className="text-sm text-slate-600 space-y-2 mb-4">
                  <li><strong>Free Plan:</strong> Limited features with usage caps</li>
                  <li><strong>Plus Plan:</strong> ₹299/month or ₹2,999/year (save 20%)</li>
                  <li><strong>Care Plan:</strong> ₹999/month or ₹9,999/year (save 20%)</li>
                  <li><strong>Auto-Renewal:</strong> Subscriptions renew automatically unless cancelled</li>
                </ul>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Payment Processing</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li>All payments processed securely through Razorpay</li>
                  <li>We don't store your payment card details</li>
                  <li>Prices include applicable taxes (GST)</li>
                  <li>Refunds processed to original payment method within 5-7 business days</li>
                </ul>
              </section>

              {/* Intellectual Property */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>8. Intellectual Property</h2>
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Our Content</h3>
                <p className="text-sm text-slate-600 mb-3">
                  The Service and its original content, features, and functionality are owned by MindGuard AI and are 
                  protected by international copyright, trademark, patent, trade secret, and other intellectual property laws.
                </p>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>Your Content</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li>You retain ownership of content you create (journal entries, forum posts, etc.)</li>
                  <li>You grant us a license to use your content to provide the Service</li>
                  <li>You can delete your content anytime through your account settings</li>
                  <li>Anonymous, aggregated data may be used for research and service improvement</li>
                </ul>
              </section>

              {/* Privacy */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>9. Privacy</h2>
                <p className="text-sm text-slate-600">
                  Your privacy is important to us. Please review our <a href="/privacy-policy" className="text-primary hover:underline">Privacy Policy</a>, 
                  which also governs your use of the Service, to understand our practices.
                </p>
              </section>

              {/* Termination */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>10. Termination</h2>
                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>By You</h3>
                <ul className="text-sm text-slate-600 space-y-2 mb-4">
                  <li>You may terminate your account anytime through account settings</li>
                  <li>Account deletion has a 30-day grace period</li>
                  <li>Subscription cancellations take effect at the end of the current billing period</li>
                </ul>

                <h3 className="text-lg text-slate-800 mb-3" style={{ fontWeight: 600 }}>By Us</h3>
                <ul className="text-sm text-slate-600 space-y-2">
                  <li>We may suspend or terminate accounts for Terms violations</li>
                  <li>We'll provide notice except in cases of serious violations</li>
                  <li>We may discontinue the Service with 30 days' notice</li>
                </ul>
              </section>

              {/* Disclaimers */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>11. Disclaimers</h2>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-2" style={{ fontWeight: 600 }}>
                    THE SERVICE IS PROVIDED "AS IS" WITHOUT WARRANTIES OF ANY KIND.
                  </p>
                  <ul className="text-xs text-slate-500 space-y-1">
                    <li>We don't guarantee the Service will be uninterrupted or error-free</li>
                    <li>We don't warrant the accuracy of AI responses or assessments</li>
                    <li>We don't guarantee specific health outcomes</li>
                    <li>Third-party integrations may have their own terms and limitations</li>
                  </ul>
                </div>
              </section>

              {/* Limitation of Liability */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>12. Limitation of Liability</h2>
                <p className="text-sm text-slate-600 mb-3">
                  To the maximum extent permitted by law, MindGuard AI shall not be liable for any indirect, 
                  incidental, special, consequential, or punitive damages, including without limitation, 
                  loss of profits, data, use, goodwill, or other intangible losses.
                </p>
                <p className="text-sm text-slate-600">
                  Our total liability to you for all claims shall not exceed the amount you paid us in the 
                  12 months preceding the claim.
                </p>
              </section>

              {/* Governing Law */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>13. Governing Law</h2>
                <p className="text-sm text-slate-600">
                  These Terms shall be governed by and construed in accordance with the laws of India, 
                  without regard to its conflict of law provisions. Any disputes shall be resolved in 
                  the courts of Bangalore, Karnataka, India.
                </p>
              </section>

              {/* Changes to Terms */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>14. Changes to Terms</h2>
                <p className="text-sm text-slate-600">
                  We reserve the right to modify these Terms at any time. We'll notify you of significant 
                  changes via email or in-app notification. Your continued use of the Service after changes 
                  become effective constitutes acceptance of the new Terms.
                </p>
              </section>

              {/* Contact */}
              <section>
                <h2 className="text-xl text-slate-900 mb-4" style={{ fontWeight: 700 }}>15. Contact Information</h2>
                <div className="bg-slate-50 rounded-lg p-4">
                  <p className="text-sm text-slate-600 mb-2">
                    Questions about these Terms? Contact us:
                  </p>
                  <ul className="text-sm text-slate-600 space-y-1">
                    <li><strong>Email:</strong> legal@mindguard.ai</li>
                    <li><strong>Support:</strong> support@mindguard.ai</li>
                    <li><strong>Address:</strong> MindGuard AI Pvt. Ltd., Bangalore, India</li>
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
              These terms comply with Indian laws and international standards for digital health services.
            </p>
          </div>
        </div>
      </PageContainer>
    </main>
  );
}