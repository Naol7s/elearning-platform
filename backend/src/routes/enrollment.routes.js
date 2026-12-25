const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  enrollInCourse,
  getMyEnrollments,
  listCourseEnrollments,
  updateEnrollmentStatus,
  dropCourseEnrollment,
} = require('../controllers/enrollment.controller');

// Mounted under /api/enrollments
router.get('/me', authorization, getMyEnrollments);
router.post('/', authorization, enrollInCourse);
router.put('/:enrollmentId/status', authorization, updateEnrollmentStatus);

// Mounted under /api/courses/:courseId/enrollments
router.get('/', authorization, listCourseEnrollments);
router.post('/', authorization, enrollInCourse);
router.post('/drop', authorization, dropCourseEnrollment);

module.exports = router;