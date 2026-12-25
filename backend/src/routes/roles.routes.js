const express = require('express');
const router = express.Router();

const { authorization, adminOnly } = require('../middlewares/auth.middleware');
const { requirePermission } = require('../middlewares/roles.middleware');
const {
  getAllRoles,
  getRoleByName,
  getUsersByRole,
  assignRole,
  getMyRole,
} = require('../controllers/roles.controller');

// Current logged-in user's role & permissions (any authenticated user)
router.get('/me', authorization, getMyRole);

// Admin role management endpoints
router.get('/', authorization, adminOnly, requirePermission('manage_roles'), getAllRoles);
router.get('/:roleName', authorization, adminOnly, requirePermission('manage_roles'), getRoleByName);
router.get('/:roleName/users', authorization, adminOnly, requirePermission('manage_roles'), getUsersByRole);
router.patch('/assign', authorization, adminOnly, requirePermission('manage_roles'), assignRole);

module.exports = router;