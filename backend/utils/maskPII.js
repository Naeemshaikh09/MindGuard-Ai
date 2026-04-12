// maskPII.js — PII masking utilities for admin console display
// Spec: admin-console/design.md — Property 11 (PII masking format)
// Spec: admin-console/design.md — Property 10 (bank account masking)

/**
 * Mask email: first 2 chars + *** + @domain
 * e.g. "john.doe@gmail.com" → "jo***@gmail.com"
 */
function maskEmail(str) {
  if (!str || typeof str !== 'string') return '***';
  const atIdx = str.indexOf('@');
  if (atIdx < 0) return '***';
  const local = str.slice(0, atIdx);
  const domain = str.slice(atIdx); // includes @
  const visible = local.slice(0, 2) || local;
  return `${visible}***${domain}`;
}

/**
 * Mask phone: +91-XXXXX-[last 4 digits]
 * Works with or without country code prefix.
 * e.g. "+919876543210" → "+91-XXXXX-3210"
 */
function maskPhone(str) {
  if (!str || typeof str !== 'string') return '***';
  const digits = str.replace(/\D/g, '');
  if (digits.length < 4) return '***';
  const last4 = digits.slice(-4);
  return `+91-XXXXX-${last4}`;
}

/**
 * Mask bank account: replace all but last 4 chars with *
 * e.g. "123456789012" → "********9012"
 */
function maskBankAccount(str) {
  if (!str || typeof str !== 'string') return '****';
  if (str.length <= 4) return str;
  return '*'.repeat(str.length - 4) + str.slice(-4);
}

module.exports = { maskEmail, maskPhone, maskBankAccount };
