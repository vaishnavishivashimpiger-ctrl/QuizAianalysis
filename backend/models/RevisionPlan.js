const mongoose = require('mongoose');

const topicMetricSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true },
    accuracy: { type: Number, required: true },
    attemptsCount: { type: Number, default: 1 },
    recommendedAction: { type: String, default: '' },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    chapter: { type: String, default: 'General' },
    priority: { type: String, enum: ['High', 'Medium', 'Low'], default: 'Medium' },
    reason: { type: String, default: '' },
    estimatedMinutes: { type: Number, default: 20 },
    studySteps: { type: [String], default: [] },
  },
  { _id: false }
);

const revisionPlanSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
  },
  weakTopics: {
    type: [topicMetricSchema],
    default: [],
  },
  strongTopics: {
    type: [topicMetricSchema],
    default: [],
  },
  recommendations: {
    type: [recommendationSchema],
    default: [],
  },
  recommendedChapters: {
    type: [String],
    default: [],
  },
  aiSummary: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('RevisionPlan', revisionPlanSchema);
