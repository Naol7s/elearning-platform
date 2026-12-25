const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const { allowRoles } = require('../middlewares/roles.middleware');
const {
  createReport,
  listReports,
  getReportById,
  updateReportStatus,
  deleteReport,
} = require('../controllers/reportedContent.controller');

// Mounted under /api/lessons/:lessonId/reports
router.post('/reports', authorization, createReport);

// Mounted under /api/reports
router.post('/', authorization, createReport);
router.get('/', authorization, listReports);
router.get('/:reportId', authorization, getReportById);
router.put(
  '/:reportId/status',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  updateReportStatus
);
router.delete('/:reportId', authorization, deleteReport);

module.exports = router;