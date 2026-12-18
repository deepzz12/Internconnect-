const express = require('express');
const rateLimit = require('express-rate-limit');
const { protect } = require('../middleware/auth');
const { requireRole } = require('../middleware/role');
const { uploadResumePdf } = require('../middleware/upload');
const {
  analyzeResume,
  getRecommendations,
  makeRoadmap,
  updateRoadmapTask,
  getHistory,
} = require('../controllers/aiController');

const router = express.Router();
const aiRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'AI request limit reached. Try again later.' },
});

router.use(protect, requireRole('student'), aiRateLimit);

router.post('/analyze-resume', uploadResumePdf.single('resume'), analyzeResume);
router.get('/recommendations', getRecommendations);
router.post('/skill-gap', makeRoadmap);
router.post('/learning-roadmap', makeRoadmap);
router.patch('/learning-roadmap/:roadmapId/tasks/:taskId', updateRoadmapTask);
router.get('/history', getHistory);

module.exports = router;