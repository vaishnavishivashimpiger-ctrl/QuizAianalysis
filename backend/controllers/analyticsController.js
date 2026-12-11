const RevisionPlan = require('../models/RevisionPlan');
const asyncHandler = require('../utils/asyncHandler');
const {
  getDashboardAnalytics,
  getDetailedPerformanceAnalytics,
  syncRevisionPlanForUser,
} = require('../services/analyticsService');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await getDashboardAnalytics(req.user._id);
  res.json({
    success: true,
    ...data,
  });
});

const getPerformance = asyncHandler(async (req, res) => {
  const data = await getDetailedPerformanceAnalytics(req.user._id);
  res.json({
    success: true,
    ...data,
  });
});

const getWeakTopics = asyncHandler(async (req, res) => {
  let plan = await RevisionPlan.findOne({ userId: req.user._id });
  if (!plan) {
    plan = await syncRevisionPlanForUser(req.user._id);
  }

  res.json({
    success: true,
    weakTopics: plan.weakTopics || [],
    strongTopics: plan.strongTopics || [],
    recommendations: plan.recommendations || [],
    recommendedChapters: plan.recommendedChapters || [],
    aiSummary: plan.aiSummary || '',
    updatedAt: plan.updatedAt,
  });
});

const regenerateRevisionPlan = asyncHandler(async (req, res) => {
  const plan = await syncRevisionPlanForUser(req.user._id);
  res.json({
    success: true,
    message: 'AI revision plan refreshed based on your latest performance.',
    weakTopics: plan.weakTopics || [],
    strongTopics: plan.strongTopics || [],
    recommendations: plan.recommendations || [],
    recommendedChapters: plan.recommendedChapters || [],
    aiSummary: plan.aiSummary || '',
    updatedAt: plan.updatedAt,
  });
});

module.exports = {
  getDashboard,
  getPerformance,
  getWeakTopics,
  regenerateRevisionPlan,
};
