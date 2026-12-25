
const express = require('express');
const router = express.Router();
const { adminOnly } = require('../middlewares/auth.middleware');

const {
  getAllUsers,
  setUserActiveStatus,
  getInstructorApplications,
  reviewInstructorApplication,
  approveInstructorApplication,
  rejectInstructorApplication,
} = require('../controllers/admin.controller'); // Adjust path to match your controller file
router.use(adminOnly);

// User management routes
router.get('/users', getAllUsers);
router.patch('/users/:userId/status', setUserActiveStatus);

// Instructor application routes
router.get('/instructor-applications', getInstructorApplications);
router.get('/instructor-applications/:applicationId', reviewInstructorApplication);
router.patch('/instructor-applications/:applicationId/approve', approveInstructorApplication);
router.patch('/instructor-applications/:applicationId/reject', rejectInstructorApplication);

module.exports = router;