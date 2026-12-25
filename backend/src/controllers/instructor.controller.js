const db = require('../config/db');

/* ------------------------------ helpers ------------------------------ */

const fail = (res, status, message) =>
  res.status(status).json({ success: false, message });

const serverError = (res, error, label) => {
  console.error(`${label} error:`, error);
  return fail(res, 500, `Failed to ${label}.`);
};

const toId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const getUserId = (user) => toId(user?.UserID ?? user?.userId ?? user?.id);

const getRoleName = (user) =>
  String(user?.RoleName ?? user?.roleName ?? user?.role ?? '')
    .trim()
    .toLowerCase();

/* ------------------------------ handlers ------------------------------ */

// GET /api/instructor/dashboard
const getInstructorDashboard = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const isAdmin = getRoleName(req.user) === 'administrator';
    const filterSql = isAdmin ? '' : 'WHERE c.InstructorID = ?';
    const params = isAdmin ? [] : [actorId];

    const [[summary]] = await db.query(
      `SELECT COUNT(DISTINCT c.CourseID) AS TotalCourses,
              COALESCE(SUM(CASE WHEN c.IsPublished = TRUE THEN 1 ELSE 0 END), 0) AS PublishedCourses,
              COALESCE(SUM(CASE WHEN c.IsPublished = FALSE THEN 1 ELSE 0 END), 0) AS DraftCourses,
              COUNT(DISTINCT m.ModuleID) AS TotalModules,
              COUNT(DISTINCT l.LessonID) AS TotalLessons,
              COUNT(DISTINCT e.EnrollmentID) AS TotalEnrollments,
              COALESCE(SUM(CASE WHEN e.Status = 'Active' THEN 1 ELSE 0 END), 0) AS ActiveEnrollments,
              COALESCE(SUM(CASE WHEN e.Status = 'Completed' THEN 1 ELSE 0 END), 0) AS CompletedEnrollments
       FROM Course c
       LEFT JOIN Module m ON m.CourseID = c.CourseID
       LEFT JOIN Lesson l ON l.ModuleID = m.ModuleID
       LEFT JOIN Enrollment e ON e.CourseID = c.CourseID
       ${filterSql}`,
      params
    );

    const [courses] = await db.query(
      `SELECT c.CourseID,
              c.Title,
              c.Difficulty,
              c.EstimatedDuration,
              c.IsPublished,
              c.IsFeatured,
              c.CreatedAt,
              c.CategoryID,
              cat.Name AS CategoryName,
              c.InstructorID,
              COUNT(DISTINCT m.ModuleID) AS ModuleCount,
              COUNT(DISTINCT l.LessonID) AS LessonCount,
              COUNT(DISTINCT e.EnrollmentID) AS EnrolledCount,
              COALESCE(SUM(CASE WHEN e.Status = 'Active' THEN 1 ELSE 0 END), 0) AS ActiveStudentCount,
              COALESCE(SUM(CASE WHEN e.Status = 'Completed' THEN 1 ELSE 0 END), 0) AS CompletedStudentCount
       FROM Course c
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       LEFT JOIN Module m ON m.CourseID = c.CourseID
       LEFT JOIN Lesson l ON l.ModuleID = m.ModuleID
       LEFT JOIN Enrollment e ON e.CourseID = c.CourseID
       ${filterSql}
       GROUP BY c.CourseID, c.Title, c.Difficulty, c.EstimatedDuration,
                c.IsPublished, c.IsFeatured, c.CreatedAt, c.CategoryID,
                cat.Name, c.InstructorID
       ORDER BY c.CourseID DESC`,
      params
    );

    return res.status(200).json({
      success: true,
      summary: {
        TotalCourses: Number(summary.TotalCourses),
        PublishedCourses: Number(summary.PublishedCourses),
        DraftCourses: Number(summary.DraftCourses),
        TotalModules: Number(summary.TotalModules),
        TotalLessons: Number(summary.TotalLessons),
        TotalEnrollments: Number(summary.TotalEnrollments),
        ActiveEnrollments: Number(summary.ActiveEnrollments),
        CompletedEnrollments: Number(summary.CompletedEnrollments),
      },
      courses: courses.map((course) => ({
        ...course,
        IsPublished: Boolean(course.IsPublished),
        IsFeatured: Boolean(course.IsFeatured),
        ModuleCount: Number(course.ModuleCount),
        LessonCount: Number(course.LessonCount),
        EnrolledCount: Number(course.EnrolledCount),
        ActiveStudentCount: Number(course.ActiveStudentCount),
        CompletedStudentCount: Number(course.CompletedStudentCount),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve instructor dashboard');
  }
};

// GET /api/instructor/courses/:courseId/overview
const getInstructorCourseOverview = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [courses] = await db.query(
      `SELECT c.CourseID,
              c.Title,
              c.Description,
              c.Thumbnail,
              c.Objectives,
              c.Difficulty,
              c.EstimatedDuration,
              c.IsPublished,
              c.IsFeatured,
              c.CreatedAt,
              c.CategoryID,
              cat.Name AS CategoryName,
              c.InstructorID
       FROM Course c
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       WHERE c.CourseID = ?`,
      [courseId]
    );

    if (courses.length === 0) {
      return fail(res, 404, 'Course not found.');
    }

    const course = courses[0];
    const isAdmin = getRoleName(req.user) === 'administrator';
    if (!isAdmin && Number(course.InstructorID) !== actorId) {
      return fail(res, 403, 'You can only view overview details for your own courses.');
    }

    const [modules] = await db.query(
      `SELECT m.ModuleID,
              m.Title,
              m.OrderNo,
              m.CourseID,
              COUNT(l.LessonID) AS LessonCount
       FROM Module m
       LEFT JOIN Lesson l ON l.ModuleID = m.ModuleID
       WHERE m.CourseID = ?
       GROUP BY m.ModuleID, m.Title, m.OrderNo, m.CourseID
       ORDER BY m.OrderNo ASC, m.ModuleID ASC`,
      [courseId]
    );

    const [[enrollmentStats]] = await db.query(
      `SELECT COUNT(*) AS TotalEnrollments,
              COALESCE(SUM(CASE WHEN Status = 'Active' THEN 1 ELSE 0 END), 0) AS ActiveCount,
              COALESCE(SUM(CASE WHEN Status = 'Completed' THEN 1 ELSE 0 END), 0) AS CompletedCount,
              COALESCE(SUM(CASE WHEN Status = 'Dropped' THEN 1 ELSE 0 END), 0) AS DroppedCount
       FROM Enrollment
       WHERE CourseID = ?`,
      [courseId]
    );

    return res.status(200).json({
      success: true,
      course: {
        ...course,
        IsPublished: Boolean(course.IsPublished),
        IsFeatured: Boolean(course.IsFeatured),
      },
      stats: {
        ModuleCount: modules.length,
        LessonCount: modules.reduce((sum, m) => sum + Number(m.LessonCount), 0),
        TotalEnrollments: Number(enrollmentStats.TotalEnrollments),
        ActiveCount: Number(enrollmentStats.ActiveCount),
        CompletedCount: Number(enrollmentStats.CompletedCount),
        DroppedCount: Number(enrollmentStats.DroppedCount),
      },
      modules: modules.map((m) => ({
        ...m,
        LessonCount: Number(m.LessonCount),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve instructor course overview');
  }
};

module.exports = {
  getInstructorDashboard,
  getInstructorCourseOverview,
};