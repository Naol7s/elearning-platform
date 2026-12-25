const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  allowRoles,
  requirePermission,
} = require('../middlewares/roles.middleware');
const {
  listLessonExercises,
  getExerciseById,
  createExercise,
  updateExercise,
  deleteExercise,
  listExerciseTestCases,
  createExerciseTestCase,
  updateExerciseTestCase,
  deleteExerciseTestCase,
} = require('../controllers/exercise.controller');

router.get(
  '/',
  authorization,
  requirePermission('browse_courses'),
  listLessonExercises
);

router.post(
  '/',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createExercise
);

router.get(
  '/:exerciseId',
  authorization,
  requirePermission('browse_courses'),
  getExerciseById
);

router.put(
  '/:exerciseId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateExercise
);

router.delete(
  '/:exerciseId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteExercise
);

router.get(
  '/:exerciseId/test-cases',
  authorization,
  requirePermission('browse_courses'),
  listExerciseTestCases
);

router.post(
  '/:exerciseId/test-cases',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createExerciseTestCase
);

router.put(
  '/:exerciseId/test-cases/:testCaseId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateExerciseTestCase
);

router.delete(
  '/:exerciseId/test-cases/:testCaseId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteExerciseTestCase
);

module.exports = router;