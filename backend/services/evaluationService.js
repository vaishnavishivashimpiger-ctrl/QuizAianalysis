const normalizeText = (val) =>
  String(val || '')
    .trim()
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const evaluateSingleAnswer = (question, rawUserAnswer) => {
  const userAnswer = String(rawUserAnswer ?? '').trim();
  if (!userAnswer) {
    return { isCorrect: false, isUnanswered: true };
  }

  const expected = String(question.correctAnswer || '').trim();
  const normUser = normalizeText(userAnswer);
  const normExpected = normalizeText(expected);

  if (question.type === 'mcq' || question.type === 'true_false') {
    return {
      isCorrect: normUser === normExpected,
      isUnanswered: false,
    };
  }

  if (question.type === 'fill_blank') {
    const isExact = normUser === normExpected;
    const isContained =
      normExpected.length >= 4 &&
      (normUser.includes(normExpected) || normExpected.includes(normUser));
    return {
      isCorrect: isExact || isContained,
      isUnanswered: false,
    };
  }

  // short_answer: keyword overlap scoring
  if (normUser === normExpected) {
    return { isCorrect: true, isUnanswered: false };
  }
  const expectedWords = normExpected
    .split(' ')
    .filter((w) => w.length >= 4);
  if (expectedWords.length === 0) {
    return { isCorrect: normUser.includes(normExpected), isUnanswered: false };
  }
  const userWordSet = new Set(normUser.split(' '));
  const matchedCount = expectedWords.filter((w) => userWordSet.has(w)).length;
  const ratio = matchedCount / expectedWords.length;

  return {
    isCorrect: ratio >= 0.45,
    isUnanswered: false,
  };
};

const evaluateQuizSubmission = ({
  quiz,
  submittedAnswers = [],
  timeTaken = 0,
  passingPercentage = 60,
  autoSubmitted = false,
}) => {
  const answerMap = new Map();
  for (const ans of submittedAnswers) {
    if (ans && ans.questionId) {
      answerMap.set(String(ans.questionId), {
        answer: ans.answer ?? '',
        markedForReview: Boolean(ans.markedForReview),
      });
    }
  }

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const topicStats = new Map();
  const evaluatedAnswers = [];

  for (const q of quiz.questions) {
    const qId = String(q._id);
    const submission = answerMap.get(qId) || { answer: '', markedForReview: false };
    const { isCorrect, isUnanswered } = evaluateSingleAnswer(q, submission.answer);

    if (isUnanswered) {
      unansweredCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
    } else {
      incorrectCount += 1;
    }

    const topic = q.topic || 'General';
    const currentTopic = topicStats.get(topic) || { topic, total: 0, correct: 0 };
    currentTopic.total += 1;
    if (isCorrect) currentTopic.correct += 1;
    topicStats.set(topic, currentTopic);

    evaluatedAnswers.push({
      questionId: q._id,
      question: q.question,
      type: q.type,
      options: q.options || [],
      userAnswer: String(submission.answer ?? '').trim(),
      correctAnswer: q.correctAnswer,
      isCorrect,
      isUnanswered,
      explanation: q.explanation || '',
      topic,
      markedForReview: submission.markedForReview,
    });
  }

  const totalQuestions = quiz.questions.length;
  const attemptedCount = totalQuestions - unansweredCount;
  const percentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;
  const passed = percentage >= (quiz.passingPercentage || passingPercentage);

  const topicAnalysis = [...topicStats.values()].map((item) => ({
    topic: item.topic,
    total: item.total,
    correct: item.correct,
    accuracy: item.total > 0 ? Math.round((item.correct / item.total) * 100) : 0,
  }));

  return {
    answers: evaluatedAnswers,
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    score: correctCount,
    totalMarks: totalQuestions,
    percentage,
    accuracy,
    timeTaken: Math.max(0, Number(timeTaken) || 0),
    passed,
    autoSubmitted: Boolean(autoSubmitted),
    topicAnalysis,
  };
};

module.exports = {
  evaluateQuizSubmission,
  evaluateSingleAnswer,
};
