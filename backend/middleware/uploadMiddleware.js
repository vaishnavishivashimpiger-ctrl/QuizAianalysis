const multer = require('multer');
const path = require('path');
const { env } = require('../config/env');
const ApiError = require('../utils/apiError');

const storage = multer.memoryStorage();

const pdfFileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const isPdfMime = file.mimetype === 'application/pdf';
  const isOctetWithPdfExt = file.mimetype === 'application/octet-stream' && ext === '.pdf';

  if (ext === '.pdf' && (isPdfMime || isOctetWithPdfExt)) {
    return cb(null, true);
  }
  return cb(new ApiError(400, `Unsupported file "${file.originalname}". Only PDF files are allowed.`));
};

const upload = multer({
  storage,
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: env.maxPdfSizeMb * 1024 * 1024,
    files: 10,
  },
});

const uploadPdfFiles = upload.fields([
  { name: 'files', maxCount: 10 },
  { name: 'file', maxCount: 1 },
]);

module.exports = { uploadPdfFiles };
