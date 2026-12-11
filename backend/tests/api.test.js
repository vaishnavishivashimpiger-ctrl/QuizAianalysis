const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const mongoose = require('mongoose');

const app = require('../app');
const {
  isValidEmail,
  validateQuizGenerationInput,
  validateGeneratedQuestions,
} = require('../utils/validators');
const { extractPdfContent, detectChaptersFromText } = require('../services/pdfService');
const { analyzePdfContent, generateQuizQuestions } = require('../services/aiService');
const { evaluateQuizSubmission } = require('../services/evaluationService');
const { aggregateTopicPerformance } = require('../services/analyticsService');

const buildMinimalTextPdfBuffer = (textContent) => {
  const { jsPDF } = require('../../frontend/node_modules/jspdf/dist/jspdf.node.min.js');
  const doc = new jsPDF();
  if (textContent && textContent.trim()) {
    doc.text(textContent, 14, 20);
  }
  return Buffer.from(doc.output('arraybuffer'));
};

describe('PDF2Quiz AI Backend API & Services', () => {
  it('GET /api/health returns service and database status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'PDF2Quiz AI Backend');
    assert.ok(res.body.database);
  });

  it('rejects protected routes without JWT token', async () => {
    const [pdfsRes, quizRes, dashRes] = await Promise.all([
      request(app).get('/api/pdfs'),
      request(app).get('/api/quizzes'),
      request(app).get('/api/analytics/dashboard'),
    ]);
    assert.equal(pdfsRes.status, 401);
    assert.equal(quizRes.status, 401);
    assert.equal(dashRes.status, 401);
  });

  it('validates registration & quiz generation inputs', async () => {
    const badReg = await request(app).post('/api/auth/register').send({
      name: 'Vaishnavi',
      email: 'invalid-email',
      password: '123',
      confirmPassword: '456',
    });
    assert.equal(badReg.status, 400);

    assert.equal(isValidEmail('student@example.com'), true);
    assert.equal(isValidEmail('not-an-email'), false);

    const errors = validateQuizGenerationInput({
      pdfId: 'bad-id',
      questionCount: 15,
      difficulty: 'Extreme',
      questionType: 'essay',
    });
    assert.equal(errors.length, 4);
  });

  it('validates AI-generated questions strictly before saving', () => {
    const valid = validateGeneratedQuestions(
      [
        {
          question: 'What is photosynthesis?',
          type: 'mcq',
          options: ['Light energy conversion', 'Respiration', 'Fermentation', 'Osmosis'],
          correctAnswer: 'Light energy conversion',
          explanation: 'Plants convert light energy into chemical energy.',
          topic: 'Biology',
        },
        {
          question: 'Broken MCQ with only 2 options',
          type: 'mcq',
          options: ['A', 'B'],
          correctAnswer: 'A',
        },
      ],
      'mcq'
    );
    assert.equal(valid.length, 1);
    assert.equal(valid[0].options.length, 4);
  });

  it('extracts readable text from valid PDF and detects scanned PDFs', async () => {
    const samplePdf = buildMinimalTextPdfBuffer(
      'Chapter 1: Operating Systems. Process scheduling allocates CPU time among ready processes efficiently.'
    );
    const extracted = await extractPdfContent(samplePdf, 'os-notes.pdf');
    assert.equal(extracted.isScanned, false);
    assert.match(extracted.text, /Operating Systems/);

    const emptyPdf = buildMinimalTextPdfBuffer('   ');
    const scanned = await extractPdfContent(emptyPdf, 'scanned.pdf');
    assert.equal(scanned.isScanned, true);
  });

  it('analyzes PDF content and generates grounded questions for all 4 formats', async () => {
    const sampleText = `
Chapter 1: Database Normalization
Normalization is the process of organizing relational database columns and tables to minimize data redundancy.
First Normal Form eliminates repeating groups and ensures every column holds atomic values.
Second Normal Form removes partial dependencies on composite primary keys.

Chapter 2: Indexing and Query Optimization
B-Tree indexing accelerates range queries and equality lookups across sorted database keys.
Query optimization evaluates execution plans to reduce disk input output operations.
    `.trim();

    const sections = detectChaptersFromText(sampleText, 'DBMS Notes');
    const { analysis } = await analyzePdfContent({
      text: sampleText,
      sections,
      fileName: 'dbms-notes.pdf',
    });

    assert.ok(analysis.chapters.length >= 2);
    assert.ok(analysis.flashcards.length >= 1);

    const mockPdfDoc = {
      extractedText: sampleText,
      analysis,
    };

    for (const qType of ['mcq', 'true_false', 'fill_blank', 'short_answer']) {
      const { questions } = await generateQuizQuestions({
        pdfDoc: mockPdfDoc,
        selectedTopics: [],
        questionCount: 5,
        difficulty: 'Medium',
        questionType: qType,
      });
      assert.equal(questions.length, 5);
      for (const q of questions) {
        assert.ok(q.question.length > 0);
        assert.ok(q.correctAnswer.length > 0);
        if (qType === 'mcq') assert.equal(q.options.length, 4);
      }
    }
  });

  it('evaluates quiz submissions accurately and aggregates weak/strong topics', () => {
    const q1Id = new mongoose.Types.ObjectId();
    const q2Id = new mongoose.Types.ObjectId();
    const q3Id = new mongoose.Types.ObjectId();

    const mockQuiz = {
      passingPercentage: 60,
      questions: [
        {
          _id: q1Id,
          question: 'Q1',
          type: 'mcq',
          options: ['A', 'B', 'C', 'D'],
          correctAnswer: 'A',
          explanation: 'A is right',
          topic: 'Normalization',
        },
        {
          _id: q2Id,
          question: 'Q2',
          type: 'true_false',
          options: ['True', 'False'],
          correctAnswer: 'True',
          explanation: 'True statement',
          topic: 'Indexing',
        },
        {
          _id: q3Id,
          question: 'Q3',
          type: 'fill_blank',
          options: [],
          correctAnswer: 'B-Tree',
          explanation: 'B-Tree index',
          topic: 'Indexing',
        },
      ],
    };

    const result = evaluateQuizSubmission({
      quiz: mockQuiz,
      submittedAnswers: [
        { questionId: q1Id, answer: 'A', markedForReview: false },
        { questionId: q2Id, answer: 'False', markedForReview: true },
        { questionId: q3Id, answer: '', markedForReview: false },
      ],
      timeTaken: 145,
      passingPercentage: 60,
    });

    assert.equal(result.totalQuestions, 3);
    assert.equal(result.correctCount, 1);
    assert.equal(result.incorrectCount, 1);
    assert.equal(result.unansweredCount, 1);
    assert.equal(result.percentage, 33);
    assert.equal(result.accuracy, 50); // 1 correct out of 2 attempted
    assert.equal(result.passed, false);

    const { strongTopics, weakTopics } = aggregateTopicPerformance([result]);
    assert.equal(strongTopics[0].topic, 'Normalization');
    assert.equal(strongTopics[0].accuracy, 100);
    assert.equal(weakTopics[0].topic, 'Indexing');
    assert.equal(weakTopics[0].accuracy, 0);
  });
});
