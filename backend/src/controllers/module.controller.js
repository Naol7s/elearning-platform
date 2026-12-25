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

// GET /api/courses/:courseId/modules
const listCourseModules = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourse(res, courseId);
    if (!course) return;

    if (!course.IsPublished && !canManageCourse(req.user, course)) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [rows] = await db.query(
      `SELECT ModuleID, Title, OrderNo, CourseID
       FROM Module
       WHERE CourseID = ?
       ORDER BY OrderNo ASC, ModuleID ASC`,
      [courseId]
    );

    return res.status(200).json({
      success: true,
      courseId,
      categoryId: course.CategoryID,
      count: rows.length,
      modules: rows.map((m) => ({
        ...m,
        OrderNo: Number(m.OrderNo),
        CategoryID: course.CategoryID,
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve modules');
  }
};

// GET /api/modules/:moduleId
const getModuleById = async (req, res) => {
  try {
    const moduleId = toId(req.params.moduleId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);

    if (!moduleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [rows] = await db.query(
      `SELECT m.ModuleID,
              m.Title,
              m.OrderNo,
              m.CourseID,
              c.CategoryID,
              c.InstructorID,
              c.IsPublished AS CoursePublished
       FROM Module m
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE m.ModuleID = ?`,
      [moduleId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Module not found.');
    }

    const item = rows[0];
    if (paramCourseId && item.CourseID !== paramCourseId) {
      return fail(res, 404, 'Module does not belong to the specified course.');
    }

    if (!item.CoursePublished && !canManageCourse(req.user, item)) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const { InstructorID, CoursePublished, ...clean } = item;
    return res.status(200).json({
      success: true,
      module: {
        ...clean,
        OrderNo: Number(clean.OrderNo),
      },
    });
  } catch (error) {
    return serverError(res, error, 'retrieve module');
  }
};

// POST /api/courses/:courseId/modules
const createModule = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourse(res, courseId);
    if (!course) return;

    if (!canManageCourse(req.user, course)) {
      return fail(res, 403, 'You can only add modules to your own courses.');
    }

    const title = pickString(req.body, 'Title', 'title');
    if (!title) {
      return fail(res, 400, 'Module Title is required.');
    }

    let orderNo = toId(req.body.OrderNo ?? req.body.orderNo);
    if (!orderNo) {
      const [[maxRow]] = await db.query(
        'SELECT COALESCE(MAX(OrderNo), 0) + 1 AS NextOrder FROM Module WHERE CourseID = ?',
        [courseId]
      );
      orderNo = Number(maxRow.NextOrder) || 1;
    }

    const [result] = await db.query(
      'INSERT INTO Module (Title, OrderNo, CourseID) VALUES (?, ?, ?)',
      [title, orderNo, courseId]
    );

    const [rows] = await db.query(
      'SELECT ModuleID, Title, OrderNo, CourseID FROM Module WHERE ModuleID = ?',
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Module created successfully.',
      module: {
        ...rows[0],
        OrderNo: Number(rows[0].OrderNo),
        CategoryID: course.CategoryID,
      },
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(
        res,
        409,
        'A module with that OrderNo already exists in this course.'
      );
    }
    return serverError(res, error, 'create module');
  }
};

// PUT /api/modules/:moduleId
const updateModule = async (req, res) => {
  try {
    const moduleId = toId(req.params.moduleId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);

    if (!moduleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [rows] = await db.query(
      `SELECT m.ModuleID, m.Title, m.OrderNo, m.CourseID, c.CategoryID, c.InstructorID
       FROM Module m
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE m.ModuleID = ?`,
      [moduleId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Module not found.');
    }

    const existing = rows[0];
    if (paramCourseId && existing.CourseID !== paramCourseId) {
      return fail(res, 404, 'Module does not belong to the specified course.');
    }

    if (!canManageCourse(req.user, existing)) {
      return fail(res, 403, 'You can only update modules in your own courses.');
    }

    const title = hasKey(req.body, 'Title', 'title')
      ? pickString(req.body, 'Title', 'title')
      : existing.Title;
    if (!title) {
      return fail(res, 400, 'Module Title cannot be empty.');
    }

    let orderNo = Number(existing.OrderNo);
    if (hasKey(req.body, 'OrderNo', 'orderNo')) {
      const nextOrder = toId(req.body.OrderNo ?? req.body.orderNo);
      if (!nextOrder) {
        return fail(res, 400, 'OrderNo must be a positive integer.');
      }
      orderNo = nextOrder;
    }

    await db.query(
      'UPDATE Module SET Title = ?, OrderNo = ? WHERE ModuleID = ?',
      [title, orderNo, moduleId]
    );

    const [updated] = await db.query(
      'SELECT ModuleID, Title, OrderNo, CourseID FROM Module WHERE ModuleID = ?',
      [moduleId]
    );

    return res.status(200).json({
      success: true,
      message: 'Module updated successfully.',
      module: {
        ...updated[0],
        OrderNo: Number(updated[0].OrderNo),
        CategoryID: existing.CategoryID,
      },
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(
        res,
        409,
        'A module with that OrderNo already exists in this course.'
      );
    }
    return serverError(res, error, 'update module');
  }
};

// DELETE /api/modules/:moduleId
const deleteModule = async (req, res) => {
  try {
    const moduleId = toId(req.params.moduleId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);

    if (!moduleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const [rows] = await db.query(
      `SELECT m.ModuleID, m.CourseID, c.InstructorID
       FROM Module m
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE m.ModuleID = ?`,
      [moduleId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Module not found.');
    }

    if (paramCourseId && rows[0].CourseID !== paramCourseId) {
      return fail(res, 404, 'Module does not belong to the specified course.');
    }

    if (!canManageCourse(req.user, rows[0])) {
      return fail(
        res,
        403,
        'You can only delete modules from your own courses.'
      );
    }

    await db.query('DELETE FROM Module WHERE ModuleID = ?', [moduleId]);

    return res.status(200).json({
      success: true,
      message: 'Module deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete module');
  }
};

module.exports = {
  listCourseModules,
  getModuleById,
  createModule,
  updateModule,
  deleteModule,
};