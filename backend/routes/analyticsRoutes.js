const express = require('express');
const {
  getDashboard,
  getPerformance,
  getWeakTopics,
  regenerateRevisionPlan,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/performance', getPerformance);
router.get('/weak-topics', getWeakTopics);
router.post('/revision-plan', regenerateRevisionPlan);

module.exports = router;
