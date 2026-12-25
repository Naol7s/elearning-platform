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

const getRoleName = (user) =>
  String(user?.RoleName ?? user?.roleName ?? user?.role ?? '')
    .trim()
    .toLowerCase();

const pickString = (body, ...keys) => {
  for (const key of keys) {
    if (typeof body?.[key] === 'string') return body[key].trim();
  }
  return '';
};

const VALID_REPORT_STATUSES = new Map([
  ['open', 'Open'],
  ['reviewed', 'Reviewed'],
  ['dismissed', 'Dismissed'],
]);

const loadLessonWithCourse = async (res, lessonId) => {
  const [rows] = await db.query(
    `SELECT l.LessonID,
            l.Title AS LessonTitle,
            l.ModuleID,
            m.CourseID,
            c.Title AS CourseTitle,
            c.InstructorID,
            c.IsPublished
     FROM Lesson l
     JOIN Module m ON l.ModuleID = m.ModuleID
     JOIN Course c ON m.CourseID = c.CourseID
     WHERE l.LessonID = ?`,
    [lessonId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Lesson not found.');
    return null;
  }
  return rows[0];
};

/* ------------------------------ handlers ------------------------------ */

// POST /api/lessons/:lessonId/reports  (or POST /api/reports with LessonID in body)
const createReport = async (req, res) => {
  try {
    const reporterId = getUserId(req.user);
    if (!reporterId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const lessonId = toId(
      req.params.lessonId ?? req.body?.LessonID ?? req.body?.lessonId
    );
    if (!lessonId) {
      return fail(res, 400, 'Valid numeric LessonID is required.');
    }

    const reason = pickString(
      req.body,
      'Reason',
      'reason',
      'Description',
      'description'
    );
    if (!reason) {
      return fail(res, 400, 'Reason is required to report lesson content.');
    }

    const lesson = await loadLessonWithCourse(res, lessonId);
    if (!lesson) return;

    const canManage = canManageCourse(req.user, lesson);
    if (!lesson.IsPublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [result] = await db.query(
      `INSERT INTO Reported_Content (Reason, Status, ReportedBy, LessonID)
       VALUES (?, 'Open', ?, ?)`,
      [reason, reporterId, lessonId]
    );

    const [rows] = await db.query(
      `SELECT rc.ReportID,
              rc.Reason,
              rc.Status,
              rc.ReportedAt,
              rc.ReportedBy,
              u.FullName AS ReporterName,
              rc.LessonID,
              l.Title AS LessonTitle,
              m.CourseID,
              c.Title AS CourseTitle
       FROM Reported_Content rc
       JOIN Users u ON rc.ReportedBy = u.UserID
       JOIN Lesson l ON rc.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE rc.ReportID = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Content report submitted.',
      report: rows[0],
    });
  } catch (error) {
    return serverError(res, error, 'submit content report');
  }
};

// GET /api/reports
// Admin sees all reports; Instructor sees reports for their own courses; Student sees own reports
const listReports = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const role = getRoleName(req.user);
    const conditions = [];
    const params = [];

    const statusParam = pickString(req.query, 'status', 'Status');
    if (statusParam) {
      const normalizedStatus = VALID_REPORT_STATUSES.get(
        statusParam.toLowerCase()
      );
      if (!normalizedStatus) {
        return fail(
          res,
          400,
          'Status filter must be Open, Reviewed, or Dismissed.'
        );
      }
      conditions.push('rc.Status = ?');
      params.push(normalizedStatus);
    }

    if (role === 'administrator') {
      // No extra row restriction
    } else if (role === 'instructor') {
      conditions.push('c.InstructorID = ?');
      params.push(actorId);
    } else {
      conditions.push('rc.ReportedBy = ?');
      params.push(actorId);
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [reports] = await db.query(
      `SELECT rc.ReportID,
              rc.Reason,
              rc.Status,
              rc.ReportedAt,
              rc.ReportedBy,
              u.FullName AS ReporterName,
              rc.LessonID,
              l.Title AS LessonTitle,
              m.CourseID,
              c.Title AS CourseTitle,
              c.InstructorID
       FROM Reported_Content rc
       JOIN Users u ON rc.ReportedBy = u.UserID
       JOIN Lesson l ON rc.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       ${whereSql}
       ORDER BY
         CASE rc.Status WHEN 'Open' THEN 0 ELSE 1 END,
         rc.ReportedAt DESC,
         rc.ReportID DESC`,
      params
    );

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve content reports');
  }
};

// GET /api/reports/:reportId
const getReportById = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const reportId = toId(req.params.reportId);
    if (!reportId) {
      return fail(res, 400, 'Valid numeric reportId is required.');
    }

    const [rows] = await db.query(
      `SELECT rc.ReportID,
              rc.Reason,
              rc.Status,
              rc.ReportedAt,
              rc.ReportedBy,
              u.FullName AS ReporterName,
              rc.LessonID,
              l.Title AS LessonTitle,
              m.CourseID,
              c.Title AS CourseTitle,
              c.InstructorID
       FROM Reported_Content rc
       JOIN Users u ON rc.ReportedBy = u.UserID
       JOIN Lesson l ON rc.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE rc.ReportID = ?`,
      [reportId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Report not found.');
    }

    const report = rows[0];
    const isReporter = Number(report.ReportedBy) === actorId;
    const canManage = canManageCourse(req.user, report);

    if (!isReporter && !canManage) {
      return fail(res, 403, 'You are not authorized to view this report.');
    }

    return res.status(200).json({
      success: true,
      report,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve report');
  }
};

// PUT /api/reports/:reportId/status
const updateReportStatus = async (req, res) => {
  try {
    const reportId = toId(req.params.reportId);
    if (!reportId) {
      return fail(res, 400, 'Valid numeric reportId is required.');
    }

    const rawStatus = pickString(req.body, 'Status', 'status');
    const nextStatus = VALID_REPORT_STATUSES.get(rawStatus.toLowerCase());
    if (!nextStatus) {
      return fail(
        res,
        400,
        'Status must be Open, Reviewed, or Dismissed.'
      );
    }

    const [rows] = await db.query(
      `SELECT rc.ReportID, rc.LessonID, c.InstructorID
       FROM Reported_Content rc
       JOIN Lesson l ON rc.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE rc.ReportID = ?`,
      [reportId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Report not found.');
    }

    if (!canManageCourse(req.user, rows[0])) {
      return fail(
        res,
        403,
        'You can only update report statuses for your own courses.'
      );
    }

    await db.query(
      'UPDATE Reported_Content SET Status = ? WHERE ReportID = ?',
      [nextStatus, reportId]
    );

    const [updated] = await db.query(
      `SELECT rc.ReportID,
              rc.Reason,
              rc.Status,
              rc.ReportedAt,
              rc.ReportedBy,
              u.FullName AS ReporterName,
              rc.LessonID,
              l.Title AS LessonTitle,
              m.CourseID,
              c.Title AS CourseTitle
       FROM Reported_Content rc
       JOIN Users u ON rc.ReportedBy = u.UserID
       JOIN Lesson l ON rc.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE rc.ReportID = ?`,
      [reportId]
    );

    return res.status(200).json({
      success: true,
      message: `Report status updated to ${nextStatus}.`,
      report: updated[0],
    });
  } catch (error) {
    return serverError(res, error, 'update report status');
  }
};

// DELETE /api/reports/:reportId
const deleteReport = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const reportId = toId(req.params.reportId);
    if (!reportId) {
      return fail(res, 400, 'Valid numeric reportId is required.');
    }

    const [rows] = await db.query(
      `SELECT rc.ReportID, rc.ReportedBy, c.InstructorID
       FROM Reported_Content rc
       JOIN Lesson l ON rc.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE rc.ReportID = ?`,
      [reportId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Report not found.');
    }

    const report = rows[0];
    const isReporter = Number(report.ReportedBy) === actorId;
    const canManage = canManageCourse(req.user, report);

    if (!isReporter && !canManage) {
      return fail(res, 403, 'You are not authorized to delete this report.');
    }

    await db.query('DELETE FROM Reported_Content WHERE ReportID = ?', [reportId]);

    return res.status(200).json({
      success: true,
      message: 'Report deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete report');
  }
};

module.exports = {
  createReport,
  listReports,
  getReportById,
  updateReportStatus,
  deleteReport,
};