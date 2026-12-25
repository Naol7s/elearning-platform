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

const loadLessonHierarchy = async (
  res,
  lessonId,
  { expectedCourseId = null, expectedModuleId = null } = {}
) => {
  const [rows] = await db.query(
    `SELECT l.LessonID,
            l.Title AS LessonTitle,
            l.ModuleID,
            m.Title AS ModuleTitle,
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

const hasEnrollmentRecord = async (userId, courseId) => {
  const [rows] = await db.query(
    `SELECT EnrollmentID
     FROM Enrollment
     WHERE UserID = ? AND CourseID = ? AND Status IN ('Active', 'Completed')
     LIMIT 1`,
    [userId, courseId]
  );
  return rows.length > 0;
};

const canAccessLessonContent = async (req, hierarchy) => {
  if (canManageCourse(req.user, hierarchy)) {
    return true;
  }
  if (!hierarchy.CoursePublished) {
    return false;
  }
  const userId = getUserId(req.user);
  if (!userId) {
    return false;
  }
  return hasEnrollmentRecord(userId, hierarchy.CourseID);
};

/* ------------------------------ handlers ------------------------------ */

// GET /api/lessons/:lessonId/materials
const listLessonMaterials = async (req, res) => {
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

    const hierarchy = await loadLessonHierarchy(res, lessonId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
    });
    if (!hierarchy) return;

    const allowed = await canAccessLessonContent(req, hierarchy);
    if (!allowed) {
      return fail(
        res,
        403,
        hierarchy.CoursePublished
          ? 'You must be enrolled in this course to access lesson materials.'
          : 'This course is not published yet.'
      );
    }

    const [materials] = await db.query(
      `SELECT MaterialID, FileName, FileURL, UploadedAt, LessonID
       FROM Learning_Material
       WHERE LessonID = ?
       ORDER BY MaterialID ASC`,
      [lessonId]
    );

    return res.status(200).json({
      success: true,
      courseId: hierarchy.CourseID,
      categoryId: hierarchy.CategoryID,
      moduleId: hierarchy.ModuleID,
      lessonId,
      count: materials.length,
      materials: materials.map((item) => ({
        ...item,
        ModuleID: hierarchy.ModuleID,
        CourseID: hierarchy.CourseID,
        CategoryID: hierarchy.CategoryID,
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve lesson materials');
  }
};

// GET /api/materials/:materialId
const getMaterialById = async (req, res) => {
  try {
    const materialId = toId(req.params.materialId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;
    const paramLessonId =
      req.params.lessonId !== undefined ? toId(req.params.lessonId) : null;

    if (!materialId) {
      return fail(res, 400, 'Valid numeric materialId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }
    if (req.params.moduleId !== undefined && !paramModuleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }
    if (req.params.lessonId !== undefined && !paramLessonId) {
      return fail(res, 400, 'Valid numeric lessonId is required.');
    }

    const [rows] = await db.query(
      `SELECT lm.MaterialID,
              lm.FileName,
              lm.FileURL,
              lm.UploadedAt,
              lm.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID,
              cat.Name AS CategoryName,
              c.InstructorID,
              c.IsPublished AS CoursePublished
       FROM Learning_Material lm
       JOIN Lesson l ON lm.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       JOIN Category cat ON c.CategoryID = cat.CategoryID
       WHERE lm.MaterialID = ?`,
      [materialId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Learning material not found.');
    }

    const material = rows[0];
    if (paramCourseId && material.CourseID !== paramCourseId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified course.'
      );
    }
    if (paramModuleId && material.ModuleID !== paramModuleId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified module.'
      );
    }
    if (paramLessonId && material.LessonID !== paramLessonId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified lesson.'
      );
    }

    const allowed = await canAccessLessonContent(req, material);
    if (!allowed) {
      return fail(
        res,
        403,
        material.CoursePublished
          ? 'You must be enrolled in this course to access this material.'
          : 'This course is not published yet.'
      );
    }

    const { InstructorID, CoursePublished, ...cleanMaterial } = material;

    return res.status(200).json({
      success: true,
      material: cleanMaterial,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve learning material');
  }
};

// POST /api/lessons/:lessonId/materials
const createMaterial = async (req, res) => {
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

    const hierarchy = await loadLessonHierarchy(res, lessonId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
    });
    if (!hierarchy) return;

    if (!canManageCourse(req.user, hierarchy)) {
      return fail(
        res,
        403,
        'You can only add learning materials to your own courses.'
      );
    }

    const fileName = pickString(
      req.body,
      'FileName',
      'fileName',
      'Title',
      'title'
    );
    if (!fileName) {
      return fail(res, 400, 'FileName is required.');
    }

    const fileUrl = pickString(
      req.body,
      'FileURL',
      'fileUrl',
      'FileUrl',
      'ResourceUrl',
      'resourceUrl',
      'Url',
      'url'
    );
    if (!fileUrl) {
      return fail(res, 400, 'FileURL is required.');
    }

    const [result] = await db.query(
      `INSERT INTO Learning_Material (FileName, FileURL, LessonID)
       VALUES (?, ?, ?)`,
      [fileName, fileUrl, lessonId]
    );

    const [rows] = await db.query(
      `SELECT lm.MaterialID,
              lm.FileName,
              lm.FileURL,
              lm.UploadedAt,
              lm.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Learning_Material lm
       JOIN Lesson l ON lm.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE lm.MaterialID = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Learning material created successfully.',
      material: rows[0],
    });
  } catch (error) {
    return serverError(res, error, 'create learning material');
  }
};

