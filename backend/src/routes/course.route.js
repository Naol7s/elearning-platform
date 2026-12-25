
const express = require('express');
const router = express.Router({ mergeParams: true });

const {
  authorization,
  optionalAuthorization,
} = require('../middlewares/auth.middleware');

const {
  allowRoles,
  requirePermission,
} = require('../middlewares/roles.middleware');

const {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
} = require('../controllers/course.controller');

// Public course browsing with optional authentication
router.get('/', optionalAuthorization, listCourses);

// View a single course
router.get('/:courseId', optionalAuthorization, getCourseById);

// Create course
router.post(
  '/',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('create_course'),
  createCourse
);

// Update course
router.put(
  '/:courseId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateCourse
);

// Delete course
router.delete(
  '/:courseId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteCourse
);

module.exports = router;
