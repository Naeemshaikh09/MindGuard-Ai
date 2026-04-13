// Secure file upload middleware — Section 6 of security PDF
// Protections: MIME type check, file size limit, filename sanitization, type whitelist
const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const logger = require('../utils/logger');

// Allowed MIME types for doctor documents
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

// Allowed extensions (double-check against MIME)
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);

// Max file size: 5MB
const MAX_FILE_SIZE = 5 * 1024 * 1024;

// File filter — validates MIME type and extension
const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const mime = file.mimetype.toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime)) {
    logger.warn(`UPLOAD_BLOCKED mime=${mime} filename=${file.originalname} ip=${req.ip}`);
    return cb(new Error(`File type not allowed. Only PDF, JPG, PNG, WEBP are accepted.`), false);
  }

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    logger.warn(`UPLOAD_BLOCKED ext=${ext} filename=${file.originalname} ip=${req.ip}`);
    return cb(new Error(`File extension not allowed.`), false);
  }

  // Extra: block double extensions like "malware.pdf.exe"
  const parts = file.originalname.split('.');
  if (parts.length > 2) {
    const secondExt = '.' + parts[parts.length - 2].toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(secondExt) && parts.length > 2) {
      // Allow "my.document.pdf" but block "file.exe.pdf"
      const suspicious = ['.exe', '.sh', '.bat', '.cmd', '.js', '.php', '.py', '.rb'];
      if (suspicious.some(s => file.originalname.toLowerCase().includes(s))) {
        logger.warn(`UPLOAD_BLOCKED double_ext filename=${file.originalname} ip=${req.ip}`);
        return cb(new Error('Suspicious file name detected.'), false);
      }
    }
  }

  cb(null, true);
};

// Memory storage — files are processed in memory, not written to disk directly
// In production: pipe to Cloudinary/S3 from buffer
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 3, // max 3 files per request
    fields: 10,
  },
});

// Sanitize filename — generate a random name to prevent path traversal
function sanitizeFilename(originalName) {
  const ext = path.extname(originalName).toLowerCase();
  const randomName = crypto.randomBytes(16).toString('hex');
  return `${randomName}${ext}`;
}

// Upload to Cloudinary (if configured) or save metadata only
async function processUpload(file, folder = 'doctor-documents') {
  const safeName = sanitizeFilename(file.originalname);

  // ── Magic byte validation — verify actual file content matches declared MIME ──
  // file.mimetype comes from the HTTP Content-Type header (client-controlled).
  // file-type reads the actual file header bytes — cannot be spoofed.
  try {
    const { fileTypeFromBuffer } = await import('file-type');
    const detected = await fileTypeFromBuffer(file.buffer);

    if (!detected) {
      // No magic bytes detected — could be a text file (plain text PDFs are rare but valid)
      // Only block if the declared MIME is a binary format we expect to have magic bytes
      const binaryMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      if (binaryMimes.has(file.mimetype.toLowerCase())) {
        logger.warn(`UPLOAD_MAGIC_BYTE_FAIL no_signature mime=${file.mimetype} filename=${file.originalname}`);
        throw new Error('File content does not match declared type. Upload rejected.');
      }
    } else {
      // Verify detected type matches declared MIME
      const declaredMime = file.mimetype.toLowerCase();
      const detectedMime = detected.mime.toLowerCase();

      // Allow jpeg/jpg aliases
      const normalize = (m) => m === 'image/jpg' ? 'image/jpeg' : m;
      if (normalize(detectedMime) !== normalize(declaredMime)) {
        logger.warn(`UPLOAD_MAGIC_BYTE_MISMATCH declared=${declaredMime} detected=${detectedMime} filename=${file.originalname}`);
        throw new Error(`File content mismatch: declared ${declaredMime} but detected ${detectedMime}. Upload rejected.`);
      }
    }
  } catch (err) {
    // Re-throw validation errors; ignore import errors (file-type not available)
    if (err.message.includes('mismatch') || err.message.includes('does not match')) {
      throw err;
    }
    // file-type import failed — log warning and continue (don't block upload)
    logger.warn('UPLOAD_MAGIC_BYTE_SKIP: file-type check unavailable: ' + err.message);
  }

  // If Cloudinary is configured, upload there
  if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY) {
    try {
      const cloudinary = require('cloudinary').v2;
      cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });

      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder,
            public_id: safeName.replace(/\.[^.]+$/, ''), // remove extension for Cloudinary
            resource_type: 'auto',
            access_mode: 'authenticated', // private — requires signed URL to access
            invalidate: true,
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );
        stream.end(file.buffer);
      });

      return {
        publicId: result.public_id,  // store only publicId — never return raw Cloudinary URL (spec req 5.11)
        provider: 'cloudinary',
        originalName: file.originalname,
        safeName,
        size: file.size,
        mimeType: file.mimetype,
      };
    } catch (err) {
      logger.error('Cloudinary upload error: ' + err.message);
      throw new Error('File upload failed. Please try again.');
    }
  }

  // Fallback: store file metadata only (no actual storage without cloud config)
  logger.warn('UPLOAD_NO_CLOUD — Cloudinary not configured. File metadata stored only.');
  return {
    url: '',
    publicId: safeName,
    provider: 'none',
    originalName: file.originalname,
    safeName,
    size: file.size,
    mimeType: file.mimetype,
    note: 'Configure CLOUDINARY_* env vars to enable actual file storage',
  };
}

module.exports = { upload, processUpload, sanitizeFilename };
