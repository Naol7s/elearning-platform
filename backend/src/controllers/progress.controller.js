const db = require('../config/db');
const { canManageCourse } = require('../middlewares/course.middleware');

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

const pickBoolean = (body, ...keys) => {
  for (const key of keys) {
    if (body && Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) {
      return Boolean(body[key]);
    }
  }
  return null;
};

const loadLessonContext = async (
  res,
  lessonId,
  { expectedCourseId = null, expectedModuleId = null } = {}
) => {
  const [rows] = await db.query(
    `SELECT l.LessonID,
            l.Title AS LessonTitle,
            l.OrderNo AS LessonOrderNo,
            l.ModuleID,
            m.Title AS ModuleTitle,
            m.OrderNo AS ModuleOrderNo,
            m.CourseID,
            c.Title AS CourseTitle,
            c.CategoryID,
            cat.Name AS CategoryName,
            c.InstructorID,
            c.IsPublished AS CoursePublished
     FROM Lesson l
     JOIN Module m ON l.ModuleID = m.ModuleID
     JOIN Course c ON m.CourseID = c.CourseID
     JOIN Category cat ON c.CategoryID = cat.CategoryID
     WHERE l.LessonID = ?`,
    [lessonId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Lesson not found.');
    return null;
  }

  const item = rows[0];
  if (expectedCourseId && item.CourseID !== expectedCourseId) {
    fail(res, 404, 'Lesson does not belong to the specified course.');
    return null;
  }
  if (expectedModuleId && item.ModuleID !== expectedModuleId) {
    fail(res, 404, 'Lesson does not belong to the specified module.');
    return null;
  }

  return item;
};

const loadCourseContext = async (res, courseId) => {
  const [rows] = await db.query(
    `SELECT c.CourseID,
            c.Title AS CourseTitle,
            c.CategoryID,
            cat.Name AS CategoryName,
            c.InstructorID,
            c.IsPublished AS CoursePublished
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

const getEnrollmentRecord = async (userId, courseId) => {
  const [rows] = await db.query(
    `SELECT EnrollmentID, CourseID, UserID, Status, EnrolledAt
     FROM Enrollment
     WHERE UserID = ? AND CourseID = ?`,
    [userId, courseId]
  );
  return rows[0] || null;
};

const recalculateCourseCompletion = async (userId, courseId) => {
  const [[totals]] = await db.query(
    `SELECT COUNT(l.LessonID) AS TotalLessons,
            COALESCE(SUM(CASE WHEN lp.IsCompleted = TRUE THEN 1 ELSE 0 END), 0) AS CompletedLessons
     FROM Lesson l
     JOIN Module m ON l.ModuleID = m.ModuleID
     LEFT JOIN Lesson_Progress lp
       ON lp.LessonID = l.LessonID AND lp.UserID = ?
     WHERE m.CourseID = ?`,
    [userId, courseId]
  );

  const totalLessons = Number(totals.TotalLessons) || 0;
  const completedLessons = Number(totals.CompletedLessons) || 0;
  const completionPercentage =
    totalLessons > 0
      ? Number(((completedLessons / totalLessons) * 100).toFixed(2))
      : 0;

  const enrollment = await getEnrollmentRecord(userId, courseId);
  let enrollmentStatus = enrollment ? enrollment.Status : null;

  if (enrollment && enrollment.Status !== 'Dropped') {
    if (totalLessons > 0 && completedLessons === totalLessons) {
      await db.query(
        "UPDATE Enrollment SET Status = 'Completed' WHERE EnrollmentID = ?",
        [enrollment.EnrollmentID]
      );
      enrollmentStatus = 'Completed';
    } else if (enrollment.Status === 'Completed') {
      await db.query(
        "UPDATE Enrollment SET Status = 'Active' WHERE EnrollmentID = ?",
        [enrollment.EnrollmentID]
      );
      enrollmentStatus = 'Active';
    }
  }

  return {
    totalLessons,
    completedLessons,
    completionPercentage,
    enrollmentStatus,
  };
};

/* ------------------------------ handlers ------------------------------ */

// POST /api/lessons/:lessonId/progress/visit  (or nested under course/module/lesson)
const recordLessonVisit = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const lessonId = toId(req.params.lessonId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;

    if (!lessonId) {
      return fail(res, 400, 'Valid numeric lessonId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }
    if (req.params.moduleId !== undefined && !paramModuleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }

    const hierarchy = await loadLessonContext(res, lessonId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
    });
    if (!hierarchy) return;

    const canManage = canManageCourse(req.user, hierarchy);
    if (!hierarchy.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    if (!canManage) {
      const enrollment = await getEnrollmentRecord(userId, hierarchy.CourseID);
      if (!enrollment || enrollment.Status === 'Dropped') {
        return fail(
          res,
          403,
          'You must have an active enrollment in this course to track lesson progress.'
        );
      }
    }

    await db.query(
      `INSERT INTO Lesson_Progress (LessonID, UserID, IsCompleted, LastVisitedAt)
       VALUES (?, ?, FALSE, CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE LastVisitedAt = CURRENT_TIMESTAMP`,
      [lessonId, userId]
    );

    const [rows] = await db.query(
      `SELECT lp.ProgressID,
              lp.LessonID,
              lp.UserID,
              lp.IsCompleted,
              lp.CompletedAt,
              lp.LastVisitedAt,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Lesson_Progress lp
       JOIN Lesson l ON lp.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE lp.LessonID = ? AND lp.UserID = ?`,
      [lessonId, userId]
    );

    return res.status(200).json({
      success: true,
      message: 'Lesson visit recorded.',
      progress: {
        ...rows[0],
        IsCompleted: Boolean(rows[0].IsCompleted),
      },
    });
  } catch (error) {
    return serverError(res, error, 'record lesson visit');
  }
};

// PUT /api/lessons/:lessonId/progress  (sets IsCompleted true/false, defaults to true)
const updateLessonCompletion = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const lessonId = toId(req.params.lessonId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;

    if (!lessonId) {
      return fail(res, 400, 'Valid numeric lessonId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }
    if (req.params.moduleId !== undefined && !paramModuleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }

    const hierarchy = await loadLessonContext(res, lessonId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
    });
    if (!hierarchy) return;

    const canManage = canManageCourse(req.user, hierarchy);
    if (!hierarchy.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    if (!canManage) {
      const enrollment = await getEnrollmentRecord(userId, hierarchy.CourseID);
      if (!enrollment || enrollment.Status === 'Dropped') {
        return fail(
          res,
          403,
          'You must have an active enrollment in this course to update lesson progress.'
        );
      }
    }

    const requestedCompleted = pickBoolean(
      req.body,
      'IsCompleted',
      'isCompleted',
      'Completed',
      'completed'
    );
    const isCompleted = requestedCompleted !== null ? requestedCompleted : true;

    await db.query(
      `INSERT INTO Lesson_Progress (LessonID, UserID, IsCompleted, CompletedAt, LastVisitedAt)
       VALUES (?, ?, ?, IF(?, CURRENT_TIMESTAMP, NULL), CURRENT_TIMESTAMP)
       ON DUPLICATE KEY UPDATE
         IsCompleted = VALUES(IsCompleted),
         CompletedAt = IF(VALUES(IsCompleted), COALESCE(CompletedAt, CURRENT_TIMESTAMP), NULL),
         LastVisitedAt = CURRENT_TIMESTAMP`,
      [lessonId, userId, isCompleted, isCompleted]
    );

    const courseSummary = await recalculateCourseCompletion(
      userId,
      hierarchy.CourseID
    );

    const [rows] = await db.query(
      `SELECT lp.ProgressID,
              lp.LessonID,
              lp.UserID,
              lp.IsCompleted,
              lp.CompletedAt,
              lp.LastVisitedAt,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Lesson_Progress lp
       JOIN Lesson l ON lp.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE lp.LessonID = ? AND lp.UserID = ?`,
      [lessonId, userId]
    );

    return res.status(200).json({
      success: true,
      message: isCompleted
        ? 'Lesson marked as completed.'
        : 'Lesson marked as incomplete.',
      progress: {
        ...rows[0],
        IsCompleted: Boolean(rows[0].IsCompleted),
      },
      courseProgress: courseSummary,
    });
  } catch (error) {
    return serverError(res, error, 'update lesson completion');
  }
};

// GET /api/courses/:courseId/progress
const getCourseProgress = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourseContext(res, courseId);
    if (!course) return;

    const canManage = canManageCourse(req.user, course);
    if (!course.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const requestedUserId = toId(req.query.userId ?? req.query.UserID);
    const targetUserId = canManage && requestedUserId ? requestedUserId : actorId;

    if (!canManage && requestedUserId && requestedUserId !== actorId) {
      return fail(res, 403, 'You can only view your own course progress.');
    }

    const enrollment = await getEnrollmentRecord(targetUserId, courseId);
    if (!canManage && !enrollment) {
      return fail(res, 403, 'You are not enrolled in this course.');
    }

    const [lessons] = await db.query(
      `SELECT l.LessonID,
              l.Title AS LessonTitle,
              l.OrderNo AS LessonOrderNo,
              l.ModuleID,
              m.Title AS ModuleTitle,
              m.OrderNo AS ModuleOrderNo,
              COALESCE(lp.IsCompleted, FALSE) AS IsCompleted,
              lp.CompletedAt,
              lp.LastVisitedAt
       FROM Lesson l
       JOIN Module m ON l.ModuleID = m.ModuleID
       LEFT JOIN Lesson_Progress lp
         ON lp.LessonID = l.LessonID AND lp.UserID = ?
       WHERE m.CourseID = ?
       ORDER BY m.OrderNo ASC, m.ModuleID ASC, l.OrderNo ASC, l.LessonID ASC`,
      [targetUserId, courseId]
    );

    const totalLessons = lessons.length;
    const completedLessons = lessons.filter((l) => Boolean(l.IsCompleted)).length;
    const completionPercentage =
      totalLessons > 0
        ? Number(((completedLessons / totalLessons) * 100).toFixed(2))
        : 0;

    // Group breakdown by module
    const moduleMap = new Map();
    for (const row of lessons) {
      if (!moduleMap.has(row.ModuleID)) {
        moduleMap.set(row.ModuleID, {
          ModuleID: row.ModuleID,
          ModuleTitle: row.ModuleTitle,
          OrderNo: row.ModuleOrderNo,
          TotalLessons: 0,
          CompletedLessons: 0,
          CompletionPercentage: 0,
        });
      }
      const modStat = moduleMap.get(row.ModuleID);
      modStat.TotalLessons += 1;
      if (Boolean(row.IsCompleted)) {
        modStat.CompletedLessons += 1;
      }
    }

    const modules = [...moduleMap.values()].map((modStat) => ({
      ...modStat,
      CompletionPercentage:
        modStat.TotalLessons > 0
          ? Number(
              ((modStat.CompletedLessons / modStat.TotalLessons) * 100).toFixed(2)
            )
          : 0,
    }));

    return res.status(200).json({
      success: true,
      courseId,
      categoryId: course.CategoryID,
      userId: targetUserId,
      enrollment: enrollment
        ? {
            EnrollmentID: enrollment.EnrollmentID,
            Status: enrollment.Status,
            EnrolledAt: enrollment.EnrolledAt,
          }
        : null,
      summary: {
        TotalLessons: totalLessons,
        CompletedLessons: completedLessons,
        CompletionPercentage: completionPercentage,
      },
      modules,
      lessons: lessons.map((l) => ({
        ...l,
        CourseID: courseId,
        CategoryID: course.CategoryID,
        IsCompleted: Boolean(l.IsCompleted),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve course progress');
  }
};

// GET /api/progress/me
const getMyOverallProgress = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const [courses] = await db.query(
      `SELECT e.EnrollmentID,
              e.Status AS EnrollmentStatus,
              e.EnrolledAt,
              c.CourseID,
              c.Title AS CourseTitle,
              c.CategoryID,
              cat.Name AS CategoryName,
              COUNT(DISTINCT l.LessonID) AS TotalLessons,
              COUNT(DISTINCT CASE WHEN lp.IsCompleted = TRUE THEN l.LessonID END) AS CompletedLessons,
              MAX(lp.LastVisitedAt) AS LastVisitedAt
       FROM Enrollment e
       JOIN Course c ON e.CourseID = c.CourseID
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       LEFT JOIN Module m ON m.CourseID = c.CourseID
       LEFT JOIN Lesson l ON l.ModuleID = m.ModuleID
       LEFT JOIN Lesson_Progress lp
         ON lp.LessonID = l.LessonID AND lp.UserID = e.UserID
       WHERE e.UserID = ?
       GROUP BY e.EnrollmentID, e.Status, e.EnrolledAt, c.CourseID, c.Title,
                c.CategoryID, cat.Name
       ORDER BY e.EnrollmentID DESC`,
      [userId]
    );

    const formatted = courses.map((row) => {
      const total = Number(row.TotalLessons) || 0;
      const completed = Number(row.CompletedLessons) || 0;
      const percentage =
        total > 0 ? Number(((completed / total) * 100).toFixed(2)) : 0;

      return {
        EnrollmentID: row.EnrollmentID,
        EnrollmentStatus: row.EnrollmentStatus,
        EnrolledAt: row.EnrolledAt,
        CourseID: row.CourseID,
        CourseTitle: row.CourseTitle,
        CategoryID: row.CategoryID,
        CategoryName: row.CategoryName,
        TotalLessons: total,
        CompletedLessons: completed,
        CompletionPercentage: percentage,
        LastVisitedAt: row.LastVisitedAt,
      };
    });

    return res.status(200).json({
      success: true,
      userId,
      count: formatted.length,
      courses: formatted,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve user progress');
  }
};

module.exports = {
  recordLessonVisit,
  updateLessonCompletion,
  getCourseProgress,
  getMyOverallProgress,
};