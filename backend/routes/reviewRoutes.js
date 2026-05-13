const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { requireVerifiedDoctor } = require('../middleware/doctorMiddleware');
const {
  createReview,
  updateReview,
  deleteReview,
  getDoctorReviews,
  markHelpful,
  reportReview,
  respondToReview,
  getReviewStats,
} = require('../controllers/reviewController');

// User routes
router.post('/', protect, createReview);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);
router.post('/:reviewId/helpful', protect, markHelpful);
router.post('/:reviewId/report', protect, reportReview);

// Public routes
router.get('/doctor/:doctorId', getDoctorReviews);
router.get('/stats/:doctorId', getReviewStats);

// Doctor routes
router.post('/:reviewId/respond', requireVerifiedDoctor, respondToReview);

module.exports = router;