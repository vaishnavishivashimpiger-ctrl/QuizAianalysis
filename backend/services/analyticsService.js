const PDFDocument = require('../models/PDFDocument');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const RevisionPlan = require('../models/RevisionPlan');
const { generateRevisionPlanWithAI } = require('./aiService');

const aggregateTopicPerformance = (attempts) => {
  const topicMap = new Map();

  for (const attempt of attempts) {
    for (const t of attempt.topicAnalysis || []) {
      const existing = topicMap.get(t.topic) || {
        topic: t.topic,
        total: 0,
        correct: 0,
        attemptsCount: 0,
      };
      existing.total += t.total || 0;
      existing.correct += t.correct || 0;
      existing.attemptsCount += 1;
      topicMap.set(t.topic, existing);
    }
  }

  const topics = [...topicMap.values()].map((item) => ({
    topic: item.topic,
    total: item.total,
    correct: item.correct,
    attemptsCount: item.attemptsCount,
    accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0,
  }));

  topics.sort((a, b) => a.accuracy - b.accuracy);

  const weakTopics = topics
    .filter((t) => t.accuracy < 65)
    .map((t) => ({
      ...t,
      recommendedAction:
        t.accuracy < 45
          ? 'Review chapter summary & flashcards, then retake a focused quiz.'
          : 'Practice medium-difficulty questions on this topic.',
    }));

  const strongTopics = topics
    .filter((t) => t.accuracy >= 65)
    .sort((a, b) => b.accuracy - a.accuracy);

  return { allTopics: topics, weakTopics, strongTopics };
};

const syncRevisionPlanForUser = async (userId) => {
  const [attempts, documents] = await Promise.all([
    QuizAttempt.find({ userId }).sort({ completedAt: -1 }).limit(50),
    PDFDocument.find({ userId }).select('originalName analysis.topics'),
  ]);

  const { weakTopics, strongTopics } = aggregateTopicPerformance(attempts);
  const generatedPlan = await generateRevisionPlanWithAI({
    weakTopics,
    strongTopics,
    documents,
  });

  const plan = await RevisionPlan.findOneAndUpdate(
    { userId },
    {
      $set: {
        weakTopics: generatedPlan.weakTopics,
        strongTopics: generatedPlan.strongTopics,
        recommendations: generatedPlan.recommendations,
        recommendedChapters: generatedPlan.recommendedChapters,
        aiSummary: generatedPlan.aiSummary,
        updatedAt: new Date(),
      },
      $setOnInsert: { createdAt: new Date() },
    },
    { upsert: true, new: true }
  );

  return plan;
};

const getDashboardAnalytics = async (userId) => {
  const [totalPdfs, totalQuizzes, attempts, recentPdfs, revisionPlan] = await Promise.all([
    PDFDocument.countDocuments({ userId }),
    Quiz.countDocuments({ userId }),
    QuizAttempt.find({ userId }).sort({ completedAt: -1 }).limit(50),
    PDFDocument.find({ userId })
      .sort({ uploadedAt: -1 })
      .limit(5)
      .select('originalName processingStatus uploadedAt pageCount'),
    RevisionPlan.findOne({ userId }),
  ]);

  const totalCompleted = attempts.length;
  const averageScore =
    totalCompleted > 0
      ? Math.round(attempts.reduce((sum, a) => sum + (a.percentage || 0), 0) / totalCompleted)
      : 0;
  const overallAccuracy =
    totalCompleted > 0
      ? Math.round(attempts.reduce((sum, a) => sum + (a.accuracy || 0), 0) / totalCompleted)
      : 0;

  const performanceGraph = [...attempts]
    .slice(0, 10)
    .reverse()
    .map((a, index) => ({
      label: a.quizTitle ? a.quizTitle.slice(0, 18) : `Quiz ${index + 1}`,
      score: a.percentage,
      accuracy: a.accuracy,
      date: a.completedAt,
    }));

  const { weakTopics, strongTopics } = aggregateTopicPerformance(attempts);

  const recentActivity = [
    ...attempts.slice(0, 5).map((a) => ({
      type: 'quiz_attempt',
      id: a._id,
      quizId: a.quizId,
      title: `Completed "${a.quizTitle || 'Quiz'}"`,
      meta: `${a.percentage}% score (${a.correctCount}/${a.totalQuestions})`,
      date: a.completedAt,
    })),
    ...recentPdfs.map((p) => ({
      type: 'pdf_upload',
      id: p._id,
      title: `Uploaded "${p.originalName}"`,
      meta: `Status: ${p.processingStatus}`,
      date: p.uploadedAt,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  const recommendedRevisionTopics =
    revisionPlan?.recommendedChapters?.length > 0
      ? revisionPlan.recommendedChapters
      : weakTopics.map((w) => w.topic);

  return {
    stats: {
      totalPdfs,
      totalQuizzes,
      totalCompleted,
      averageScore,
      overallAccuracy,
    },
    performanceGraph,
    strongTopics: strongTopics.slice(0, 5),
    weakTopics: weakTopics.slice(0, 5),
    recommendedRevisionTopics: recommendedRevisionTopics.slice(0, 5),
    recentActivity,
  };
};

const getDetailedPerformanceAnalytics = async (userId) => {
  const attempts = await QuizAttempt.find({ userId }).sort({ completedAt: 1 });

  const performanceOverTime = attempts.map((a, idx) => ({
    attemptNumber: idx + 1,
    quizTitle: a.quizTitle || `Quiz ${idx + 1}`,
    percentage: a.percentage,
    accuracy: a.accuracy,
    timeTaken: a.timeTaken,
    date: a.completedAt,
  }));

  const { allTopics, weakTopics, strongTopics } = aggregateTopicPerformance(attempts);

  // Group attempts by quizId to compare retakes
  const quizCompareMap = new Map();
  for (const a of attempts) {
    const qId = String(a.quizId);
    const entry = quizCompareMap.get(qId) || {
      quizId: qId,
      quizTitle: a.quizTitle || 'Quiz',
      attempts: [],
    };
    entry.attempts.push({
      attemptId: a._id,
      percentage: a.percentage,
      accuracy: a.accuracy,
      timeTaken: a.timeTaken,
      completedAt: a.completedAt,
    });
    quizCompareMap.set(qId, entry);
  }

  const scoreComparison = [...quizCompareMap.values()].map((item) => {
    const first = item.attempts[0]?.percentage ?? 0;
    const latest = item.attempts[item.attempts.length - 1]?.percentage ?? 0;
    const best = Math.max(...item.attempts.map((x) => x.percentage));
    return {
      quizId: item.quizId,
      quizTitle: item.quizTitle,
      attemptCount: item.attempts.length,
      firstScore: first,
      latestScore: latest,
      bestScore: best,
      improvement: latest - first,
      attempts: item.attempts,
    };
  });

  return {
    performanceOverTime,
    topicWiseAccuracy: allTopics,
    strongTopics,
    weakTopics,
    quizHistory: [...attempts].reverse(),
    scoreComparison,
  };
};

module.exports = {
  aggregateTopicPerformance,
  syncRevisionPlanForUser,
  getDashboardAnalytics,
  getDetailedPerformanceAnalytics,
};
