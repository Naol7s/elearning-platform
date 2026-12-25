const db = require('../config/db');

const toId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const getUserId = (user) => toId(user?.UserID ?? user?.userId ?? user?.id);

const getRoleName = (user) =>
  String(user?.RoleName ?? user?.roleName ?? user?.role ?? '')
    .trim()
    .toLowerCase();

const isAdmin = (user) => getRoleName(user) === 'administrator';

const canManageCourse = (user, course) => {
  if (isAdmin(user)) return true;
  const actorId = getUserId(user);
  const ownerId = toId(course?.InstructorID ?? course?.instructorId);
  return Boolean(actorId && ownerId && actorId === ownerId);
};

// Validates :courseId param and attaches courseId to req
const validateCourseId = (req, res, next) => {
  const courseId = toId(req.params.courseId);
  if (!courseId) {
    return res.status(400).json({
      success: false,
      message: 'Valid numeric courseId is required.',
    });
  }
  req.courseId = courseId;
  return next();
};

// Fetches Course by :courseId and attaches it to req.course
const loadCourse = async (req, res, next) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return res.status(400).json({
        success: false,
        message: 'Valid numeric courseId is required.',
      });
    }

    const [rows] = await db.query('SELECT * FROM Course WHERE CourseID = ?', [
      courseId,
    ]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Course not found.',
      });
    }

    req.courseId = courseId;
    req.course = rows[0];
    return next();
  } catch (error) {
    console.error('loadCourse middleware error:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to load course.',
    });
  }
};

// Ensures current user is Administrator or the Instructor who owns req.course
const requireCourseOwnership = (req, res, next) => {
  if (!req.course) {
    return res.status(500).json({
      success: false,
      message: 'Course context is missing before ownership check.',
    });
  }

  if (!canManageCourse(req.user, req.course)) {
    return res.status(403).json({
      success: false,
      message: 'You can only manage your own courses.',
    });
  }

  return next();
};

module.exports = {
  validateCourseId,
  loadCourse,
  requireCourseOwnership,
  canManageCourse,
};