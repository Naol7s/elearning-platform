const db = require('../config/db');

/* ------------------------- role definitions ------------------------- */
// The three core roles and what each may do. Permissions are checked in code with
// requirePermission(...) below, so these lists are real rules, not just labels.

const ROLE_DEFINITIONS = {
  Administrator: {
    description: 'Runs the platform: users, roles, instructor approvals, categories, courses, reports, and statistics.',
    permissions: [
      'view_platform_stats',
      'manage_users',
      'manage_roles',
      'approve_instructors',
      'manage_categories',
      'manage_all_courses',
      'moderate_reports',
      'view_certificate_records',
    ],
  },
  Instructor: {
    description: 'Creates and manages their own courses, lessons, exercises, and quizzes, and follows their students.',
    permissions: [
      'create_course',
      'update_own_course',
      'publish_own_course',
      'delete_own_course',
      'manage_lessons_and_materials',
      'manage_exercises',
      'manage_quizzes',
      'view_enrolled_students',
    ],
  },
  Student: {
    description: 'Browses and enrolls in courses, studies lessons, practices code, takes quizzes, and earns certificates.',
    permissions: [
      'browse_courses',
      'enroll_in_courses',
      'access_enrolled_lessons',
      'run_code_and_submit_exercises',
      'take_quizzes',
      'view_own_progress',
      'earn_certificates',
      'review_and_report_content',
    ],
  },
};

const CORE_ROLES = Object.keys(ROLE_DEFINITIONS);

/* ------------------------------ helpers ------------------------------ */

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const serverError = (res, error, label) => {
  console.error(`${label} error:`, error);
  return fail(res, 500, `Failed to ${label}.`);
};

// "instructor" -> "Instructor", or null when it is not one of the three roles
const normalizeRoleName = (value) => {
  if (typeof value !== 'string') return null;
  const cleaned = value.trim().toLowerCase();
  return CORE_ROLES.find((role) => role.toLowerCase() === cleaned) || null;
};

const toId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const getActorId = (user) =>
  toId(user?.UserID ?? user?.userId ?? user?.id);

const getPaging = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const hasPermission = (roleName, permission) => {
  const name = normalizeRoleName(roleName);
  return Boolean(name && ROLE_DEFINITIONS[name].permissions.includes(permission));
};

// Route guard based on permissions. Place it AFTER authMiddleware.
//   router.post('/courses', authMiddleware, requirePermission('create_course'), ...)
const requirePermission = (...needed) => (req, res, next) => {
  if (!req.user) return fail(res, 401, 'Access denied. No token provided.');
  if (!needed.every((p) => hasPermission(req.user.RoleName, p))) {
    return fail(res, 403, 'You do not have permission to do this.');
  }
  return next();
};

/* ------------------------------ handlers ------------------------------ */

// GET /api/admin/roles
// The three roles with description, permissions, and user counts
const getAllRoles = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT r.RoleID, r.RoleName,
              COUNT(u.UserID) AS UserCount
       FROM Role r
       LEFT JOIN Users u ON u.RoleID = r.RoleID
       WHERE LOWER(r.RoleName) IN ('administrator', 'instructor', 'student')
       GROUP BY r.RoleID, r.RoleName`
    );

    const roles = rows
      .map((row) => {
        const name = normalizeRoleName(row.RoleName);
        return {
          RoleID: row.RoleID,
          RoleName: name || row.RoleName,
          UserCount: Number(row.UserCount),
          description: name ? ROLE_DEFINITIONS[name].description : '',
          permissions: name ? ROLE_DEFINITIONS[name].permissions : [],
        };
      })
      .sort(
        (a, b) =>
          CORE_ROLES.indexOf(normalizeRoleName(a.RoleName)) -
          CORE_ROLES.indexOf(normalizeRoleName(b.RoleName))
      );

    const missing = CORE_ROLES.filter(
      (r) => !roles.some((x) => normalizeRoleName(x.RoleName) === r)
    );

    return res.status(200).json({
      success: true,
      count: roles.length,
      roles,
      ...(missing.length ? { missingRoles: missing } : {}),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve roles');
  }
};

// GET /api/admin/roles/:roleName
const getRoleByName = async (req, res) => {
  try {
    const name = normalizeRoleName(req.params.roleName);
    if (!name) {
      return fail(res, 400, 'Role must be Administrator, Instructor, or Student.');
    }

    const [rows] = await db.query(
      `SELECT r.RoleID, r.RoleName,
              COUNT(u.UserID) AS UserCount
       FROM Role r
       LEFT JOIN Users u ON u.RoleID = r.RoleID
       WHERE LOWER(r.RoleName) = LOWER(?)
       GROUP BY r.RoleID, r.RoleName`,
      [name]
    );

    if (rows.length === 0) {
      return fail(res, 404, `Role '${name}' not found in the Role table.`);
    }

    return res.status(200).json({
      success: true,
      role: {
        RoleID: rows[0].RoleID,
        RoleName: name,
        UserCount: Number(rows[0].UserCount),
        description: ROLE_DEFINITIONS[name].description,
        permissions: ROLE_DEFINITIONS[name].permissions,
      },
    });
  } catch (error) {
    return serverError(res, error, 'retrieve role');
  }
};

// GET /api/admin/roles/:roleName/users?q=john&page=1&limit=20
const getUsersByRole = async (req, res) => {
  try {
    const name = normalizeRoleName(req.params.roleName);
    if (!name) {
      return fail(res, 400, 'Role must be Administrator, Instructor, or Student.');
    }

    const { q } = req.query;
    const { page, limit, offset } = getPaging(req.query);

    const where = ['LOWER(r.RoleName) = LOWER(?)'];
    const params = [name];

    if (typeof q === 'string' && q.trim() && q.length <= 100) {
      where.push('(u.FullName LIKE ? OR u.Email LIKE ?)');
      params.push(`%${q.trim()}%`, `%${q.trim()}%`);
    }

    const whereSql = where.join(' AND ');

    const [[{ total }]] = await db.query(
      `SELECT COUNT(*) AS total
       FROM Users u
       JOIN Role r ON u.RoleID = r.RoleID
       WHERE ${whereSql}`,
      params
    );

    // Password / PasswordHash is never selected
    const [users] = await db.query(
      `SELECT u.UserID, u.FullName, u.Email, u.CreatedAt,
              r.RoleID, r.RoleName
       FROM Users u
       JOIN Role r ON u.RoleID = r.RoleID
       WHERE ${whereSql}
       ORDER BY u.UserID ASC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );

    return res.status(200).json({
      success: true,
      role: name,
      permissions: ROLE_DEFINITIONS[name].permissions,
      users,
      pagination: { page, limit, total },
    });
  } catch (error) {
    return serverError(res, error, 'retrieve users for role');
  }
};

