const mongoose = require('mongoose');
const DoctorReview = require('../models/DoctorReview');
const Doctor = require('../models/Doctor');
const Booking = require('../models/Booking');
const AuditLog = require('../models/AuditLog');

// ─── POST /api/reviews ────────────────────────────────────────────────────────
const createReview = async (req, res) => {
  try {
    const { doctorId, bookingId, rating, comment, isAnonymous = true } = req.body;
    const userId = req.user._id;

    // Validate booking exists and belongs to user
    const booking = await Booking.findOne({
      _id: bookingId,
      userId,
      doctorId,
      status: 'completed',
      paymentStatus: 'paid',
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found or not eligible for review',
      });
    }

    // Check if review already exists
    const existingReview = await DoctorReview.findOne({ doctorId, userId });
    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this doctor',
      });
    }

    // Create review
    const review = new DoctorReview({
      doctorId,
      userId,
      bookingId,
      rating,
      comment: comment || '',
      isAnonymous,
    });

    await review.save();

    // Update doctor's rating statistics
    await updateDoctorRating(doctorId);

    // Audit log
    await AuditLog.create({
      userId,
      action: 'review_created',
      resource: 'doctor_review',
      resourceId: review._id,
      metadata: { doctorId, rating, isAnonymous },
    });

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      data: review,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /api/reviews/:reviewId ───────────────────────────────────────────────
const updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, comment, isAnonymous } = req.body;
    const userId = req.user._id;

    const review = await DoctorReview.findOne({ _id: reviewId, userId });
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found or unauthorized',
      });
    }

    // Update review
    review.rating = rating !== undefined ? rating : review.rating;
    review.comment = comment !== undefined ? comment : review.comment;
    review.isAnonymous = isAnonymous !== undefined ? isAnonymous : review.isAnonymous;

    await review.save();

    // Update doctor's rating statistics
    await updateDoctorRating(review.doctorId);

    // Audit log
    await AuditLog.create({
      userId,
      action: 'review_updated',
      resource: 'doctor_review',
      resourceId: reviewId,
      metadata: { rating, isAnonymous },
    });

    return res.json({
      success: true,
      message: 'Review updated successfully',
      data: review,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /api/reviews/:reviewId ────────────────────────────────────────────
const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user._id;

    const review = await DoctorReview.findOne({ _id: reviewId, userId });
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found or unauthorized',
      });
    }

    await DoctorReview.findByIdAndDelete(reviewId);

    // Update doctor's rating statistics
    await updateDoctorRating(review.doctorId);

    // Audit log
    await AuditLog.create({
      userId,
      action: 'review_deleted',
      resource: 'doctor_review',
      resourceId: reviewId,
      metadata: { doctorId: review.doctorId },
    });

    return res.json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/reviews/doctor/:doctorId ────────────────────────────────────────
