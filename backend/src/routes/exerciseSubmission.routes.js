const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const { allowRoles } = require('../middlewares/roles.middleware');
const {
  createSubmission,
  listExerciseSubmissions,
  getSubmissionById,
  reviewSubmission,
  deleteSubmission,
} = require('../controllers/exerciseSubmission.controller');

router.post('/', authorization, createSubmission);
router.get('/', authorization, listExerciseSubmissions);

router.get('/:submissionId', authorization, getSubmissionById);
router.put(
  '/:submissionId/review',
  authorization,
  allowRoles('Instructor', 'Administrator'),
  reviewSubmission
);
router.delete('/:submissionId', authorization, deleteSubmission);

module.exports = router;