// PATCH /api/admin/roles/assign   body: { userId, roleName }
const assignRole = async (req, res) => {
  const connection = await db.getConnection();

  try {
    const actorId = getActorId(req.user);
    const userId = toId(req.body.UserID ?? req.body.userId);
    const targetRole = normalizeRoleName(req.body.RoleName ?? req.body.roleName);

    if (!userId) return fail(res, 400, 'Valid numeric userId is required.');
    if (!targetRole) {
      return fail(res, 400, 'roleName must be Administrator, Instructor, or Student.');
    }
    if (actorId && userId === actorId) {
      return fail(res, 400, 'You cannot change your own role.');
    }

    await connection.beginTransaction();

    const [users] = await connection.query(
      `SELECT u.UserID, u.FullName, u.Email, r.RoleName AS CurrentRole
       FROM Users u
       JOIN Role r ON r.RoleID = u.RoleID
       WHERE u.UserID = ? FOR UPDATE`,
      [userId]
    );

    if (users.length === 0) {
      await connection.rollback();
      return fail(res, 404, 'User not found.');
    }

    const user = users[0];
    const currentNormalized = normalizeRoleName(user.CurrentRole);

    if (currentNormalized === targetRole) {
      await connection.rollback();
      return res.status(200).json({
        success: true,
        message: `User is already ${targetRole}.`,
      });
    }

    // Never leave the platform without an administrator
    if (currentNormalized === 'Administrator') {
      const [[{ others }]] = await connection.query(
        `SELECT COUNT(*) AS others
         FROM Users u
         JOIN Role r ON r.RoleID = u.RoleID
         WHERE LOWER(r.RoleName) = 'administrator' AND u.UserID <> ?`,
        [userId]
      );

      if (others === 0) {
        await connection.rollback();
        return fail(res, 409, 'Cannot change the role of the last administrator.');
      }
    }

    // An instructor who owns courses cannot become something else until reassigned
    if (currentNormalized === 'Instructor') {
      const [[{ owned }]] = await connection.query(
        'SELECT COUNT(*) AS owned FROM Course WHERE InstructorID = ?',
        [userId]
      );

      if (owned > 0) {
        await connection.rollback();
        return fail(
          res,
          409,
          `This instructor owns ${owned} course(s). Reassign them first.`
        );
      }
    }

    const [roles] = await connection.query(
      'SELECT RoleID, RoleName FROM Role WHERE LOWER(RoleName) = LOWER(?)',
      [targetRole]
    );

    if (roles.length === 0) {
      await connection.rollback();
      return fail(res, 404, `Role '${targetRole}' not found in the Role table.`);
    }

    await connection.query(
      'UPDATE Users SET RoleID = ? WHERE UserID = ?',
      [roles[0].RoleID, userId]
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: `User role updated to ${targetRole}.`,
      user: {
        UserID: user.UserID,
        FullName: user.FullName,
        Email: user.Email,
        RoleID: roles[0].RoleID,
        RoleName: targetRole,
        permissions: ROLE_DEFINITIONS[targetRole].permissions,
      },
    });
  } catch (error) {
    await connection.rollback().catch(() => {});
    return serverError(res, error, 'assign role');
  } finally {
    connection.release();
  }
};

// GET /api/roles/me   (any logged-in user, not admin-only)
// Lets the frontend know which menus and buttons to show
const getMyRole = (req, res) => {
  const name = normalizeRoleName(req.user?.RoleName);
  return res.status(200).json({
    success: true,
    role: name || req.user?.RoleName || null,
    description: name ? ROLE_DEFINITIONS[name].description : '',
    permissions: name ? ROLE_DEFINITIONS[name].permissions : [],
  });
};

module.exports = {
  ROLE_DEFINITIONS,
  hasPermission,
  requirePermission,
  getAllRoles,
  getRoleByName,
  getUsersByRole,
  assignRole,
  getMyRole,
};