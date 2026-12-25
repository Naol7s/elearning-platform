const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  listCourseReviews,
  createOrUpdateCourseReview,
  updateReviewById,
  deleteReviewById,
} = require('../controllers/courseReview.controller');

// Mounted under /api/courses/:courseId/reviews
router.get('/', listCourseReviews);
router.post('/', authorization, createOrUpdateCourseReview);

// Mounted under /api/reviews
router.put('/:reviewId', authorization, updateReviewById);
router.delete('/:reviewId', authorization, deleteReviewById);

module.exports = router;