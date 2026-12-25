const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  allowRoles,
  requirePermission,
} = require('../middlewares/roles.middleware');
const {
  listLessonMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} = require('../controllers/learningMaterial');

// Lesson-scoped material list & creation
// (/api/lessons/:lessonId/materials or /api/courses/:courseId/modules/:moduleId/lessons/:lessonId/materials)
router.get(
  '/',
  authorization,
  requirePermission('browse_courses'),
  listLessonMaterials
);

router.post(
  '/',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  createMaterial
);

// Single material routes (/api/materials/:materialId or nested under lesson)
router.get(
  '/:materialId',
  authorization,
  requirePermission('browse_courses'),
  getMaterialById
);

router.put(
  '/:materialId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateMaterial
);

router.delete(
  '/:materialId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteMaterial
);

module.exports = router;