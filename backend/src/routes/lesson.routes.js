const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  allowRoles,
  requirePermission,
} = require('../middlewares/roles.middleware');
const {
  listModuleLessons,
  getLessonById,
  createLesson,
  updateLesson,
  deleteLesson,
} = require('../controllers/lesson.controller');

// Module-scoped lesson list & creation (/api/modules/:moduleId/lessons or nested under course)
router.get(
  '/',
  authorization,
  requirePermission('browse_courses'),
  listModuleLessons
);

router.post(
  '/',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createLesson
);

// Single lesson routes (/api/lessons/:lessonId or nested under course/module)
router.get(
  '/:lessonId',
  authorization,
  requirePermission('browse_courses'),
  getLessonById
);

router.put(
  '/:lessonId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateLesson
);

router.delete(
  '/:lessonId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteLesson
);

module.exports = router;