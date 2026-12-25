const db = require('../config/db');
const { canManageCourse } = require('../middlewares/course.middleware');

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

const DIFFICULTIES = new Map([
  ['beginner', 'Beginner'],
  ['intermediate', 'Intermediate'],
  ['advanced', 'Advanced'],
]);

const normalizeDifficulty = (value, fallback = 'Beginner') => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return fallback;
  }
  return DIFFICULTIES.get(String(value).trim().toLowerCase()) || null;
};

const parseDuration = (value, fallback = null) => {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : NaN;
};

const formatCourse = (row) => ({
  CourseID: row.CourseID,
  Title: row.Title,
  Description: row.Description,
  Thumbnail: row.Thumbnail,
  Objectives: row.Objectives,
  Difficulty: row.Difficulty,
  EstimatedDuration:
    row.EstimatedDuration !== null && row.EstimatedDuration !== undefined
      ? Number(row.EstimatedDuration)
      : null,
  IsPublished: Boolean(row.IsPublished),
  IsFeatured: Boolean(row.IsFeatured),
  CreatedAt: row.CreatedAt,
  CategoryID: row.CategoryID,
  ...(row.CategoryName ? { CategoryName: row.CategoryName } : {}),
  InstructorID: row.InstructorID,
  ...(row.InstructorName ? { InstructorName: row.InstructorName } : {}),
});

