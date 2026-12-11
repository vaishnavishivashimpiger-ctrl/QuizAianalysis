const PDFDocument = require('../models/PDFDocument');
const Quiz = require('../models/Quiz');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { isValidObjectId } = require('../utils/validators');
const { uploadPdfBuffer, deleteStoredPdf } = require('../services/storageService');
const { extractPdfContent } = require('../services/pdfService');
const { analyzePdfContent } = require('../services/aiService');

const uploadPdfs = asyncHandler(async (req, res) => {
  const uploadedFiles = [
    ...(req.files?.files || []),
    ...(req.files?.file || []),
  ];

  if (uploadedFiles.length === 0) {
    throw new ApiError(400, 'Please select at least one PDF file to upload.');
  }

  const results = [];

  for (const file of uploadedFiles) {
    const stored = await uploadPdfBuffer(file.buffer, file.originalname, req.user._id);

    const doc = await PDFDocument.create({
      userId: req.user._id,
      originalName: file.originalname,
      fileName: stored.fileName,
      fileSize: file.size,
      mimeType: file.mimetype,
      fileUrl: stored.fileUrl,
      cloudinaryPublicId: stored.cloudinaryPublicId,
      storageProvider: stored.storageProvider,
      processingStatus: 'processing',
      processingMessage: 'Extracting text and analyzing structure...',
      uploadedAt: new Date(),
    });

    try {
      const extracted = await extractPdfContent(file.buffer, file.originalname);
      doc.pageCount = extracted.pageCount;

      if (extracted.isScanned) {
        doc.extractedText = '';
        doc.processingStatus = 'unsupported_scanned';
        doc.processingMessage =
          'This PDF appears to be a scanned or image-only document with no readable text layer. Please upload a searchable/text-based PDF or run OCR before uploading.';
      } else {
        doc.extractedText = extracted.text;
        const { analysis } = await analyzePdfContent({
          text: extracted.text,
          sections: extracted.sections,
          fileName: file.originalname,
        });
        doc.analysis = analysis;
        doc.processingStatus = 'completed';
        doc.processingMessage = `Extracted ${extracted.pageCount} page(s) and identified ${analysis.chapters.length} topic(s).`;
      }
    } catch (err) {
      doc.processingStatus = 'failed';
      doc.processingMessage = err.message || 'Failed to parse PDF document.';
    }

    await doc.save();
    results.push({
      _id: doc._id,
      originalName: doc.originalName,
      fileSize: doc.fileSize,
      fileUrl: doc.fileUrl,
      storageProvider: doc.storageProvider,
      pageCount: doc.pageCount,
      processingStatus: doc.processingStatus,
      processingMessage: doc.processingMessage,
      analysisSummary: doc.analysis?.summary || '',
      topicsCount: doc.analysis?.topics?.length || 0,
      uploadedAt: doc.uploadedAt,
    });
  }

  res.status(201).json({
    success: true,
    message: `Processed ${results.length} PDF document(s).`,
    documents: results,
  });
});

const getPdfs = asyncHandler(async (req, res) => {
  const { search = '', status = '' } = req.query;
  const query = { userId: req.user._id };

  if (status && status !== 'all') {
    query.processingStatus = status;
  }
  if (search && String(search).trim()) {
    query.originalName = { $regex: String(search).trim(), $options: 'i' };
  }

  const documents = await PDFDocument.find(query)
    .sort({ uploadedAt: -1 })
    .select('-extractedText');

  res.json({
    success: true,
    documents,
  });
});

const getPdfById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid PDF document ID.');
  }

  const doc = await PDFDocument.findById(id).select('-extractedText');
  if (!doc) {
    throw new ApiError(404, 'PDF document not found.');
  }
  if (!doc.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to access this PDF.');
  }

  res.json({
    success: true,
    document: doc,
  });
});

const getPdfAnalysis = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid PDF document ID.');
  }

  const doc = await PDFDocument.findById(id);
  if (!doc) {
    throw new ApiError(404, 'PDF document not found.');
  }
  if (!doc.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to view this analysis.');
  }

  res.json({
    success: true,
    document: {
      _id: doc._id,
      originalName: doc.originalName,
      fileUrl: doc.fileUrl,
      pageCount: doc.pageCount,
      processingStatus: doc.processingStatus,
      processingMessage: doc.processingMessage,
      uploadedAt: doc.uploadedAt,
      analysis: doc.analysis,
      wordCount: doc.extractedText ? doc.extractedText.split(/\s+/).length : 0,
    },
  });
});

const deletePdf = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid PDF document ID.');
  }

  const doc = await PDFDocument.findById(id);
  if (!doc) {
    throw new ApiError(404, 'PDF document not found.');
  }
  if (!doc.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to delete this PDF.');
  }

  await deleteStoredPdf(doc);
  await doc.deleteOne();

  // Keep existing quizzes queryable cleanly (or count linked quizzes)
  const linkedQuizzesCount = await Quiz.countDocuments({ userId: req.user._id, pdfId: id });

  res.json({
    success: true,
    message: 'PDF document deleted successfully.',
    linkedQuizzesCount,
  });
});

module.exports = {
  uploadPdfs,
  getPdfs,
  getPdfById,
  getPdfAnalysis,
  deletePdf,
};
