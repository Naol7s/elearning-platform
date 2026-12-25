
const ROLE_PERMISSIONS = {
  Administrator: [
    'view_platform_stats',
    'manage_users',
    'manage_roles',
    'approve_instructors',
    'manage_categories',
    'manage_all_courses',
    'create_course',
    'update_own_course',
    'publish_own_course',
    'delete_own_course',
    'moderate_reports',
    'view_certificate_records',
    'browse_courses',
  ],

  Instructor: [
    'browse_courses',
    'create_course',
    'update_own_course',
    'publish_own_course',
    'delete_own_course',
    'manage_lessons_and_materials',
    'manage_exercises',
    'manage_quizzes',
    'view_enrolled_students',
  ],

  Student: [
    'browse_courses',
    'enroll_in_courses',
    'access_enrolled_lessons',
    'run_code_and_submit_exercises',
    'take_quizzes',
    'view_own_progress',
    'earn_certificates',
    'review_and_report_content',
  ],
};

const CORE_ROLES = Object.keys(ROLE_PERMISSIONS);

const normalizeRoleName = (value) => {
  if (typeof value !== 'string') return null;

  const cleaned = value.trim().toLowerCase();

  return CORE_ROLES.find(
    (role) => role.toLowerCase() === cleaned
  ) || null;
};

const hasPermission = (roleName, permission) => {
  const normalizedRole = normalizeRoleName(roleName);

  if (!normalizedRole) return false;

  return ROLE_PERMISSIONS[normalizedRole].includes(permission);
};

const requirePermission = (...needed) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Authentication required.',
    });
  }

  const roleName =
    req.user.RoleName ??
    req.user.roleName ??
    req.user.role;

  const allowed = needed.every((permission) =>
    hasPermission(roleName, permission)
  );

  if (!allowed) {
    console.log('PERMISSION DENIED:', {
      userId: req.user.UserID,
      roleName,
      requiredPermissions: needed,
    });

    return res.status(403).json({
      success: false,
      message: 'You do not have permission to perform this action.',
    });
  }

  return next();
};

const allowRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Authentication required.',
    });
  }

  const userRole = normalizeRoleName(
    req.user.RoleName ??
    req.user.roleName ??
    req.user.role
  );

  const permittedRoles = allowedRoles
    .map(normalizeRoleName)
    .filter(Boolean);

  if (!userRole || !permittedRoles.includes(userRole)) {
    return res.status(403).json({
      success: false,
      message: 'Access forbidden for your role.',
    });
  }

  return next();
};

module.exports = {
  ROLE_PERMISSIONS,
  CORE_ROLES,
  normalizeRoleName,
  hasPermission,
  requirePermission,
  allowRoles,
};
