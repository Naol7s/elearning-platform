
const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  allowRoles,
  requirePermission,
  hasPermission,
} = require('../middlewares/roles.middleware');

const {
  listCourseModules,
  getModuleById,
  createModule,
  updateModule,
  deleteModule,
} = require('../controllers/module.controller');

const {
  validateCourseId,
  loadCourse,
  requireCourseOwnership,
} = require('../middlewares/course.middleware');

// Temporary debug middleware for module creation
const debugModulePermission = (req, res, next) => {
  console.log('MODULE CREATE CHECK:', {
    userId: req.user?.UserID,
    role: req.user?.RoleName,
    permission: hasPermission(
      req.user?.RoleName,
      'update_own_course'
    ),
  });

  next();
};

// Course modules: /api/courses/:courseId/modules
router.get(
  '/',
  authorization,
  requirePermission('browse_courses'),
  listCourseModules
);

router.post(
  '/',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  debugModulePermission,
  requirePermission('update_own_course'),
  createModule
);

// Individual modules: /api/modules/:moduleId
router.get(
  '/:moduleId',
  authorization,
  requirePermission('browse_courses'),
  getModuleById
);

router.put(
  '/:moduleId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('update_own_course'),
  updateModule
);

router.delete(
  '/:moduleId',
  authorization,
  allowRoles('Administrator', 'Instructor'),
  requirePermission('delete_own_course'),
  deleteModule
);

module.exports = router;