const getDoctorReviews = async (req, res) => {
  try {
    const { doctorId } = req.params;
    const { 
      page = 1, 
      limit = 10, 
      sortBy = 'recent', // recent, helpful, rating_high, rating_low
      rating = null 
    } = req.query;

    // Build filter
    const filter = { 
      doctorId, 
      isHidden: false 
    };

    if (rating) {
      filter.rating = parseInt(rating);
    }

    // Build sort
    let sort = {};
    switch (sortBy) {
      case 'helpful':
        sort = { helpfulCount: -1, createdAt: -1 };
        break;
      case 'rating_high':
        sort = { rating: -1, createdAt: -1 };
        break;
      case 'rating_low':
        sort = { rating: 1, createdAt: -1 };
        break;
      default: // recent
        sort = { createdAt: -1 };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [reviews, total] = await Promise.all([
      DoctorReview.find(filter)
        .populate('userId', 'displayName photo')
        .sort(sort)
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      DoctorReview.countDocuments(filter),
    ]);

    // Hide user info for anonymous reviews
    const processedReviews = reviews.map(review => ({
      ...review,
      userId: review.isAnonymous ? null : review.userId,
      user: review.isAnonymous ? null : {
        displayName: review.userId?.displayName || 'Anonymous',
        photo: review.userId?.photo || null,
      },
    }));

    return res.json({
      success: true,
      data: {
        reviews: processedReviews,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit)),
        },
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/reviews/:reviewId/helpful ──────────────────────────────────────
const markHelpful = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user._id;

    const review = await DoctorReview.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check if already marked helpful
    const alreadyMarked = review.helpfulBy.includes(userId);
    
    if (alreadyMarked) {
      // Remove helpful mark
      review.helpfulBy = review.helpfulBy.filter(id => !id.equals(userId));
      review.helpfulCount = Math.max(0, review.helpfulCount - 1);
    } else {
      // Add helpful mark
      review.helpfulBy.push(userId);
      review.helpfulCount += 1;
    }

    await review.save();

    return res.json({
      success: true,
      message: alreadyMarked ? 'Helpful mark removed' : 'Marked as helpful',
      data: {
        helpfulCount: review.helpfulCount,
        isHelpful: !alreadyMarked,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/reviews/:reviewId/report ───────────────────────────────────────
const reportReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { reason } = req.body;
    const userId = req.user._id;

    const review = await DoctorReview.findById(reviewId);
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found',
      });
    }

    // Check if already reported by this user
    if (review.reportedBy.includes(userId)) {
      return res.status(400).json({
        success: false,
        message: 'You have already reported this review',
      });
    }

    // Add report
    review.reportedBy.push(userId);
    review.isReported = true;
    review.reportReason = reason || 'Inappropriate content';

    await review.save();

    // Audit log
    await AuditLog.create({
      userId,
      action: 'review_reported',
      resource: 'doctor_review',
      resourceId: reviewId,
      metadata: { reason },
    });

    return res.json({
      success: true,
      message: 'Review reported successfully',
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /api/reviews/:reviewId/respond ──────────────────────────────────────
const respondToReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { response } = req.body;
    const doctorId = req.user._id;

    const review = await DoctorReview.findOne({ _id: reviewId, doctorId });
    if (!review) {
      return res.status(404).json({
        success: false,
        message: 'Review not found or unauthorized',
      });
    }

    // Update doctor response
    review.doctorResponse = response;
    review.doctorRespondedAt = new Date();

    await review.save();

    // Audit log
    await AuditLog.create({
      userId: doctorId,
      action: 'review_responded',
      resource: 'doctor_review',
      resourceId: reviewId,
    });

    return res.json({
      success: true,
      message: 'Response added successfully',
      data: review,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /api/reviews/stats/:doctorId ─────────────────────────────────────────
const getReviewStats = async (req, res) => {
  try {
    const { doctorId } = req.params;

    const stats = await DoctorReview.aggregate([
      { $match: { doctorId: new mongoose.Types.ObjectId(doctorId), isHidden: false } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          ratingDistribution: {
            $push: '$rating'
          },
        },
      },
    ]);

    if (!stats.length) {
      return res.json({
        success: true,
        data: {
          totalReviews: 0,
          averageRating: 0,
          ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
        },
      });
    }

    const { totalReviews, averageRating, ratingDistribution } = stats[0];

    // Calculate rating distribution
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    ratingDistribution.forEach(rating => {
      distribution[rating] = (distribution[rating] || 0) + 1;
    });

    return res.json({
      success: true,
      data: {
        totalReviews,
        averageRating: Math.round(averageRating * 10) / 10,
        ratingDistribution: distribution,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─── Helper Functions ─────────────────────────────────────────────────────────
async function updateDoctorRating(doctorId) {
  try {
    const stats = await DoctorReview.aggregate([
      { $match: { doctorId, isHidden: false } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]);

    const { averageRating = 0, reviewCount = 0 } = stats[0] || {};

    await Doctor.findByIdAndUpdate(doctorId, {
      rating: Math.round(averageRating * 10) / 10,
      reviewCount,
    });
  } catch (err) {
    console.error('Error updating doctor rating:', err);
  }
}

module.exports = {
  createReview,
  updateReview,
  deleteReview,
  getDoctorReviews,
  markHelpful,
  reportReview,
  respondToReview,
  getReviewStats,
};