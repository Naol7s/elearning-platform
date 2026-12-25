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

const loadModuleHierarchy = async (res, moduleId, expectedCourseId = null) => {
  const [rows] = await db.query(
    `SELECT m.ModuleID,
            m.Title AS ModuleTitle,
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
    fail(res, 404, 'Module not found.');
    return null;
  }

  const item = rows[0];
  if (expectedCourseId && item.CourseID !== expectedCourseId) {
    fail(res, 404, 'Module does not belong to the specified course.');
    return null;
  }
  return item;
};

// GET /api/modules/:moduleId/lessons
const listModuleLessons = async (req, res) => {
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

    const hierarchy = await loadModuleHierarchy(res, moduleId, paramCourseId);
    if (!hierarchy) return;

    if (!hierarchy.CoursePublished && !canManageCourse(req.user, hierarchy)) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [rows] = await db.query(
      `SELECT LessonID, Title, Content, CodeExample, OrderNo, ModuleID
       FROM Lesson
       WHERE ModuleID = ?
       ORDER BY OrderNo ASC, LessonID ASC`,
      [moduleId]
    );

    return res.status(200).json({
      success: true,
      courseId: hierarchy.CourseID,
      categoryId: hierarchy.CategoryID,
      moduleId,
      count: rows.length,
      lessons: rows.map((l) => ({
        ...l,
        OrderNo: Number(l.OrderNo),
        CourseID: hierarchy.CourseID,
        CategoryID: hierarchy.CategoryID,
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve lessons');
  }
};

// GET /api/lessons/:lessonId
const getLessonById = async (req, res) => {
  try {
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

    const [rows] = await db.query(
      `SELECT l.LessonID,
              l.Title,
              l.Content,
              l.CodeExample,
              l.OrderNo,
              l.ModuleID,
              m.CourseID,
              c.CategoryID,
              c.InstructorID,
              c.IsPublished AS CoursePublished
       FROM Lesson l
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE l.LessonID = ?`,
      [lessonId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Lesson not found.');
    }

    const item = rows[0];
    if (paramCourseId && item.CourseID !== paramCourseId) {
      return fail(res, 404, 'Lesson does not belong to the specified course.');
    }
    if (paramModuleId && item.ModuleID !== paramModuleId) {
      return fail(res, 404, 'Lesson does not belong to the specified module.');
    }

    if (!item.CoursePublished && !canManageCourse(req.user, item)) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const { InstructorID, CoursePublished, ...clean } = item;
    return res.status(200).json({
      success: true,
      lesson: {
        ...clean,
        OrderNo: Number(clean.OrderNo),
      },
    });
  } catch (error) {
    return serverError(res, error, 'retrieve lesson');
  }
};

// POST /api/modules/:moduleId/lessons
const createLesson = async (req, res) => {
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

    const hierarchy = await loadModuleHierarchy(res, moduleId, paramCourseId);
    if (!hierarchy) return;

    if (!canManageCourse(req.user, hierarchy)) {
      return fail(res, 403, 'You can only add lessons to your own courses.');
    }

    const title = pickString(req.body, 'Title', 'title');
    if (!title) {
      return fail(res, 400, 'Lesson Title is required.');
    }

    const content = pickString(req.body, 'Content', 'content') || null;
    const codeExample =
      pickString(req.body, 'CodeExample', 'codeExample') || null;

    let orderNo = toId(req.body.OrderNo ?? req.body.orderNo);
    if (!orderNo) {
      const [[maxRow]] = await db.query(
        'SELECT COALESCE(MAX(OrderNo), 0) + 1 AS NextOrder FROM Lesson WHERE ModuleID = ?',
        [moduleId]
      );
      orderNo = Number(maxRow.NextOrder) || 1;
    }

    const [result] = await db.query(
      `INSERT INTO Lesson (Title, Content, CodeExample, OrderNo, ModuleID)
       VALUES (?, ?, ?, ?, ?)`,
      [title, content, codeExample, orderNo, moduleId]
    );

    const [rows] = await db.query(
      'SELECT LessonID, Title, Content, CodeExample, OrderNo, ModuleID FROM Lesson WHERE LessonID = ?',
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Lesson created successfully.',
      lesson: {
        ...rows[0],
        OrderNo: Number(rows[0].OrderNo),
        CourseID: hierarchy.CourseID,
        CategoryID: hierarchy.CategoryID,
      },
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(
        res,
        409,
        'A lesson with that OrderNo already exists in this module.'
      );
    }
    return serverError(res, error, 'create lesson');
  }
};

// PUT /api/lessons/:lessonId
const updateLesson = async (req, res) => {
  try {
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

    const [rows] = await db.query(
      `SELECT l.LessonID,
              l.Title,
              l.Content,
              l.CodeExample,
              l.OrderNo,
              l.ModuleID,
              m.CourseID,
              c.CategoryID,
              c.InstructorID
       FROM Lesson l
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE l.LessonID = ?`,
      [lessonId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Lesson not found.');
    }

    const existing = rows[0];
    if (paramCourseId && existing.CourseID !== paramCourseId) {
      return fail(res, 404, 'Lesson does not belong to the specified course.');
    }
    if (paramModuleId && existing.ModuleID !== paramModuleId) {
      return fail(res, 404, 'Lesson does not belong to the specified module.');
    }

    if (!canManageCourse(req.user, existing)) {
      return fail(res, 403, 'You can only update lessons in your own courses.');
    }

    const title = hasKey(req.body, 'Title', 'title')
      ? pickString(req.body, 'Title', 'title')
      : existing.Title;
    if (!title) {
      return fail(res, 400, 'Lesson Title cannot be empty.');
    }

    const content = hasKey(req.body, 'Content', 'content')
      ? pickString(req.body, 'Content', 'content') || null
      : existing.Content;

    const codeExample = hasKey(req.body, 'CodeExample', 'codeExample')
      ? pickString(req.body, 'CodeExample', 'codeExample') || null
      : existing.CodeExample;

    let orderNo = Number(existing.OrderNo);
    if (hasKey(req.body, 'OrderNo', 'orderNo')) {
      const nextOrder = toId(req.body.OrderNo ?? req.body.orderNo);
      if (!nextOrder) {
        return fail(res, 400, 'OrderNo must be a positive integer.');
      }
      orderNo = nextOrder;
    }

    await db.query(
      `UPDATE Lesson
       SET Title = ?, Content = ?, CodeExample = ?, OrderNo = ?
       WHERE LessonID = ?`,
      [title, content, codeExample, orderNo, lessonId]
    );

    const [updated] = await db.query(
      'SELECT LessonID, Title, Content, CodeExample, OrderNo, ModuleID FROM Lesson WHERE LessonID = ?',
      [lessonId]
    );

    return res.status(200).json({
      success: true,
      message: 'Lesson updated successfully.',
      lesson: {
        ...updated[0],
        OrderNo: Number(updated[0].OrderNo),
        CourseID: existing.CourseID,
        CategoryID: existing.CategoryID,
      },
    });
  } catch (error) {
    if (error?.code === 'ER_DUP_ENTRY') {
      return fail(
        res,
        409,
        'A lesson with that OrderNo already exists in this module.'
      );
    }
    return serverError(res, error, 'update lesson');
  }
};

// DELETE /api/lessons/:lessonId
const deleteLesson = async (req, res) => {
  try {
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

    const [rows] = await db.query(
      `SELECT l.LessonID, l.ModuleID, m.CourseID, c.InstructorID
       FROM Lesson l
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE l.LessonID = ?`,
      [lessonId]
    );
    if (rows.length === 0) {
      return fail(res, 404, 'Lesson not found.');
    }

    if (paramCourseId && rows[0].CourseID !== paramCourseId) {
      return fail(res, 404, 'Lesson does not belong to the specified course.');
    }
    if (paramModuleId && rows[0].ModuleID !== paramModuleId) {
      return fail(res, 404, 'Lesson does not belong to the specified module.');
    }

    if (!canManageCourse(req.user, rows[0])) {
      return fail(
        res,
        403,
        'You can only delete lessons from your own courses.'
      );
    }

    await db.query('DELETE FROM Lesson WHERE LessonID = ?', [lessonId]);

    return res.status(200).json({
      success: true,
      message: 'Lesson deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete lesson');
  }
};

module.exports = {
  listModuleLessons,
  getLessonById,
  createLesson,
  updateLesson,
  deleteLesson,
};