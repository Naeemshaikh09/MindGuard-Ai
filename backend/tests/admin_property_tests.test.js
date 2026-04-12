// admin_property_tests.test.js
// Feature: mindguard-admin-console
// Property-based tests using fast-check — pure function tests only, no DB
// Spec: admin-console/design.md — Testing Strategy, Properties 1, 4, 9, 10, 11, 13

const fc = require('fast-check');
const { ADMIN_PERMISSIONS, hasPermission, normalizeRole } = require('../utils/adminPermissions');
const { maskEmail, maskPhone, maskBankAccount } = require('../utils/maskPII');

// Import shouldDeactivate directly from the module without triggering DB models
// We mock the DB models before requiring the job
jest.mock('../models/User', () => ({}));
jest.mock('../models/AuditLog', () => ({ insertMany: jest.fn() }));
const { shouldDeactivate } = require('../worker/jobs/adminInactivityJob');

// ─── SLA breach classifier (pure function extracted for testing) ──────────────
function classifySLABreach(elapsedHours) {
  if (elapsedHours >= 48) return 'red';
  if (elapsedHours >= 36) return 'amber';
  return 'none';
}

// ─── AI failure rate classifier ───────────────────────────────────────────────
function classifyAIFailureRate(rate) {
  return rate > 0.05 ? 'critical' : 'normal';
}

// ─── Verification state machine ───────────────────────────────────────────────
function computeVerificationStatus(identityStatus, credentialStatus, platformReviewed) {
  if (identityStatus === 'rejected' || credentialStatus === 'rejected') return 'rejected';
  if (identityStatus === 'verified' && credentialStatus === 'verified' && platformReviewed) return 'approved';
  if (identityStatus === 'verified' || credentialStatus === 'verified') return 'under_review';
  return 'pending';
}

// ─── Moderation queue sort ────────────────────────────────────────────────────
const SEVERITY_ORDER = { escalated: 3, auto_hidden: 2, under_review: 1 };
function sortModerationQueue(items) {
  return [...items].sort((a, b) => {
    const sa = SEVERITY_ORDER[a.moderationStatus] ?? 0;
    const sb = SEVERITY_ORDER[b.moderationStatus] ?? 0;
    if (sb !== sa) return sb - sa;
    return (b.reportCount || 0) - (a.reportCount || 0);
  });
}

// ─────────────────────────────────────────────────────────────────────────────

