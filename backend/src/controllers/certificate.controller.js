
const crypto = require("crypto");
const db = require("../config/db");
const { canManageCourse } = require("../middlewares/course.middleware");

/* ============================== HELPERS ============================== */

const fail = (res, status, message, extra = {}) => {
  return res.status(status).json({
    success: false,
    message,
    ...extra,
  });
};

const serverError = (res, error, label) => {
  console.error(`${label} error:`, error);
  return fail(res, 500, `Failed to ${label}.`);
};

const toId = (value) => {
  const number = Number(value);

  return Number.isInteger(number) && number > 0
    ? number
    : null;
};

const getUserId = (user) => {
  return toId(user?.UserID ?? user?.userId ?? user?.id);
};

const buildCertificateCode = (userId, courseId) => {
  const digest = crypto
    .createHash("sha256")
    .update(
      `${userId}:${courseId}:${process.env.CERT_SECRET || "lms-cert-salt"}`
    )
    .digest("hex")
    .slice(0, 10)
    .toUpperCase();

  return `CERT-C${courseId}-U${userId}-${digest}`;
};

/* ============================== COURSE DATA ============================== */

const loadCourseWithCategory = async (res, courseId) => {
  const [rows] = await db.query(
    `SELECT
        c.CourseID,
        c.Title AS CourseTitle,
        c.Difficulty,
        c.EstimatedDuration,
        c.IsPublished,
        c.CategoryID,
        cat.Name AS CategoryName,
        c.InstructorID,
        inst.FullName AS InstructorName
     FROM Course c
     JOIN Category cat
       ON c.CategoryID = cat.CategoryID
     LEFT JOIN Users inst
       ON c.InstructorID = inst.UserID
     WHERE c.CourseID = ?`,
    [courseId]
  );

  if (rows.length === 0) {
    fail(res, 404, "Course not found.");
    return null;
  }

  return rows[0];
};

/* ============================== COMPLETION METRICS ============================== */

const getCompletionMetrics = async (userId, courseId) => {
  const [[enrollment]] = await db.query(
    `SELECT
        EnrollmentID,
        CourseID,
        UserID,
        Status,
        EnrolledAt
     FROM Enrollment
     WHERE UserID = ? AND CourseID = ?`,
    [userId, courseId]
  );

  const [[counts]] = await db.query(
    `SELECT
        COUNT(l.LessonID) AS TotalLessons,
        COALESCE(
          SUM(
            CASE
              WHEN lp.IsCompleted = TRUE THEN 1
              ELSE 0
            END
          ),
          0
        ) AS CompletedLessons,
        MAX(lp.CompletedAt) AS LastCompletedAt
     FROM Lesson l
     JOIN Module m
       ON l.ModuleID = m.ModuleID
     LEFT JOIN Lesson_Progress lp
       ON lp.LessonID = l.LessonID
       AND lp.UserID = ?
     WHERE m.CourseID = ?`,
    [userId, courseId]
  );

  const totalLessons = Number(counts.TotalLessons) || 0;
  const completedLessons = Number(counts.CompletedLessons) || 0;

  const completionPercentage =
    totalLessons > 0
      ? Number(
          ((completedLessons / totalLessons) * 100).toFixed(2)
        )
      : 0;

  const allLessonsDone =
    totalLessons > 0 && completedLessons >= totalLessons;

  const isCompleted =
    allLessonsDone ||
    (enrollment && enrollment.Status === "Completed");

  return {
    enrollment: enrollment || null,
    totalLessons,
    completedLessons,
    completionPercentage,
    isCompleted,
  };
};

/* ============================== ISSUE OR GET CERTIFICATE ============================== */

