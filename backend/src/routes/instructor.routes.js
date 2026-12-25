const express = require('express');
const router = express.Router();

const { authorization } = require('../middlewares/auth.middleware');
const { allowRoles } = require('../middlewares/roles.middleware');
const {
  validateCourseId,
  loadCourse,
  requireCourseOwnership,
} = require('../middlewares/course.middleware');
const {
  getInstructorDashboard,
  getInstructorCourseOverview,
} = require('../controllers/instructor.controller');

router.get(
  '/dashboard',
  authorization,
  allowRoles('Instructor', 'Administrator'),
  getInstructorDashboard
);

router.get(
  '/courses/:courseId/overview',
  authorization,
  allowRoles('Instructor', 'Administrator'),
  validateCourseId,
  loadCourse,
  requireCourseOwnership,
  getInstructorCourseOverview
);

module.exports = router;