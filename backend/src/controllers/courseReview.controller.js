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

const hasKey = (body, ...keys) =>
  keys.some(
    (key) =>
      body &&
      Object.prototype.hasOwnProperty.call(body, key) &&
      body[key] !== undefined
  );

const parseRating = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
};

const loadCourse = async (res, courseId) => {
  const [rows] = await db.query(
    `SELECT CourseID, Title, CategoryID, InstructorID, IsPublished
     FROM Course
     WHERE CourseID = ?`,
    [courseId]
  );
  if (rows.length === 0) {
    fail(res, 404, 'Course not found.');
    return null;
  }
  return rows[0];
};

const hasEnrollmentForReview = async (userId, courseId) => {
  const [rows] = await db.query(
    `SELECT EnrollmentID
     FROM Enrollment
     WHERE UserID = ? AND CourseID = ? AND Status IN ('Active', 'Completed')
     LIMIT 1`,
    [userId, courseId]
  );
  return rows.length > 0;
};

/* ------------------------------ handlers ------------------------------ */

// GET /api/courses/:courseId/reviews
const listCourseReviews = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourse(res, courseId);
    if (!course) return;

    const canManage = canManageCourse(req.user, course);
    if (!course.IsPublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [reviews] = await db.query(
      `SELECT cr.ReviewID,
              cr.Rating,
              cr.Comment,
              cr.CreatedAt,
              cr.UserID,
              u.FullName AS ReviewerName,
              cr.CourseID
       FROM Course_Review cr
       JOIN Users u ON cr.UserID = u.UserID
       WHERE cr.CourseID = ?
       ORDER BY cr.CreatedAt DESC, cr.ReviewID DESC`,
      [courseId]
    );

    const [[stats]] = await db.query(
      `SELECT COUNT(*) AS TotalReviews,
              ROUND(AVG(Rating), 2) AS AverageRating
       FROM Course_Review
       WHERE CourseID = ?`,
      [courseId]
    );

    return res.status(200).json({
      success: true,
      courseId,
      summary: {
        TotalReviews: Number(stats.TotalReviews) || 0,
        AverageRating: stats.AverageRating !== null ? Number(stats.AverageRating) : null,
      },
      reviews: reviews.map((r) => ({
        ...r,
        Rating: Number(r.Rating),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve course reviews');
  }
};

// POST /api/courses/:courseId/reviews
const createOrUpdateCourseReview = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourse(res, courseId);
    if (!course) return;

    const canManage = canManageCourse(req.user, course);
    if (!course.IsPublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    if (!canManage) {
      const enrolled = await hasEnrollmentForReview(userId, courseId);
      if (!enrolled) {
        return fail(
          res,
          403,
          'You must be enrolled in this course to leave a review.'
        );
      }
    }

    const rating = parseRating(req.body.Rating ?? req.body.rating);
    if (!rating) {
      return fail(res, 400, 'Rating must be an integer from 1 to 5.');
    }

    const comment = pickString(req.body, 'Comment', 'comment') || null;

    const [existing] = await db.query(
      'SELECT ReviewID FROM Course_Review WHERE UserID = ? AND CourseID = ? LIMIT 1',
      [userId, courseId]
    );

    let reviewId;
    let statusCode = 201;
    let message = 'Course review submitted successfully.';

    if (existing.length > 0) {
      reviewId = existing[0].ReviewID;
      statusCode = 200;
      message = 'Course review updated successfully.';
      await db.query(
        'UPDATE Course_Review SET Rating = ?, Comment = ? WHERE ReviewID = ?',
        [rating, comment, reviewId]
      );
    } else {
      const [result] = await db.query(
        'INSERT INTO Course_Review (Rating, Comment, UserID, CourseID) VALUES (?, ?, ?, ?)',
        [rating, comment, userId, courseId]
      );
      reviewId = result.insertId;
    }

    const [rows] = await db.query(
      `SELECT cr.ReviewID,
              cr.Rating,
              cr.Comment,
              cr.CreatedAt,
              cr.UserID,
              u.FullName AS ReviewerName,
              cr.CourseID
       FROM Course_Review cr
       JOIN Users u ON cr.UserID = u.UserID
       WHERE cr.ReviewID = ?`,
      [reviewId]
    );

    return res.status(statusCode).json({
      success: true,
      message,
      review: {
        ...rows[0],
        Rating: Number(rows[0].Rating),
      },
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(res, 409, 'You have already reviewed this course.');
    }
    return serverError(res, error, 'save course review');
  }
};

// PUT /api/reviews/:reviewId
const updateReviewById = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const reviewId = toId(req.params.reviewId);
    if (!reviewId) {
      return fail(res, 400, 'Valid numeric reviewId is required.');
    }

    const [rows] = await db.query(
      `SELECT ReviewID, Rating, Comment, CreatedAt, UserID, CourseID
       FROM Course_Review
       WHERE ReviewID = ?`,
      [reviewId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Review not found.');
    }

    const existing = rows[0];
    if (Number(existing.UserID) !== actorId && getRoleName(req.user) !== 'administrator') {
      return fail(res, 403, 'You can only update your own review.');
    }

    let rating = Number(existing.Rating);
    if (hasKey(req.body, 'Rating', 'rating')) {
      const parsed = parseRating(req.body.Rating ?? req.body.rating);
      if (!parsed) {
        return fail(res, 400, 'Rating must be an integer from 1 to 5.');
      }
      rating = parsed;
    }

    const comment = hasKey(req.body, 'Comment', 'comment')
      ? pickString(req.body, 'Comment', 'comment') || null
      : existing.Comment;

    await db.query(
      'UPDATE Course_Review SET Rating = ?, Comment = ? WHERE ReviewID = ?',
      [rating, comment, reviewId]
    );

    const [updated] = await db.query(
      `SELECT cr.ReviewID,
              cr.Rating,
              cr.Comment,
              cr.CreatedAt,
              cr.UserID,
              u.FullName AS ReviewerName,
              cr.CourseID
       FROM Course_Review cr
       JOIN Users u ON cr.UserID = u.UserID
       WHERE cr.ReviewID = ?`,
      [reviewId]
    );

    return res.status(200).json({
      success: true,
      message: 'Review updated successfully.',
      review: {
        ...updated[0],
        Rating: Number(updated[0].Rating),
      },
    });
  } catch (error) {
    return serverError(res, error, 'update review');
  }
};

// DELETE /api/reviews/:reviewId
const deleteReviewById = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const reviewId = toId(req.params.reviewId);
    if (!reviewId) {
      return fail(res, 400, 'Valid numeric reviewId is required.');
    }

    const [rows] = await db.query(
      `SELECT cr.ReviewID, cr.UserID, c.InstructorID
       FROM Course_Review cr
       JOIN Course c ON cr.CourseID = c.CourseID
       WHERE cr.ReviewID = ?`,
      [reviewId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Review not found.');
    }

    const rev = rows[0];
    const isOwner = Number(rev.UserID) === actorId;
    const isAdmin = getRoleName(req.user) === 'administrator';
    const isCourseInstructor = Number(rev.InstructorID) === actorId;

    if (!isOwner && !isAdmin && !isCourseInstructor) {
      return fail(res, 403, 'You are not authorized to delete this review.');
    }

    await db.query('DELETE FROM Course_Review WHERE ReviewID = ?', [reviewId]);

    return res.status(200).json({
      success: true,
      message: 'Review deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete review');
  }
};

module.exports = {
  listCourseReviews,
  createOrUpdateCourseReview,
  updateReviewById,
  deleteReviewById,
};