// POST /api/courses/:courseId/certificates
const issueOrGetCourseCertificate = async (req, res) => {
  let conn;

  try {
    const actorId = getUserId(req.user);

    if (!actorId) {
      return fail(res, 401, "Authenticated user ID is missing.");
    }

    const courseId = req.courseId ?? toId(req.params.courseId);

    if (!courseId) {
      return fail(res, 400, "Valid numeric courseId is required.");
    }

    conn = await db.getConnection();

    const course = await loadCourseWithCategory(res, courseId);

    if (!course) {
      return;
    }

    const canManage = canManageCourse(req.user, course);

    if (!course.IsPublished && !canManage) {
      return fail(res, 403, "This course is not published yet.");
    }

    const requestedUserId = toId(
      req.body?.UserID ??
        req.body?.userId ??
        req.query?.userId ??
        req.query?.UserID
    );

    const targetUserId =
      canManage && requestedUserId
        ? requestedUserId
        : actorId;

    if (!canManage && requestedUserId && requestedUserId !== actorId) {
      return fail(
        res,
        403,
        "You can only generate or view your own certificate."
      );
    }

    const [users] = await conn.query(
      `SELECT UserID, FullName, Email
       FROM Users
       WHERE UserID = ?`,
      [targetUserId]
    );

    if (users.length === 0) {
      return fail(res, 404, "Learner user not found.");
    }

    const learner = users[0];

    const metrics = await getCompletionMetrics(targetUserId, courseId);

    if (!metrics.enrollment) {
      return fail(
        res,
        403,
        "You must be enrolled in this course to earn a certificate."
      );
    }

    if (metrics.enrollment.Status === "Dropped") {
      return fail(
        res,
        403,
        "Dropped enrollments are not eligible for a certificate."
      );
    }

    if (!metrics.isCompleted) {
      return fail(res, 400, "Course is not yet completed.", {
        completionPercentage: metrics.completionPercentage,
        completedLessons: metrics.completedLessons,
        totalLessons: metrics.totalLessons,
      });
    }

    await conn.beginTransaction();

    if (metrics.enrollment.Status !== "Completed") {
      await conn.query(
        `UPDATE Enrollment
         SET Status = 'Completed'
         WHERE EnrollmentID = ?`,
        [metrics.enrollment.EnrollmentID]
      );
    }

    const [existingCerts] = await conn.query(
      `SELECT
          CertificateID,
          CertificateCode,
          IssuedAt,
          UserID,
          CourseID
       FROM Certificate
       WHERE UserID = ? AND CourseID = ?
       LIMIT 1`,
      [targetUserId, courseId]
    );

    let certRow = existingCerts[0];

    if (!certRow) {
      const code = buildCertificateCode(targetUserId, courseId);

      const [insertResult] = await conn.query(
        `INSERT INTO Certificate
          (CertificateCode, UserID, CourseID)
         VALUES (?, ?, ?)`,
        [code, targetUserId, courseId]
      );

      const [createdRows] = await conn.query(
        `SELECT
            CertificateID,
            CertificateCode,
            IssuedAt,
            UserID,
            CourseID
         FROM Certificate
         WHERE CertificateID = ?`,
        [insertResult.insertId]
      );

      certRow = createdRows[0];
    }

    await conn.commit();

    return res.status(200).json({
      success: true,
      message: "Course completion certificate is ready.",
      certificate: {
        CertificateID: certRow.CertificateID,
        CertificateCode: certRow.CertificateCode,
        IssuedAt: certRow.IssuedAt,
        UserID: certRow.UserID,
        CourseID: certRow.CourseID,
        completionPercentage:
          metrics.totalLessons > 0
            ? metrics.completionPercentage
            : 100,
        completedLessons: metrics.completedLessons,
        totalLessons: metrics.totalLessons,
        recipient: {
          UserID: learner.UserID,
          FullName: learner.FullName,
          Email: learner.Email,
        },
        course: {
          CourseID: course.CourseID,
          Title: course.CourseTitle,
          Difficulty: course.Difficulty,
          EstimatedDuration: course.EstimatedDuration,
          CategoryID: course.CategoryID,
          CategoryName: course.CategoryName,
          InstructorID: course.InstructorID,
          InstructorName: course.InstructorName || null,
        },
      },
    });
  } catch (error) {
    if (conn) {
      try {
        await conn.rollback();
      } catch (_) {}
    }

    return serverError(res, error, "generate course certificate");
  } finally {
    if (conn) {
      conn.release();
    }
  }
};

/* ============================== GET MY CERTIFICATES ============================== */

// GET /api/certificates/me
const getMyCertificates = async (req, res) => {
  try {
    const userId = getUserId(req.user);

    if (!userId) {
      return fail(res, 401, "Authenticated user ID is missing.");
    }

    const [rows] = await db.query(
      `SELECT
          cert.CertificateID,
          cert.CertificateCode,
          cert.IssuedAt,
          cert.UserID,
          cert.CourseID,
          u.FullName AS RecipientName,
          c.Title AS CourseTitle,
          c.Difficulty,
          c.EstimatedDuration,
          c.CategoryID,
          cat.Name AS CategoryName,
          c.InstructorID,
          inst.FullName AS InstructorName
       FROM Certificate cert
       JOIN Users u
         ON cert.UserID = u.UserID
       JOIN Course c
         ON cert.CourseID = c.CourseID
       JOIN Category cat
         ON c.CategoryID = cat.CategoryID
       LEFT JOIN Users inst
         ON c.InstructorID = inst.UserID
       WHERE cert.UserID = ?
       ORDER BY cert.IssuedAt DESC`,
      [userId]
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      certificates: rows,
    });
  } catch (error) {
    return serverError(res, error, "retrieve certificates");
  }
};

/* ============================== VERIFY CERTIFICATE ============================== */

// GET /api/certificates/verify/:certificateCode
const verifyCertificateCode = async (req, res) => {
  try {
    const code = String(req.params.certificateCode || "")
      .trim()
      .toUpperCase();

    if (!code) {
      return fail(res, 400, "Certificate code is required.");
    }

    const [rows] = await db.query(
      `SELECT
          cert.CertificateID,
          cert.CertificateCode,
          cert.IssuedAt,
          cert.UserID,
          u.FullName AS RecipientName,
          cert.CourseID,
          c.Title AS CourseTitle,
          c.CategoryID,
          cat.Name AS CategoryName
       FROM Certificate cert
       JOIN Users u
         ON cert.UserID = u.UserID
       JOIN Course c
         ON cert.CourseID = c.CourseID
       JOIN Category cat
         ON c.CategoryID = cat.CategoryID
       WHERE cert.CertificateCode = ?
       LIMIT 1`,
      [code]
    );

    if (rows.length === 0) {
      return res.status(200).json({
        success: true,
        valid: false,
        message: "Certificate code not found.",
      });
    }

    const cert = rows[0];

    return res.status(200).json({
      success: true,
      valid: true,
      certificate: {
        CertificateID: cert.CertificateID,
        CertificateCode: cert.CertificateCode,
        IssuedAt: cert.IssuedAt,
        UserID: cert.UserID,
        RecipientName: cert.RecipientName,
        CourseID: cert.CourseID,
        CourseTitle: cert.CourseTitle,
        CategoryID: cert.CategoryID,
        CategoryName: cert.CategoryName,
      },
    });
  } catch (error) {
    return serverError(res, error, "verify certificate");
  }
};

/* ============================== EXPORTS ============================== */

module.exports = {
  issueOrGetCourseCertificate,
  getMyCertificates,
  verifyCertificateCode,
};
