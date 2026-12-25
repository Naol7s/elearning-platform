const db = require('../config/db');
const { canManageCourse } = require('../middlewares/course.middleware');

/* ------------------------------ helpers ------------------------------ */

const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

const serverError = (res, error, label) => {
  console.error(`${label} error:`, error);
  return fail(res, 500, `Failed to ${label}.`);
};

const toId = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const getUserId = (user) => toId(user?.UserID ?? user?.userId ?? user?.id);

const pickString = (body, ...keys) => {
  for (const key of keys) {
    if (typeof body?.[key] === 'string') return body[key].trim();
  }
  return '';
};

const VALID_STATUSES = new Map([
  ['active', 'Active'],
  ['completed', 'Completed'],
  ['dropped', 'Dropped'],
]);

const loadCourseForEnrollment = async (res, courseId) => {
  const [rows] = await db.query(
    `SELECT c.CourseID,
            c.Title AS CourseTitle,
            c.Difficulty,
            c.EstimatedDuration,
            c.IsPublished,
            c.CategoryID,
            cat.Name AS CategoryName,
            c.InstructorID
     FROM Course c
     JOIN Category cat ON c.CategoryID = cat.CategoryID
     WHERE c.CourseID = ?`,
    [courseId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Course not found.');
    return null;
  }
  return rows[0];
};

const fetchEnrollmentDetail = async (enrollmentId) => {
  const [rows] = await db.query(
    `SELECT e.EnrollmentID,
            e.EnrolledAt,
            e.Status,
            e.UserID,
            u.FullName AS StudentName,
            u.Email AS StudentEmail,
            e.CourseID,
            c.Title AS CourseTitle,
            c.CategoryID,
            cat.Name AS CategoryName
     FROM Enrollment e
     JOIN Users u ON e.UserID = u.UserID
     JOIN Course c ON e.CourseID = c.CourseID
     JOIN Category cat ON c.CategoryID = cat.CategoryID
     WHERE e.EnrollmentID = ?`,
    [enrollmentId]
  );
  return rows[0] || null;
};

/* ------------------------------ handlers ------------------------------ */

// POST /api/courses/:courseId/enrollments  (or POST /api/enrollments with CourseID in body)
const enrollInCourse = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      conn.release();
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const courseId =
      req.courseId ??
      toId(req.params.courseId ?? req.body?.CourseID ?? req.body?.courseId);
    if (!courseId) {
      conn.release();
      return fail(res, 400, 'Valid numeric CourseID is required.');
    }

    const course = await loadCourseForEnrollment(res, courseId);
    if (!course) {
      conn.release();
      return;
    }

    const canManage = canManageCourse(req.user, course);
    if (!course.IsPublished && !canManage) {
      conn.release();
      return fail(res, 403, 'Cannot enroll in an unpublished course.');
    }

    const requestedUserId = toId(req.body?.UserID ?? req.body?.userId);
    const targetUserId = canManage && requestedUserId ? requestedUserId : actorId;

    if (!canManage && requestedUserId && requestedUserId !== actorId) {
      conn.release();
      return fail(res, 403, 'You can only enroll yourself in a course.');
    }

    await conn.beginTransaction();

    const [existingRows] = await conn.query(
      `SELECT EnrollmentID, Status
       FROM Enrollment
       WHERE UserID = ? AND CourseID = ?
       FOR UPDATE`,
      [targetUserId, courseId]
    );

    let enrollmentId;
    let statusCode = 201;
    let message = 'Enrolled in course successfully.';

    if (existingRows.length > 0) {
      const existing = existingRows[0];
      enrollmentId = existing.EnrollmentID;

      if (existing.Status === 'Active') {
        await conn.rollback();
        conn.release();
        return fail(res, 409, 'Already actively enrolled in this course.');
      }

      if (existing.Status === 'Completed') {
        await conn.rollback();
        conn.release();
        return fail(res, 409, 'You have already completed this course.');
      }

      // Re-activate a previously 'Dropped' enrollment
      statusCode = 200;
      message = 'Re-enrolled in course successfully.';
      await conn.query(
        `UPDATE Enrollment
         SET Status = 'Active', EnrolledAt = CURRENT_TIMESTAMP
         WHERE EnrollmentID = ?`,
        [enrollmentId]
      );
    } else {
      const [result] = await conn.query(
        `INSERT INTO Enrollment (Status, UserID, CourseID)
         VALUES ('Active', ?, ?)`,
        [targetUserId, courseId]
      );
      enrollmentId = result.insertId;
    }

    await conn.commit();
    conn.release();

    const detail = await fetchEnrollmentDetail(enrollmentId);
    return res.status(statusCode).json({
      success: true,
      message,
      enrollment: detail,
    });
  } catch (error) {
    try {
      await conn.rollback();
    } catch (_) {}
    conn.release();
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(res, 409, 'Enrollment already exists for this course.');
    }
    return serverError(res, error, 'enroll in course');
  }
};

// GET /api/enrollments/me
// const toPositiveInt = (value) => {
//   const n = Number(value);
//   return Number.isInteger(n) && n > 0 ? n : null;
// };

// const getUserId = (user) => {
//   if (!user || typeof user !== 'object') return null;
//   return (
//     toPositiveInt(user.UserID) ??
//     toPositiveInt(user.userId) ??
//     toPositiveInt(user.id) ??
//     toPositiveInt(user.sub)
//   );
// };