// GET /api/courses
const listCourses = async (req, res) => {
  try {
    const conditions = [];
    const params = [];

    const role = getRoleName(req.user);
    const actorId = getUserId(req.user);

    const categoryId = toId(req.query.categoryId ?? req.query.CategoryID);
    if (categoryId) {
      conditions.push('c.CategoryID = ?');
      params.push(categoryId);
    }

    const difficulty = normalizeDifficulty(
      req.query.difficulty ?? req.query.Difficulty,
      null
    );
    if (req.query.difficulty || req.query.Difficulty) {
      if (!difficulty) {
        return fail(
          res,
          400,
          'Difficulty must be Beginner, Intermediate, or Advanced.'
        );
      }
      conditions.push('c.Difficulty = ?');
      params.push(difficulty);
    }

    if (req.query.featured !== undefined) {
      const wantFeatured =
        String(req.query.featured).toLowerCase() === 'true' ||
        String(req.query.featured) === '1';
      if (wantFeatured) {
        conditions.push('c.IsFeatured = TRUE');
      }
    }

    const searchQuery = pickString(req.query, 'q', 'search');
    if (searchQuery) {
      conditions.push(
        '(MATCH(c.Title, c.Description) AGAINST (? IN NATURAL LANGUAGE MODE) OR c.Title LIKE ? OR c.Description LIKE ?)'
      );
      params.push(searchQuery, `%${searchQuery}%`, `%${searchQuery}%`);
    }

    if (role === 'administrator') {
      // Unfiltered visibility
    } else if (role === 'instructor' && actorId) {
      conditions.push('(c.IsPublished = TRUE OR c.InstructorID = ?)');
      params.push(actorId);
    } else {
      conditions.push('c.IsPublished = TRUE');
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const [rows] = await db.query(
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
              c.InstructorID,
              inst.FullName AS InstructorName
       FROM Course c
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       LEFT JOIN Users inst ON c.InstructorID = inst.UserID
       ${whereSql}
       ORDER BY c.CreatedAt DESC, c.CourseID DESC`,
      params
    );

    return res.status(200).json({
      success: true,
      count: rows.length,
      courses: rows.map(formatCourse),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve courses');
  }
};

// GET /api/courses/:courseId
const getCourseById = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [rows] = await db.query(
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
              c.InstructorID,
              inst.FullName AS InstructorName
       FROM Course c
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       LEFT JOIN Users inst ON c.InstructorID = inst.UserID
       WHERE c.CourseID = ?`,
      [courseId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Course not found.');
    }

    const course = rows[0];
    if (!course.IsPublished && !canManageCourse(req.user, course)) {
      return fail(res, 403, 'This course is not published yet.');
    }

    return res.status(200).json({
      success: true,
      course: formatCourse(course),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve course');
  }
};

// POST /api/courses
const createCourse = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const title = pickString(req.body, 'Title', 'title');
    if (!title) {
      return fail(res, 400, 'Course Title is required.');
    }

    const categoryId = toId(req.body.CategoryID ?? req.body.categoryId);
    if (!categoryId) {
      return fail(res, 400, 'Valid numeric CategoryID is required.');
    }

    const [cats] = await db.query(
      'SELECT CategoryID FROM Category WHERE CategoryID = ?',
      [categoryId]
    );
    if (cats.length === 0) {
      return fail(res, 404, 'Category not found.');
    }

    const difficulty = normalizeDifficulty(
      req.body.Difficulty ?? req.body.difficulty,
      'Beginner'
    );
    if (!difficulty) {
      return fail(
        res,
        400,
        'Difficulty must be Beginner, Intermediate, or Advanced.'
      );
    }

    const estimatedDuration = parseDuration(
      req.body.EstimatedDuration ?? req.body.estimatedDuration,
      null
    );
    if (Number.isNaN(estimatedDuration)) {
      return fail(
        res,
        400,
        'EstimatedDuration must be a positive integer or null.'
      );
    }

    let instructorId = actorId;
    if (
      getRoleName(req.user) === 'administrator' &&
      hasKey(req.body, 'InstructorID', 'instructorId')
    ) {
      const candidateInstructor = toId(
        req.body.InstructorID ?? req.body.instructorId
      );
      if (!candidateInstructor) {
        return fail(res, 400, 'Valid numeric InstructorID is required.');
      }
      instructorId = candidateInstructor;
    }

    const description =
      pickString(req.body, 'Description', 'description') || null;
    const thumbnail = pickString(req.body, 'Thumbnail', 'thumbnail') || null;
    const objectives =
      pickString(req.body, 'Objectives', 'objectives') || null;
    const isPublished = Boolean(
      req.body.IsPublished ?? req.body.isPublished ?? false
    );
    const isFeatured = Boolean(
      req.body.IsFeatured ?? req.body.isFeatured ?? false
    );

    const [result] = await db.query(
      `INSERT INTO Course
         (Title, Description, Thumbnail, Objectives, Difficulty,
          EstimatedDuration, IsPublished, IsFeatured, CategoryID, InstructorID)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title,
        description,
        thumbnail,
        objectives,
        difficulty,
        estimatedDuration,
        isPublished,
        isFeatured,
        categoryId,
        instructorId,
      ]
    );

    const [rows] = await db.query(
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
              c.InstructorID,
              inst.FullName AS InstructorName
       FROM Course c
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       LEFT JOIN Users inst ON c.InstructorID = inst.UserID
       WHERE c.CourseID = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Course created successfully.',
      course: formatCourse(rows[0]),
    });
  } catch (error) {
    return serverError(res, error, 'create course');
  }
};

// PUT /api/courses/:courseId
const updateCourse = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [rows] = await db.query(
      `SELECT CourseID, Title, Description, Thumbnail, Objectives,
              Difficulty, EstimatedDuration, IsPublished, IsFeatured,
              CreatedAt, CategoryID, InstructorID
       FROM Course
       WHERE CourseID = ?`,
      [courseId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Course not found.');
    }

    const existing = rows[0];
    if (!canManageCourse(req.user, existing)) {
      return fail(res, 403, 'You can only update your own courses.');
    }

    const title = hasKey(req.body, 'Title', 'title')
      ? pickString(req.body, 'Title', 'title')
      : existing.Title;
    if (!title) {
      return fail(res, 400, 'Course Title cannot be empty.');
    }

    let categoryId = existing.CategoryID;
    if (hasKey(req.body, 'CategoryID', 'categoryId')) {
      const nextCat = toId(req.body.CategoryID ?? req.body.categoryId);
      if (!nextCat) {
        return fail(res, 400, 'Valid numeric CategoryID is required.');
      }
      const [cats] = await db.query(
        'SELECT CategoryID FROM Category WHERE CategoryID = ?',
        [nextCat]
      );
      if (cats.length === 0) {
        return fail(res, 404, 'Category not found.');
      }
      categoryId = nextCat;
    }

    let difficulty = existing.Difficulty;
    if (hasKey(req.body, 'Difficulty', 'difficulty')) {
      const nextDiff = normalizeDifficulty(
        req.body.Difficulty ?? req.body.difficulty,
        null
      );
      if (!nextDiff) {
        return fail(
          res,
          400,
          'Difficulty must be Beginner, Intermediate, or Advanced.'
        );
      }
      difficulty = nextDiff;
    }

    let estimatedDuration = existing.EstimatedDuration;
    if (hasKey(req.body, 'EstimatedDuration', 'estimatedDuration')) {
      const nextDur = parseDuration(
        req.body.EstimatedDuration ?? req.body.estimatedDuration,
        null
      );
      if (Number.isNaN(nextDur)) {
        return fail(
          res,
          400,
          'EstimatedDuration must be a positive integer or null.'
        );
      }
      estimatedDuration = nextDur;
    }

    const description = hasKey(req.body, 'Description', 'description')
      ? pickString(req.body, 'Description', 'description') || null
      : existing.Description;
    const thumbnail = hasKey(req.body, 'Thumbnail', 'thumbnail')
      ? pickString(req.body, 'Thumbnail', 'thumbnail') || null
      : existing.Thumbnail;
    const objectives = hasKey(req.body, 'Objectives', 'objectives')
      ? pickString(req.body, 'Objectives', 'objectives') || null
      : existing.Objectives;
    const isPublished = hasKey(req.body, 'IsPublished', 'isPublished')
      ? Boolean(req.body.IsPublished ?? req.body.isPublished)
      : Boolean(existing.IsPublished);
    const isFeatured = hasKey(req.body, 'IsFeatured', 'isFeatured')
      ? Boolean(req.body.IsFeatured ?? req.body.isFeatured)
      : Boolean(existing.IsFeatured);

    await db.query(
      `UPDATE Course
       SET Title = ?, Description = ?, Thumbnail = ?, Objectives = ?,
           Difficulty = ?, EstimatedDuration = ?, IsPublished = ?,
           IsFeatured = ?, CategoryID = ?
       WHERE CourseID = ?`,
      [
        title,
        description,
        thumbnail,
        objectives,
        difficulty,
        estimatedDuration,
        isPublished,
        isFeatured,
        categoryId,
        courseId,
      ]
    );

    const [updated] = await db.query(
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
              c.InstructorID,
              inst.FullName AS InstructorName
       FROM Course c
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       LEFT JOIN Users inst ON c.InstructorID = inst.UserID
       WHERE c.CourseID = ?`,
      [courseId]
    );

    return res.status(200).json({
      success: true,
      message: 'Course updated successfully.',
      course: formatCourse(updated[0]),
    });
  } catch (error) {
    return serverError(res, error, 'update course');
  }
};

// DELETE /api/courses/:courseId
const deleteCourse = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [rows] = await db.query(
      'SELECT CourseID, InstructorID FROM Course WHERE CourseID = ?',
      [courseId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Course not found.');
    }

    if (!canManageCourse(req.user, rows[0])) {
      return fail(res, 403, 'You can only delete your own courses.');
    }

    await db.query('DELETE FROM Course WHERE CourseID = ?', [courseId]);

    return res.status(200).json({
      success: true,
      message: 'Course deleted successfully.',
    });
  } catch (error) {
    if (error?.code === 'ER_ROW_IS_REFERENCED_2') {
      return fail(
        res,
        409,
        'Cannot delete course because certificates or related records still reference it.'
      );
    }
    return serverError(res, error, 'delete course');
  }
};

module.exports = {
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};