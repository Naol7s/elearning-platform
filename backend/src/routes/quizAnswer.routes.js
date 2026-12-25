const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const { allowRoles } = require('../middlewares/roles.middleware');
const {
  upsertAttemptAnswers,
  listAttemptAnswers,
  gradeQuizAnswer,
} = require('../controllers/quizAnswer.controller');

// Mounted under /api/quiz-attempts/:attemptId/answers
router.post('/', authorization, upsertAttemptAnswers);
router.get('/', authorization, listAttemptAnswers);

// Mounted under /api/quiz-answers
router.put(
  '/:answerId/grade',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  gradeQuizAnswer
);

module.exports = router;