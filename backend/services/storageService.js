const fs = require('fs');
const path = require('path');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { env } = require('../config/env');
const ApiError = require('../utils/apiError');

const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

const sanitizeFilename = (name) => {
  const base = path.basename(name || 'document.pdf', '.pdf')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
  return `${Date.now()}-${base || 'document'}.pdf`;
};

const uploadBufferToCloudinary = (buffer, userId, fileName) =>
  new Promise((resolve, reject) => {
    const publicId = `pdf2quiz-ai/${userId}/${fileName.replace(/\.pdf$/i, '')}`;
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        public_id: publicId,
        use_filename: true,
        unique_filename: false,
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });

const uploadPdfBuffer = async (buffer, originalName, userId) => {
  const safeName = sanitizeFilename(originalName);

  if (isCloudinaryConfigured) {
    const result = await uploadBufferToCloudinary(buffer, userId, safeName);
    return {
      fileUrl: result.secure_url,
      cloudinaryPublicId: result.public_id,
      storageProvider: 'cloudinary',
      fileName: safeName,
    };
  }

  if (env.nodeEnv === 'production') {
    throw new ApiError(
      500,
      'Persistent cloud storage (Cloudinary) is required in production. Please configure CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  const localPath = path.join(UPLOADS_DIR, safeName);
  await fs.promises.writeFile(localPath, buffer);

  return {
    fileUrl: `/uploads/${safeName}`,
    cloudinaryPublicId: null,
    storageProvider: 'local',
    fileName: safeName,
  };
};

const deleteStoredPdf = async (pdfDoc) => {
  if (!pdfDoc) return;

  if (pdfDoc.storageProvider === 'cloudinary' && pdfDoc.cloudinaryPublicId && isCloudinaryConfigured) {
    try {
      await cloudinary.uploader.destroy(pdfDoc.cloudinaryPublicId, { resource_type: 'raw' });
    } catch (err) {
      console.warn(`Cloudinary cleanup failed for ${pdfDoc.cloudinaryPublicId}:`, err.message);
    }
    return;
  }

  if (pdfDoc.storageProvider === 'local' && pdfDoc.fileName) {
    const localPath = path.join(UPLOADS_DIR, path.basename(pdfDoc.fileName));
    if (fs.existsSync(localPath)) {
      await fs.promises.unlink(localPath).catch(() => {});
    }
  }
};

module.exports = {
  uploadPdfBuffer,
  deleteStoredPdf,
  UPLOADS_DIR,
};
