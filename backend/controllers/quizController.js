const PDFDocument = require('../models/PDFDocument');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { isValidObjectId, validateQuizGenerationInput } = require('../utils/validators');
const { generateQuizQuestions } = require('../services/aiService');
const { evaluateQuizSubmission } = require('../services/evaluationService');
const { syncRevisionPlanForUser } = require('../services/analyticsService');

const sanitizeQuizForAttempt = (quiz) => ({
  _id: quiz._id,
  pdfId: quiz.pdfId,
  pdfName: quiz.pdfName,
  title: quiz.title,
  topics: quiz.topics,
  difficulty: quiz.difficulty,
  questionType: quiz.questionType,
  timeLimitSeconds: quiz.timeLimitSeconds,
  passingPercentage: quiz.passingPercentage,
  questionCount: quiz.questions.length,
  createdAt: quiz.createdAt,
  questions: quiz.questions.map((q) => ({
    _id: q._id,
    question: q.question,
    type: q.type,
    options: q.options || [],
    topic: q.topic,
    chapter: q.chapter,
  })),
});

const generateQuiz = asyncHandler(async (req, res) => {
  const {
    pdfId,
    title,
    topics = [],
    questionCount = 10,
    difficulty = 'Medium',
    questionType = 'mcq',
    timeLimitMinutes,
  } = req.body;

  const validationErrors = validateQuizGenerationInput({
    pdfId,
    questionCount,
    difficulty,
    questionType,
  });
  if (validationErrors.length > 0) {
    throw new ApiError(400, validationErrors.join(' '));
  }

  const pdfDoc = await PDFDocument.findById(pdfId);
  if (!pdfDoc) {
    throw new ApiError(404, 'Selected PDF document not found.');
  }
  if (!pdfDoc.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to generate quizzes from this PDF.');
  }
  if (pdfDoc.processingStatus !== 'completed' || !pdfDoc.extractedText) {
    throw new ApiError(
      400,
      pdfDoc.processingMessage || 'PDF text extraction must complete before generating a quiz.'
    );
  }

  const selectedTopics = Array.isArray(topics)
    ? topics.map((t) => String(t).trim()).filter(Boolean)
    : [];

  const count = Number(questionCount);
  const { questions, aiMode } = await generateQuizQuestions({
    pdfDoc,
    selectedTopics,
    questionCount: count,
    difficulty,
    questionType,
  });

  if (!questions || questions.length === 0) {
    throw new ApiError(502, 'Could not generate valid questions from the selected PDF.');
  }

  const defaultTitle = `${pdfDoc.originalName.replace(/\.pdf$/i, '')} — ${difficulty} Quiz`;
  const computedTimeSeconds =
    Number(timeLimitMinutes) > 0 ? Number(timeLimitMinutes) * 60 : Math.max(count * 60, 300);

  const quiz = await Quiz.create({
    userId: req.user._id,
    pdfId: pdfDoc._id,
    pdfName: pdfDoc.originalName,
    title: String(title || defaultTitle).trim(),
    topics:
      selectedTopics.length > 0
        ? selectedTopics
        : [...new Set(questions.map((q) => q.topic))],
    difficulty,
    questionType,
    timeLimitSeconds: computedTimeSeconds,
    passingPercentage: req.user.preferences?.passingPercentage || 60,
    questions,
    aiMode,
  });

  res.status(201).json({
    success: true,
    message: `Generated ${quiz.questions.length} ${difficulty} questions successfully.`,
    quiz: sanitizeQuizForAttempt(quiz),
  });
});

