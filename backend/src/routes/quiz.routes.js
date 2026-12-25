
const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  allowRoles,
  requirePermission,
} = require('../middlewares/roles.middleware');
const {
  listCourseQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  createOption,
  updateOption,
  deleteOption,
  startQuizAttempt,
  submitQuizAttempt,
  listQuizAttempts,
  getQuizAttemptById,
} = require('../controllers/quiz.controller');

// Mounted under /api/courses/:courseId/quizzes
router.get(
  '/',
  authorization,
  requirePermission('browse_courses'),
  listCourseQuizzes
);

router.post(
  '/',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createQuiz
);

// Mounted under /api/quizzes
router.get(
  '/:quizId',
  authorization,
  requirePermission('browse_courses'),
  getQuizById
);

router.put(
  '/:quizId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateQuiz
);

router.delete(
  '/:quizId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteQuiz
);

router.post(
  '/:quizId/questions',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createQuestion
);

router.post('/:quizId/attempts/start', authorization, startQuizAttempt);
router.post('/:quizId/attempts', authorization, submitQuizAttempt);
router.get('/:quizId/attempts', authorization, listQuizAttempts);

// Direct question, option, and attempt sub-mounts if needed
router.put(
  '/questions/:questionId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateQuestion
);
router.delete(
  '/questions/:questionId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteQuestion
);
router.post(
  '/questions/:questionId/options',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createOption
);
router.put(
  '/options/:optionId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateOption
);
router.delete(
  '/options/:optionId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteOption
);
router.get('/attempts/:attemptId', authorization, getQuizAttemptById);

module.exports = router;