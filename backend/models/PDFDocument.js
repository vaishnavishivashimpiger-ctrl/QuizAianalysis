const mongoose = require('mongoose');

const chapterSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    keyPoints: [{ type: String }],
    contentSnippet: { type: String, default: '' },
  },
  { _id: false }
);

const conceptSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    chapter: { type: String, default: 'General' },
  },
  { _id: false }
);

const definitionSchema = new mongoose.Schema(
  {
    term: { type: String, required: true, trim: true },
    definition: { type: String, required: true },
    chapter: { type: String, default: 'General' },
  },
  { _id: false }
);

const flashcardSchema = new mongoose.Schema(
  {
    front: { type: String, required: true },
    back: { type: String, required: true },
    topic: { type: String, default: 'General' },
  },
  { _id: false }
);

const pdfDocumentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    originalName: {
      type: String,
      required: [true, 'Original file name is required'],
      trim: true,
    },
    fileName: {
      type: String,
      default: '',
    },
    fileSize: {
      type: Number,
      default: 0,
    },
    mimeType: {
      type: String,
      default: 'application/pdf',
    },
    fileUrl: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: null,
    },
    storageProvider: {
      type: String,
      enum: ['cloudinary', 'local'],
      default: 'local',
    },
    pageCount: {
      type: Number,
      default: 0,
    },
    extractedText: {
      type: String,
      default: '',
    },
    processingStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'unsupported_scanned', 'failed'],
      default: 'pending',
    },
    processingMessage: {
      type: String,
      default: '',
    },
    analysis: {
      summary: { type: String, default: '' },
      chapters: { type: [chapterSchema], default: [] },
      topics: { type: [String], default: [] },
      concepts: { type: [conceptSchema], default: [] },
      definitions: { type: [definitionSchema], default: [] },
      keyPoints: { type: [String], default: [] },
      flashcards: { type: [flashcardSchema], default: [] },
      analyzedAt: { type: Date, default: null },
    },
    uploadedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
  }
);

pdfDocumentSchema.index({ userId: 1, uploadedAt: -1 });
pdfDocumentSchema.index({ userId: 1, originalName: 1 });

module.exports = mongoose.model('PDFDocument', pdfDocumentSchema);
