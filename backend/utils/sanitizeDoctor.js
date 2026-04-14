/**
 * Doctor Data Sanitization Utilities
 * 
 * Ensures sensitive doctor data is properly sanitized before sending to clients.
 * Part of: Phase 2 - Doctor Verification Pipeline (Document Access Control)
 */

const { maskBankAccount, maskEmail, maskPhone } = require('./maskPII');

/**
 * Sanitize doctor data for public API responses
 * Removes all sensitive fields that should never be exposed publicly
 * 
 * @param {Object} doctor - Doctor document (plain object or Mongoose doc)
 * @returns {Object} Sanitized doctor object
 */
function sanitizeDoctorPublic(doctor) {
  if (!doctor) return null;
  
  // Convert to plain object if it's a Mongoose document
  const doc = doctor.toObject ? doctor.toObject() : { ...doctor };
  
  // Remove sensitive fields
  delete doc.documents;
  delete doc.bankDetails;
  delete doc.verificationHistory;
  delete doc.twoFactorSecret;
  delete doc.twoFactorEnabled;
  delete doc.twoFactorVerified;
  delete doc.digilockerVerified;
  delete doc.bankDetailsEncrypted;
  delete doc.registrationExpiryDate;
  
  return doc;
}

/**
 * Sanitize doctor data for admin API responses
 * Masks PII but keeps verification-related fields
 * Documents field is kept but should only contain public_ids (no URLs)
 * 
 * @param {Object} doctor - Doctor document
 * @returns {Object} Sanitized doctor object with masked PII
 */
function sanitizeDoctorAdmin(doctor) {
  if (!doctor) return null;
  
  // Convert to plain object if it's a Mongoose document
  const doc = doctor.toObject ? doctor.toObject() : { ...doctor };
  
  // Mask PII in bank details if present
  if (doc.bankDetails) {
    doc.bankDetails = {
      accountName: doc.bankDetails.accountName || '',
      accountNumber: doc.bankDetails.accountNumber ? maskBankAccount(doc.bankDetails.accountNumber) : '',
      ifscCode: doc.bankDetails.ifscCode || '',
      panNumber: doc.bankDetails.panNumber ? maskBankAccount(doc.bankDetails.panNumber) : '',
      upiId: doc.bankDetails.upiId || '',
      phonePeNumber: doc.bankDetails.phonePeNumber || '',
      paytmNumber: doc.bankDetails.paytmNumber || '',
    };
  }
  
  // Mask email and phone
  if (doc.email) {
    doc.emailMasked = maskEmail(doc.email);
  }
  if (doc.phone) {
    doc.phoneMasked = maskPhone(doc.phone);
  }
  
  // Remove 2FA secrets
  delete doc.twoFactorSecret;
  
  // Documents field should only contain public_ids, not URLs
  // This is enforced at the model level - we just verify here
  if (doc.documents) {
    // Ensure no URLs are present (they should be public_ids only)
    Object.keys(doc.documents).forEach(key => {
      const value = doc.documents[key];
      if (value && typeof value === 'string' && (value.startsWith('http://') || value.startsWith('https://'))) {
        // This should never happen - log it as a security issue
        const logger = require('./logger');
        logger.error(`SECURITY: Raw document URL found in doctor.documents.${key} for doctor ${doc._id}`);
        // Remove the URL to prevent exposure
        doc.documents[key] = '[URL_REMOVED_FOR_SECURITY]';
      }
    });
  }
  
  return doc;
}

/**
 * Sanitize doctor data for doctor's own profile view
 * Shows their own data but masks sensitive bank details
 * 
 * @param {Object} doctor - Doctor document
 * @returns {Object} Sanitized doctor object
 */
function sanitizeDoctorOwnProfile(doctor) {
  if (!doctor) return null;
  
  // Convert to plain object if it's a Mongoose document
  const doc = doctor.toObject ? doctor.toObject() : { ...doctor };
  
  // Mask bank account number (show last 4 digits only)
  if (doc.bankDetails && doc.bankDetails.accountNumber) {
    doc.bankDetails.accountNumberMasked = maskBankAccount(doc.bankDetails.accountNumber);
    // Keep full account number for editing, but mark it as sensitive
    doc.bankDetails.accountNumberFull = doc.bankDetails.accountNumber;
  }
  
  // Remove 2FA secret (they can regenerate if needed)
  delete doc.twoFactorSecret;
  
  // Documents should not include URLs - only public_ids
  // Doctor can request signed URLs via separate endpoint if needed
  
  return doc;
}

/**
 * Check if a string looks like a Cloudinary URL
 * Used to detect accidental URL exposure
 * 
 * @param {string} str - String to check
 * @returns {boolean} True if it looks like a URL
 */
function looksLikeURL(str) {
  if (!str || typeof str !== 'string') return false;
  return str.startsWith('http://') || 
         str.startsWith('https://') || 
         str.includes('cloudinary.com') ||
         str.includes('res.cloudinary.com');
}

/**
 * Validate that doctor documents don't contain URLs
 * Should be called before saving doctor data
 * 
 * @param {Object} documents - Doctor documents object
 * @returns {Object} { valid: boolean, errors: string[] }
 */
function validateDocumentFields(documents) {
  const errors = [];
  
  if (!documents) {
    return { valid: true, errors: [] };
  }
  
  const fields = ['degreeCertificate', 'registrationProof', 'governmentId', 'panCard', 'selfiePhoto'];
  
  fields.forEach(field => {
    const value = documents[field];
    if (value && looksLikeURL(value)) {
      errors.push(`${field} contains a URL instead of a public_id. Store only the public_id.`);
    }
  });
  
  return {
    valid: errors.length === 0,
    errors
  };
}

module.exports = {
  sanitizeDoctorPublic,
  sanitizeDoctorAdmin,
  sanitizeDoctorOwnProfile,
  looksLikeURL,
  validateDocumentFields
};
