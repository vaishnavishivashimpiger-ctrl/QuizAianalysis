const mongoose = require('mongoose');

const answerReviewSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    question: { type: String, required: true },
    type: { type: String, required: true },
    options: { type: [String], default: [] },
    userAnswer: { type: String, default: '' },
    correctAnswer: { type: String, required: true },
    isCorrect: { type: Boolean, required: true },
    isUnanswered: { type: Boolean, default: false },
    explanation: { type: String, default: '' },
    topic: { type: String, default: 'General' },
    markedForReview: { type: Boolean, default: false },
  },
  { _id: false }
);

const topicBreakdownSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    total: { type: Number, required: true },
    correct: { type: Number, required: true },
    accuracy: { type: Number, required: true },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: true,
    index: true,
  },
  pdfId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PDFDocument',
    index: true,
  },
  quizTitle: {
    type: String,
    default: '',
  },
  difficulty: {
    type: String,
    default: 'Medium',
  },
  answers: {
    type: [answerReviewSchema],
    default: [],
  },
  totalQuestions: { type: Number, required: true },
  correctCount: { type: Number, required: true },
  incorrectCount: { type: Number, required: true },
  unansweredCount: { type: Number, required: true },
  score: { type: Number, required: true },
  totalMarks: { type: Number, required: true },
  percentage: { type: Number, required: true },
  accuracy: { type: Number, required: true },
  timeTaken: { type: Number, required: true, default: 0 },
  passed: { type: Boolean, required: true },
  autoSubmitted: { type: Boolean, default: false },
  topicAnalysis: {
    type: [topicBreakdownSchema],
    default: [],
  },
  completedAt: {
    type: Date,
    default: Date.now,
  },
});

quizAttemptSchema.index({ userId: 1, completedAt: -1 });
quizAttemptSchema.index({ userId: 1, quizId: 1, completedAt: -1 });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