const getMyEnrollments = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const conditions = ['e.UserID = ?'];
    const params = [userId];

    const statusParam = pickString(req.query, 'status', 'Status');
    if (statusParam) {
      const normalized = VALID_STATUSES.get(statusParam.toLowerCase());
      if (!normalized) {
        return fail(
          res,
          400,
          'Status filter must be Active, Completed, or Dropped.'
        );
      }
      conditions.push('e.Status = ?');
      params.push(normalized);
    }

    const [rows] = await db.query(
      `SELECT e.EnrollmentID,
              e.EnrolledAt,
              e.Status,
              e.UserID,
              e.CourseID,
              c.Title AS CourseTitle,
              c.Description AS CourseDescription,
              c.Thumbnail,
              c.Difficulty,
              c.EstimatedDuration,
              c.IsPublished,
              c.CategoryID,
              cat.Name AS CategoryName
       FROM Enrollment e
       JOIN Course c ON e.CourseID = c.CourseID
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.EnrolledAt DESC, e.EnrollmentID DESC`,
      params
    );

    return res.status(200).json({
      success: true,
      userId,
      count: rows.length,
      enrollments: rows.map((r) => ({
        ...r,
        IsPublished: Boolean(r.IsPublished),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve user enrollments');
  }
};

// GET /api/courses/:courseId/enrollments
const listCourseEnrollments = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourseForEnrollment(res, courseId);
    if (!course) return;

    if (!canManageCourse(req.user, course)) {
      return fail(
        res,
        403,
        'Only the course instructor or an administrator can view course enrollments.'
      );
    }

    const conditions = ['e.CourseID = ?'];
    const params = [courseId];

    const statusParam = pickString(req.query, 'status', 'Status');
    if (statusParam) {
      const normalized = VALID_STATUSES.get(statusParam.toLowerCase());
      if (!normalized) {
        return fail(
          res,
          400,
          'Status filter must be Active, Completed, or Dropped.'
        );
      }
      conditions.push('e.Status = ?');
      params.push(normalized);
    }

    const [rows] = await db.query(
      `SELECT e.EnrollmentID,
              e.EnrolledAt,
              e.Status,
              e.UserID,
              u.FullName AS StudentName,
              u.Email AS StudentEmail,
              e.CourseID
       FROM Enrollment e
       JOIN Users u ON e.UserID = u.UserID
       WHERE ${conditions.join(' AND ')}
       ORDER BY e.EnrolledAt DESC, e.EnrollmentID DESC`,
      params
    );

    return res.status(200).json({
      success: true,
      courseId,
      categoryId: course.CategoryID,
      count: rows.length,
      enrollments: rows,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve course enrollments');
  }
};

// PUT /api/enrollments/:enrollmentId/status  (or PATCH /api/courses/:courseId/enrollments/me/drop)
const updateEnrollmentStatus = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const enrollmentId = toId(req.params.enrollmentId);
    if (!enrollmentId) {
      return fail(res, 400, 'Valid numeric enrollmentId is required.');
    }

    const rawStatus = pickString(req.body, 'Status', 'status');
    const nextStatus = VALID_STATUSES.get(rawStatus.toLowerCase());
    if (!nextStatus) {
      return fail(
        res,
        400,
        'Status must be Active, Completed, or Dropped.'
      );
    }

    const [rows] = await db.query(
      `SELECT e.EnrollmentID,
              e.Status,
              e.UserID,
              e.CourseID,
              c.InstructorID
       FROM Enrollment e
       JOIN Course c ON e.CourseID = c.CourseID
       WHERE e.EnrollmentID = ?`,
      [enrollmentId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Enrollment not found.');
    }

    const existing = rows[0];
    const canManage = canManageCourse(req.user, existing);
    const isOwner = Number(existing.UserID) === actorId;

    // Students can drop their own enrollment; instructors/admins can set any valid status
    if (!canManage) {
      if (!isOwner || nextStatus !== 'Dropped') {
        return fail(
          res,
          403,
          'You are not authorized to set this enrollment status.'
        );
      }
    }

    await db.query(
      'UPDATE Enrollment SET Status = ? WHERE EnrollmentID = ?',
      [nextStatus, enrollmentId]
    );

    const detail = await fetchEnrollmentDetail(enrollmentId);
    return res.status(200).json({
      success: true,
      message: `Enrollment status updated to ${nextStatus}.`,
      enrollment: detail,
    });
  } catch (error) {
    return serverError(res, error, 'update enrollment status');
  }
};

// POST /api/courses/:courseId/enrollments/drop
const dropCourseEnrollment = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourseForEnrollment(res, courseId);
    if (!course) return;

    const canManage = canManageCourse(req.user, course);
    const requestedUserId = toId(req.body?.UserID ?? req.body?.userId);
    const targetUserId = canManage && requestedUserId ? requestedUserId : actorId;

    if (!canManage && requestedUserId && requestedUserId !== actorId) {
      return fail(res, 403, 'You can only drop your own enrollment.');
    }

    const [rows] = await db.query(
      `SELECT EnrollmentID, Status
       FROM Enrollment
       WHERE UserID = ? AND CourseID = ?`,
      [targetUserId, courseId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Enrollment not found for this course.');
    }

    const enrollmentId = rows[0].EnrollmentID;
    await db.query(
      "UPDATE Enrollment SET Status = 'Dropped' WHERE EnrollmentID = ?",
      [enrollmentId]
    );

    const detail = await fetchEnrollmentDetail(enrollmentId);
    return res.status(200).json({
      success: true,
      message: 'Course enrollment dropped.',
      enrollment: detail,
    });
  } catch (error) {
    return serverError(res, error, 'drop course enrollment');
  }
};

module.exports = {
  enrollInCourse,
  getMyEnrollments,
  listCourseEnrollments,
  updateEnrollmentStatus,
  dropCourseEnrollment,
};