const getQuizzes = asyncHandler(async (req, res) => {
  const { search = '', difficulty = '', pdfId = '' } = req.query;
  const query = { userId: req.user._id };

  if (difficulty && difficulty !== 'all') {
    query.difficulty = difficulty;
  }
  if (pdfId && isValidObjectId(pdfId)) {
    query.pdfId = pdfId;
  }
  if (search && String(search).trim()) {
    query.$or = [
      { title: { $regex: String(search).trim(), $options: 'i' } },
      { pdfName: { $regex: String(search).trim(), $options: 'i' } },
      { topics: { $elemMatch: { $regex: String(search).trim(), $options: 'i' } } },
    ];
  }

  const quizzes = await Quiz.find(query)
    .sort({ createdAt: -1 })
    .select('-questions.correctAnswer -questions.explanation');

  const quizIds = quizzes.map((q) => q._id);
  const attempts = await QuizAttempt.find({
    userId: req.user._id,
    quizId: { $in: quizIds },
  })
    .sort({ completedAt: -1 })
    .select('quizId percentage accuracy completedAt');

  const attemptStats = new Map();
  for (const a of attempts) {
    const key = String(a.quizId);
    const stat = attemptStats.get(key) || {
      attemptCount: 0,
      bestScore: 0,
      latestScore: a.percentage,
      lastAttemptedAt: a.completedAt,
    };
    stat.attemptCount += 1;
    if (a.percentage > stat.bestScore) stat.bestScore = a.percentage;
    attemptStats.set(key, stat);
  }

  const enriched = quizzes.map((q) => {
    const stats = attemptStats.get(String(q._id)) || {
      attemptCount: 0,
      bestScore: null,
      latestScore: null,
      lastAttemptedAt: null,
    };
    return {
      _id: q._id,
      pdfId: q.pdfId,
      pdfName: q.pdfName,
      title: q.title,
      topics: q.topics,
      difficulty: q.difficulty,
      questionType: q.questionType,
      timeLimitSeconds: q.timeLimitSeconds,
      questionCount: q.questions.length,
      createdAt: q.createdAt,
      ...stats,
    };
  });

  res.json({
    success: true,
    quizzes: enriched,
  });
});

const getQuizById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid quiz ID.');
  }

  const quiz = await Quiz.findById(id).select('-questions.correctAnswer -questions.explanation');
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  if (!quiz.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to access this quiz.');
  }

  res.json({
    success: true,
    quiz: sanitizeQuizForAttempt(quiz),
  });
});

const submitQuiz = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid quiz ID.');
  }

  const quiz = await Quiz.findById(id);
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  if (!quiz.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to submit this quiz.');
  }

  const { answers = [], timeTaken = 0, autoSubmitted = false } = req.body;

  const evaluated = evaluateQuizSubmission({
    quiz,
    submittedAnswers: answers,
    timeTaken,
    passingPercentage: req.user.preferences?.passingPercentage || 60,
    autoSubmitted,
  });

  const attempt = await QuizAttempt.create({
    userId: req.user._id,
    quizId: quiz._id,
    pdfId: quiz.pdfId,
    quizTitle: quiz.title,
    difficulty: quiz.difficulty,
    ...evaluated,
    completedAt: new Date(),
  });

  // Update revision plan in background-safe manner
  syncRevisionPlanForUser(req.user._id).catch((err) => {
    console.warn('Revision plan sync warning:', err.message);
  });

  res.status(201).json({
    success: true,
    message: 'Quiz submitted and evaluated successfully.',
    attempt,
  });
});

const getQuizResults = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid quiz ID.');
  }

  const quiz = await Quiz.findById(id).select('userId title pdfName difficulty questionType questions');
  if (!quiz) {
    throw new ApiError(404, 'Quiz not found.');
  }
  if (!quiz.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to view these quiz results.');
  }

  const attempts = await QuizAttempt.find({
    userId: req.user._id,
    quizId: id,
  }).sort({ completedAt: -1 });

  res.json({
    success: true,
    quiz: {
      _id: quiz._id,
      title: quiz.title,
      pdfName: quiz.pdfName,
      difficulty: quiz.difficulty,
      questionType: quiz.questionType,
      questionCount: quiz.questions.length,
    },
    attempts,
    latestAttempt: attempts[0] || null,
  });
});

const getAttemptById = asyncHandler(async (req, res) => {
  const { attemptId } = req.params;
  if (!isValidObjectId(attemptId)) {
    throw new ApiError(400, 'Invalid attempt ID.');
  }

  const attempt = await QuizAttempt.findById(attemptId);
  if (!attempt) {
    throw new ApiError(404, 'Quiz attempt not found.');
  }
  if (!attempt.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to view this attempt.');
  }

  res.json({
    success: true,
    attempt,
  });
});

const getQuizHistory = asyncHandler(async (req, res) => {
  const { search = '' } = req.query;
  const query = { userId: req.user._id };

  if (search && String(search).trim()) {
    query.quizTitle = { $regex: String(search).trim(), $options: 'i' };
  }

  const attempts = await QuizAttempt.find(query)
    .sort({ completedAt: -1 })
    .select('-answers');

  res.json({
    success: true,
    attempts,
  });
});

module.exports = {
  generateQuiz,
  getQuizzes,
  getQuizById,
  submitQuiz,
  getQuizResults,
  getAttemptById,
  getQuizHistory,
};