describe('Admin Console Property-Based Tests', () => {

  // Feature: mindguard-admin-console, Property 1: Role permission resolver is complete and non-overlapping
  describe('Property 1: Permission resolver completeness', () => {
    const ALL_ROLES = Object.keys(ADMIN_PERMISSIONS);

    test('every defined role has a non-empty permission set', () => {
      ALL_ROLES.forEach(role => {
        const perms = ADMIN_PERMISSIONS[role];
        expect(Array.isArray(perms)).toBe(true);
        expect(perms.length).toBeGreaterThan(0);
      });
    });

    test('super_admin has wildcard permission', () => {
      expect(ADMIN_PERMISSIONS.super_admin).toContain('*');
    });

    test('non-super_admin roles do not have wildcard', () => {
      ALL_ROLES.filter(r => r !== 'super_admin').forEach(role => {
        expect(ADMIN_PERMISSIONS[role]).not.toContain('*');
      });
    });

    test('fc: hasPermission returns true for super_admin on any permission string', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        (perm) => hasPermission('super_admin', perm) === true
      ), { numRuns: 100 });
    });

    test('fc: hasPermission returns false for unknown role', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => !Object.keys(ADMIN_PERMISSIONS).includes(s) && s !== 'admin' && s !== 'developer'),
        fc.string({ minLength: 1, maxLength: 30 }),
        (role, perm) => hasPermission(role, perm) === false
      ), { numRuns: 100 });
    });

    test('fc: normalizeRole maps admin→super_admin and developer→developer_ops', () => {
      fc.assert(fc.property(
        fc.constantFrom('admin', 'developer', 'super_admin', 'verification_admin', 'support_admin', 'moderation_admin', 'finance_admin', 'developer_ops'),
        (role) => {
          const normalized = normalizeRole(role);
          if (role === 'admin') return normalized === 'super_admin';
          if (role === 'developer') return normalized === 'developer_ops';
          return normalized === role;
        }
      ), { numRuns: 100 });
    });
  });

  // Feature: mindguard-admin-console, Property 4: SLA breach classifier is monotonically correct
  describe('Property 4: SLA breach classifier monotonicity', () => {
    test('fc: none when elapsed < 36h', () => {
      fc.assert(fc.property(
        fc.integer({ min: 0, max: 35 }),
        (hours) => classifySLABreach(hours) === 'none'
      ), { numRuns: 100 });
    });

    test('fc: amber when 36 <= elapsed < 48', () => {
      fc.assert(fc.property(
        fc.integer({ min: 36, max: 47 }),
        (hours) => classifySLABreach(hours) === 'amber'
      ), { numRuns: 100 });
    });

    test('fc: red when elapsed >= 48', () => {
      fc.assert(fc.property(
        fc.integer({ min: 48, max: 10000 }),
        (hours) => classifySLABreach(hours) === 'red'
      ), { numRuns: 100 });
    });

    test('boundary: exactly 36h is amber', () => {
      expect(classifySLABreach(36)).toBe('amber');
    });

    test('boundary: exactly 48h is red', () => {
      expect(classifySLABreach(48)).toBe('red');
    });

    test('boundary: 35.9h is none', () => {
      expect(classifySLABreach(35.9)).toBe('none');
    });
  });

  // Feature: mindguard-admin-console, Property 3: Verification state machine is deterministic
  describe('Property 3: Verification state machine determinism', () => {
    const LAYER_STATUSES = ['pending', 'verified', 'rejected'];

    test('fc: rejected if any layer is rejected', () => {
      fc.assert(fc.property(
        fc.constantFrom(...LAYER_STATUSES),
        fc.constantFrom(...LAYER_STATUSES),
        fc.boolean(),
        (id, cred, platform) => {
          if (id === 'rejected' || cred === 'rejected') {
            return computeVerificationStatus(id, cred, platform) === 'rejected';
          }
          return true;
        }
      ), { numRuns: 200 });
    });

    test('fc: approved only when all layers verified and platform reviewed', () => {
      fc.assert(fc.property(
        fc.constantFrom(...LAYER_STATUSES),
        fc.constantFrom(...LAYER_STATUSES),
        fc.boolean(),
        (id, cred, platform) => {
          const result = computeVerificationStatus(id, cred, platform);
          if (result === 'approved') {
            return id === 'verified' && cred === 'verified' && platform === true;
          }
          return true;
        }
      ), { numRuns: 200 });
    });

    test('specific: all verified + platform = approved', () => {
      expect(computeVerificationStatus('verified', 'verified', true)).toBe('approved');
    });

    test('specific: one rejected = rejected', () => {
      expect(computeVerificationStatus('rejected', 'verified', true)).toBe('rejected');
      expect(computeVerificationStatus('verified', 'rejected', false)).toBe('rejected');
    });

    test('specific: partial = under_review', () => {
      expect(computeVerificationStatus('verified', 'pending', false)).toBe('under_review');
    });

    test('specific: all pending = pending', () => {
      expect(computeVerificationStatus('pending', 'pending', false)).toBe('pending');
    });
  });

  // Feature: mindguard-admin-console, Property 9: AI failure rate alert threshold
  describe('Property 9: AI failure rate alert threshold', () => {
    test('fc: critical when rate > 0.05', () => {
      fc.assert(fc.property(
        fc.float({ min: 0.051, max: 1.0, noNaN: true }),
        (rate) => classifyAIFailureRate(rate) === 'critical'
      ), { numRuns: 100 });
    });

    test('fc: normal when rate <= 0.05', () => {
      fc.assert(fc.property(
        fc.float({ min: 0, max: 0.05, noNaN: true }),
        (rate) => classifyAIFailureRate(rate) === 'normal'
      ), { numRuns: 100 });
    });

    test('boundary: exactly 0.05 is normal', () => {
      expect(classifyAIFailureRate(0.05)).toBe('normal');
    });

    test('boundary: 0.051 is critical', () => {
      expect(classifyAIFailureRate(0.051)).toBe('critical');
    });
  });

  // Feature: mindguard-admin-console, Property 10: Bank account masking preserves only last 4 digits
  describe('Property 10: Bank account masking', () => {
    test('fc: last 4 chars preserved exactly', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 5, maxLength: 20 }).filter(s => /^\d+$/.test(s)),
        (account) => {
          const masked = maskBankAccount(account);
          return masked.endsWith(account.slice(-4));
        }
      ), { numRuns: 100 });
    });

    test('fc: all chars except last 4 are asterisks', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 5, maxLength: 20 }).filter(s => /^\d+$/.test(s)),
        (account) => {
          const masked = maskBankAccount(account);
          const prefix = masked.slice(0, masked.length - 4);
          return prefix.split('').every(c => c === '*');
        }
      ), { numRuns: 100 });
    });

    test('fc: masked length equals original length', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 5, maxLength: 20 }).filter(s => /^\d+$/.test(s)),
        (account) => maskBankAccount(account).length === account.length
      ), { numRuns: 100 });
    });
  });

  // Feature: mindguard-admin-console, Property 11: PII masking format
  describe('Property 11: PII masking format', () => {
    test('fc: maskEmail format is [2chars]***@[domain]', () => {
      fc.assert(fc.property(
        fc.emailAddress(),
        (email) => {
          const masked = maskEmail(email);
          const atIdx = email.indexOf('@');
          const domain = email.slice(atIdx);
          return masked.includes('***') && masked.endsWith(domain);
        }
      ), { numRuns: 100 });
    });

    test('fc: maskPhone always contains +91-XXXXX-', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 10, maxLength: 13 }).filter(s => /^\+?91?\d{10}$/.test(s)),
        (phone) => {
          const masked = maskPhone(phone);
          return masked.startsWith('+91-XXXXX-');
        }
      ), { numRuns: 100 });
    });

    test('fc: maskPhone last 4 digits preserved', () => {
      fc.assert(fc.property(
        fc.string({ minLength: 10, maxLength: 13 }).filter(s => /^\+?91?\d{10}$/.test(s)),
        (phone) => {
          const digits = phone.replace(/\D/g, '');
          const last4 = digits.slice(-4);
          return maskPhone(phone).endsWith(last4);
        }
      ), { numRuns: 100 });
    });
  });

  // Feature: mindguard-admin-console, Property 13: Inactive admin account deactivation classifier
  describe('Property 13: Admin inactivity deactivation classifier', () => {
    const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

    test('fc: shouldDeactivate true when lastActiveAt > 90 days ago', () => {
      fc.assert(fc.property(
        fc.integer({ min: 91, max: 3650 }),
        (daysAgo) => {
          const lastActiveAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
          return shouldDeactivate(lastActiveAt) === true;
        }
      ), { numRuns: 100 });
    });

    test('fc: shouldDeactivate false when lastActiveAt <= 90 days ago', () => {
      fc.assert(fc.property(
        fc.integer({ min: 0, max: 89 }),
        (daysAgo) => {
          const lastActiveAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
          return shouldDeactivate(lastActiveAt) === false;
        }
      ), { numRuns: 100 });
    });

    test('boundary: exactly 90 days is NOT deactivated (> not >=)', () => {
      const exactly90 = new Date(Date.now() - NINETY_DAYS_MS);
      expect(shouldDeactivate(exactly90)).toBe(false);
    });

    test('boundary: 90 days + 1ms IS deactivated', () => {
      const just_over = new Date(Date.now() - NINETY_DAYS_MS - 1);
      expect(shouldDeactivate(just_over)).toBe(true);
    });

    test('null lastActiveAt returns false', () => {
      expect(shouldDeactivate(null)).toBe(false);
    });
  });

  // Feature: mindguard-admin-console, Property 7: Moderation queue sort order
  describe('Property 7: Moderation queue sort order', () => {
    const STATUSES = ['escalated', 'auto_hidden', 'under_review'];

    test('fc: escalated items always before auto_hidden', () => {
      fc.assert(fc.property(
        fc.array(fc.record({
          _id: fc.string({ minLength: 1 }),
          moderationStatus: fc.constantFrom(...STATUSES),
          reportCount: fc.integer({ min: 0, max: 100 }),
        }), { minLength: 2, maxLength: 20 }),
        (items) => {
          const sorted = sortModerationQueue(items);
          let lastEscalatedIdx = -1;
          let firstAutoHiddenIdx = sorted.length;
          sorted.forEach((item, i) => {
            if (item.moderationStatus === 'escalated') lastEscalatedIdx = i;
            if (item.moderationStatus === 'auto_hidden' && i < firstAutoHiddenIdx) firstAutoHiddenIdx = i;
          });
          return lastEscalatedIdx < firstAutoHiddenIdx || firstAutoHiddenIdx === sorted.length;
        }
      ), { numRuns: 100 });
    });

    test('fc: within same status, higher reportCount comes first', () => {
      fc.assert(fc.property(
        fc.array(fc.record({
          _id: fc.string({ minLength: 1 }),
          moderationStatus: fc.constant('auto_hidden'),
          reportCount: fc.integer({ min: 0, max: 100 }),
        }), { minLength: 2, maxLength: 20 }),
        (items) => {
          const sorted = sortModerationQueue(items);
          for (let i = 0; i < sorted.length - 1; i++) {
            if ((sorted[i].reportCount || 0) < (sorted[i + 1].reportCount || 0)) return false;
          }
          return true;
        }
      ), { numRuns: 100 });
    });
  });

});
