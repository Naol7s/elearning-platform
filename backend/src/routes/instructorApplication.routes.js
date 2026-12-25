// const express = require('express');
// const router = express.Router();

// const { authorization } = require('../middlewares/auth.middleware');
// const { allowRoles } = require('../middlewares/roles.middleware');
// const {
//   submitInstructorApplication,
//   getMyInstructorApplications,
//   listInstructorApplications,
//   getInstructorApplicationById,
//   reviewInstructorApplication,
// } = require('../controllers/instructorApplication.controller');

// // Applicant endpoints
// router.post('/', authorization, submitInstructorApplication);
// router.get('/me', authorization, getMyInstructorApplications);

// // Reviewer / Admin endpoints
// router.get(
//   '/',
//   authorization,
//   allowRoles('Administrator', 'Instructor'),
//   listInstructorApplications
// );

// router.get('/:applicationId', authorization, getInstructorApplicationById);

// router.put(
//   '/:applicationId/review',
//   authorization,
//   allowRoles('Administrator'),
//   reviewInstructorApplication
// );

// module.exports = router;