const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  question: { type: String, required: true, trim: true },
  type: {
    type: String,
    enum: ['mcq', 'true_false', 'fill_blank', 'short_answer'],
    required: true,
  },
  options: { type: [String], default: [] },
  correctAnswer: { type: String, required: true },
  explanation: { type: String, default: '' },
  topic: { type: String, default: 'General' },
  chapter: { type: String, default: 'General' },
});

const quizSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  pdfId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PDFDocument',
    required: true,
    index: true,
  },
  pdfName: {
    type: String,
    default: '',
  },
  title: {
    type: String,
    required: [true, 'Quiz title is required'],
    trim: true,
  },
  topics: {
    type: [String],
    default: [],
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium',
  },
  questionType: {
    type: String,
    enum: ['mcq', 'true_false', 'fill_blank', 'short_answer'],
    default: 'mcq',
  },
  timeLimitSeconds: {
    type: Number,
    default: 600,
    min: 60,
  },
  passingPercentage: {
    type: Number,
    default: 60,
    min: 10,
    max: 100,
  },
  questions: {
    type: [questionSchema],
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length > 0,
      message: 'Quiz must contain at least one question',
    },
  },
  aiMode: {
    type: String,
    default: 'ai',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

quizSchema.index({ userId: 1, createdAt: -1 });
quizSchema.index({ userId: 1, pdfId: 1 });

module.exports = mongoose.model('Quiz', quizSchema);
