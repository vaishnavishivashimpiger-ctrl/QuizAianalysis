const express = require('express');
const {
  generateQuiz,
  getQuizzes,
  getQuizById,
  submitQuiz,
  getQuizResults,
  getAttemptById,
  getQuizHistory,
} = require('../controllers/quizController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/generate', generateQuiz);
router.get('/history', getQuizHistory);
router.get('/attempts/:attemptId', getAttemptById);
router.get('/', getQuizzes);
router.get('/:id', getQuizById);
router.post('/:id/submit', submitQuiz);
router.get('/:id/results', getQuizResults);

module.exports = router;
