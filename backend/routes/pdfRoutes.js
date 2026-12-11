const express = require('express');
const {
  uploadPdfs,
  getPdfs,
  getPdfById,
  getPdfAnalysis,
  deletePdf,
} = require('../controllers/pdfController');
const { protect } = require('../middleware/authMiddleware');
const { uploadPdfFiles } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect);

router.post('/upload', uploadPdfFiles, uploadPdfs);
router.get('/', getPdfs);
router.get('/:id', getPdfById);
router.get('/:id/analysis', getPdfAnalysis);
router.delete('/:id', deletePdf);

module.exports = router;