// PUT /api/materials/:materialId
const updateMaterial = async (req, res) => {
  try {
    const materialId = toId(req.params.materialId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;
    const paramLessonId =
      req.params.lessonId !== undefined ? toId(req.params.lessonId) : null;

    if (!materialId) {
      return fail(res, 400, 'Valid numeric materialId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }
    if (req.params.moduleId !== undefined && !paramModuleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }
    if (req.params.lessonId !== undefined && !paramLessonId) {
      return fail(res, 400, 'Valid numeric lessonId is required.');
    }

    const [rows] = await db.query(
      `SELECT lm.MaterialID,
              lm.FileName,
              lm.FileURL,
              lm.UploadedAt,
              lm.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID,
              c.InstructorID
       FROM Learning_Material lm
       JOIN Lesson l ON lm.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE lm.MaterialID = ?`,
      [materialId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Learning material not found.');
    }

    const existing = rows[0];
    if (paramCourseId && existing.CourseID !== paramCourseId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified course.'
      );
    }
    if (paramModuleId && existing.ModuleID !== paramModuleId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified module.'
      );
    }
    if (paramLessonId && existing.LessonID !== paramLessonId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified lesson.'
      );
    }

    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only update learning materials in your own courses.'
      );
    }

    const fileName = hasKey(req.body, 'FileName', 'fileName', 'Title', 'title')
      ? pickString(req.body, 'FileName', 'fileName', 'Title', 'title')
      : existing.FileName;
    if (!fileName) {
      return fail(res, 400, 'FileName cannot be empty.');
    }

    const fileUrl = hasKey(
      req.body,
      'FileURL',
      'fileUrl',
      'FileUrl',
      'ResourceUrl',
      'resourceUrl',
      'Url',
      'url'
    )
      ? pickString(
          req.body,
          'FileURL',
          'fileUrl',
          'FileUrl',
          'ResourceUrl',
          'resourceUrl',
          'Url',
          'url'
        )
      : existing.FileURL;
    if (!fileUrl) {
      return fail(res, 400, 'FileURL cannot be empty.');
    }

    await db.query(
      `UPDATE Learning_Material
       SET FileName = ?, FileURL = ?
       WHERE MaterialID = ?`,
      [fileName, fileUrl, materialId]
    );

    const [updated] = await db.query(
      `SELECT lm.MaterialID,
              lm.FileName,
              lm.FileURL,
              lm.UploadedAt,
              lm.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Learning_Material lm
       JOIN Lesson l ON lm.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE lm.MaterialID = ?`,
      [materialId]
    );

    return res.status(200).json({
      success: true,
      message: 'Learning material updated successfully.',
      material: updated[0],
    });
  } catch (error) {
    return serverError(res, error, 'update learning material');
  }
};

// DELETE /api/materials/:materialId
const deleteMaterial = async (req, res) => {
  try {
    const materialId = toId(req.params.materialId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;
    const paramLessonId =
      req.params.lessonId !== undefined ? toId(req.params.lessonId) : null;

    if (!materialId) {
      return fail(res, 400, 'Valid numeric materialId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }
    if (req.params.moduleId !== undefined && !paramModuleId) {
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }
    if (req.params.lessonId !== undefined && !paramLessonId) {
      return fail(res, 400, 'Valid numeric lessonId is required.');
    }

    const [rows] = await db.query(
      `SELECT lm.MaterialID,
              lm.LessonID,
              l.ModuleID,
              m.CourseID,
              c.InstructorID
       FROM Learning_Material lm
       JOIN Lesson l ON lm.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE lm.MaterialID = ?`,
      [materialId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Learning material not found.');
    }

    const existing = rows[0];
    if (paramCourseId && existing.CourseID !== paramCourseId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified course.'
      );
    }
    if (paramModuleId && existing.ModuleID !== paramModuleId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified module.'
      );
    }
    if (paramLessonId && existing.LessonID !== paramLessonId) {
      return fail(
        res,
        404,
        'Learning material does not belong to the specified lesson.'
      );
    }

    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only delete learning materials from your own courses.'
      );
    }

    await db.query('DELETE FROM Learning_Material WHERE MaterialID = ?', [
      materialId,
    ]);

    return res.status(200).json({
      success: true,
      message: 'Learning material deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete learning material');
  }
};

module.exports = {
  listLessonMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial,
};