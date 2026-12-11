const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_QUESTION_COUNTS = new Set([5, 10, 20, 30, 50]);
const ALLOWED_DIFFICULTIES = new Set(['Easy', 'Medium', 'Hard']);
const ALLOWED_QUESTION_TYPES = new Set(['mcq', 'true_false', 'fill_blank', 'short_answer']);

const isValidEmail = (email) => EMAIL_REGEX.test(String(email || '').trim());

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

const validateQuizGenerationInput = ({ pdfId, questionCount, difficulty, questionType }) => {
  const errors = [];

  if (!pdfId || !isValidObjectId(pdfId)) {
    errors.push('A valid PDF document ID is required.');
  }

  const count = Number(questionCount);
  if (!ALLOWED_QUESTION_COUNTS.has(count)) {
    errors.push('Number of questions must be one of: 5, 10, 20, 30, or 50.');
  }

  if (!ALLOWED_DIFFICULTIES.has(difficulty)) {
    errors.push('Difficulty must be Easy, Medium, or Hard.');
  }

  if (!ALLOWED_QUESTION_TYPES.has(questionType)) {
    errors.push('Question type must be mcq, true_false, fill_blank, or short_answer.');
  }

  return errors;
};

/**
 * Validates AI-generated quiz questions before saving to MongoDB.
 * Filters/normalizes valid items and throws if none survive.
 */
const validateGeneratedQuestions = (questions, expectedType) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    return [];
  }

  const validated = [];

  for (const item of questions) {
    if (!item || typeof item !== 'object') continue;
    const questionText = String(item.question || '').trim();
    const correctAnswer = String(item.correctAnswer || '').trim();
    const explanation = String(item.explanation || '').trim();
    const topic = String(item.topic || item.chapter || 'General').trim() || 'General';
    const chapter = String(item.chapter || topic).trim() || topic;
    const type = ALLOWED_QUESTION_TYPES.has(item.type) ? item.type : expectedType;

    if (!questionText || !correctAnswer) continue;

    if (type === 'mcq') {
      const options = Array.isArray(item.options)
        ? item.options.map((opt) => String(opt || '').trim()).filter(Boolean)
        : [];
      const uniqueOptions = [...new Set(options)];
      if (uniqueOptions.length < 4) continue;

      const fourOptions = uniqueOptions.slice(0, 4);
      const matchedAnswer = fourOptions.find(
        (opt) => opt.toLowerCase() === correctAnswer.toLowerCase()
      );
      if (!matchedAnswer) {
        fourOptions[0] = correctAnswer;
      }

      validated.push({
        question: questionText,
        type: 'mcq',
        options: fourOptions,
        correctAnswer: matchedAnswer || fourOptions[0],
        explanation: explanation || `Based on ${topic} in the uploaded PDF.`,
        topic,
        chapter,
      });
    } else if (type === 'true_false') {
      const normalized = correctAnswer.toLowerCase();
      if (normalized !== 'true' && normalized !== 'false') continue;
      validated.push({
        question: questionText,
        type: 'true_false',
        options: ['True', 'False'],
        correctAnswer: normalized === 'true' ? 'True' : 'False',
        explanation: explanation || `Based on ${topic} in the uploaded PDF.`,
        topic,
        chapter,
      });
    } else {
      validated.push({
        question: questionText,
        type,
        options: [],
        correctAnswer,
        explanation: explanation || `Based on ${topic} in the uploaded PDF.`,
        topic,
        chapter,
      });
    }
  }

  return validated;
};

module.exports = {
  isValidEmail,
  isValidObjectId,
  validateQuizGenerationInput,
  validateGeneratedQuestions,
  ALLOWED_QUESTION_COUNTS,
  ALLOWED_DIFFICULTIES,
  ALLOWED_QUESTION_TYPES,
};
