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

const EXERCISE_TYPES = new Map([
  ['html', 'HTML'],
  ['css', 'CSS'],
  ['javascript', 'JavaScript'],
  ['js', 'JavaScript'],
]);

const normalizeExerciseType = (value) => {
  if (typeof value !== 'string') return null;
  return EXERCISE_TYPES.get(value.trim().toLowerCase()) || null;
};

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

const loadExerciseHierarchy = async (
  res,
  exerciseId,
  { expectedCourseId = null, expectedModuleId = null, expectedLessonId = null } = {}
) => {
  const [rows] = await db.query(
    `SELECT ex.ExerciseID,
            ex.Title,
            ex.Instructions,
            ex.StarterCode,
            ex.ExerciseType,
            ex.LessonID,
            l.Title AS LessonTitle,
            l.ModuleID,
            m.Title AS ModuleTitle,
            m.CourseID,
            c.CategoryID,
            cat.Name AS CategoryName,
            c.InstructorID,
            c.IsPublished AS CoursePublished
     FROM Exercise ex
     JOIN Lesson l ON ex.LessonID = l.LessonID
     JOIN Module m ON l.ModuleID = m.ModuleID
     JOIN Course c ON m.CourseID = c.CourseID
     JOIN Category cat ON c.CategoryID = cat.CategoryID
     WHERE ex.ExerciseID = ?`,
    [exerciseId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Exercise not found.');
    return null;
  }

  const item = rows[0];
  if (expectedCourseId && item.CourseID !== expectedCourseId) {
    fail(res, 404, 'Exercise does not belong to the specified course.');
    return null;
  }
  if (expectedModuleId && item.ModuleID !== expectedModuleId) {
    fail(res, 404, 'Exercise does not belong to the specified module.');
    return null;
  }
  if (expectedLessonId && item.LessonID !== expectedLessonId) {
    fail(res, 404, 'Exercise does not belong to the specified lesson.');
    return null;
  }

  return item;
};

const formatExercise = (exercise, extra = {}) => {
  const { InstructorID, CoursePublished, ...base } = exercise;
  return {
    ...base,
    ...extra,
  };
};

/* ------------------------- Exercise handlers ------------------------- */

// GET /api/lessons/:lessonId/exercises
const listLessonExercises = async (req, res) => {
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

    const canManage = canManageCourse(req.user, hierarchy);
    if (!hierarchy.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [exercises] = await db.query(
      `SELECT ex.ExerciseID,
              ex.Title,
              ex.Instructions,
              ex.StarterCode,
              ex.ExerciseType,
              ex.LessonID,
              COUNT(tc.TestCaseID) AS TestCaseCount
       FROM Exercise ex
       LEFT JOIN Exercise_Test_Case tc ON tc.ExerciseID = ex.ExerciseID
       WHERE ex.LessonID = ?
       GROUP BY ex.ExerciseID, ex.Title, ex.Instructions, ex.StarterCode, ex.ExerciseType, ex.LessonID
       ORDER BY ex.ExerciseID ASC`,
      [lessonId]
    );

    return res.status(200).json({
      success: true,
      courseId: hierarchy.CourseID,
      categoryId: hierarchy.CategoryID,
      moduleId: hierarchy.ModuleID,
      lessonId,
      count: exercises.length,
      exercises: exercises.map((ex) => ({
        ExerciseID: ex.ExerciseID,
        Title: ex.Title,
        Instructions: ex.Instructions,
        StarterCode: ex.StarterCode,
        ExerciseType: ex.ExerciseType,
        LessonID: ex.LessonID,
        ModuleID: hierarchy.ModuleID,
        CourseID: hierarchy.CourseID,
        CategoryID: hierarchy.CategoryID,
        TestCaseCount: Number(ex.TestCaseCount),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve lesson exercises');
  }
};

// GET /api/exercises/:exerciseId
const getExerciseById = async (req, res) => {
  try {
    const exerciseId = toId(req.params.exerciseId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;
    const paramLessonId =
      req.params.lessonId !== undefined ? toId(req.params.lessonId) : null;

    if (!exerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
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

    const hierarchy = await loadExerciseHierarchy(res, exerciseId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
      expectedLessonId: paramLessonId,
    });
    if (!hierarchy) return;

    const canManage = canManageCourse(req.user, hierarchy);
    if (!hierarchy.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [testCases] = await db.query(
      `SELECT TestCaseID, RuleType, ExpectedValue, ErrorMessage, ExerciseID
       FROM Exercise_Test_Case
       WHERE ExerciseID = ?
       ORDER BY TestCaseID ASC`,
      [exerciseId]
    );

    return res.status(200).json({
      success: true,
      exercise: {
        ...formatExercise(hierarchy),
        testCases,
      },
    });
  } catch (error) {
    return serverError(res, error, 'retrieve exercise');
  }
};

// POST /api/lessons/:lessonId/exercises
const createExercise = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const lessonId = toId(req.params.lessonId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;

    if (!lessonId) {
      conn.release();
      return fail(res, 400, 'Valid numeric lessonId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      conn.release();
      return fail(res, 400, 'Valid numeric courseId is required.');
    }
    if (req.params.moduleId !== undefined && !paramModuleId) {
      conn.release();
      return fail(res, 400, 'Valid numeric moduleId is required.');
    }

    const hierarchy = await loadLessonHierarchy(res, lessonId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
    });
    if (!hierarchy) {
      conn.release();
      return;
    }

    if (!canManageCourse(req.user, hierarchy)) {
      conn.release();
      return fail(res, 403, 'You can only add exercises to your own courses.');
    }

    const title = pickString(req.body, 'Title', 'title');
    if (!title) {
      conn.release();
      return fail(res, 400, 'Title is required.');
    }

    const instructions = pickString(
      req.body,
      'Instructions',
      'instructions',
      'Prompt',
      'prompt'
    );
    if (!instructions) {
      conn.release();
      return fail(res, 400, 'Instructions are required.');
    }

    const exerciseType = normalizeExerciseType(
      req.body.ExerciseType ?? req.body.exerciseType
    );
    if (!exerciseType) {
      conn.release();
      return fail(
        res,
        400,
        'ExerciseType must be HTML, CSS, or JavaScript.'
      );
    }

    const starterCode =
      pickString(req.body, 'StarterCode', 'starterCode') || null;

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO Exercise (Title, Instructions, StarterCode, ExerciseType, LessonID)
       VALUES (?, ?, ?, ?, ?)`,
      [title, instructions, starterCode, exerciseType, lessonId]
    );

    const exerciseId = result.insertId;

    const rawTestCases = Array.isArray(req.body.testCases)
      ? req.body.testCases
      : Array.isArray(req.body.TestCases)
      ? req.body.TestCases
      : [];

    for (const tc of rawTestCases) {
      const ruleType = pickString(tc, 'RuleType', 'ruleType');
      const expectedValue = pickString(
        tc,
        'ExpectedValue',
        'expectedValue'
      );
      if (!ruleType || !expectedValue) continue;
      const errorMessage =
        pickString(tc, 'ErrorMessage', 'errorMessage') || null;

      await conn.query(
        `INSERT INTO Exercise_Test_Case (RuleType, ExpectedValue, ErrorMessage, ExerciseID)
         VALUES (?, ?, ?, ?)`,
        [ruleType, expectedValue, errorMessage, exerciseId]
      );
    }

    await conn.commit();
    conn.release();

    const created = await loadExerciseHierarchy(res, exerciseId);
    const [testCases] = await db.query(
      `SELECT TestCaseID, RuleType, ExpectedValue, ErrorMessage, ExerciseID
       FROM Exercise_Test_Case
       WHERE ExerciseID = ?
       ORDER BY TestCaseID ASC`,
      [exerciseId]
    );

    return res.status(201).json({
      success: true,
      message: 'Exercise created successfully.',
      exercise: {
        ...formatExercise(created),
        testCases,
      },
    });
  } catch (error) {
    try {
      await conn.rollback();
    } catch (_) {}
    conn.release();
    return serverError(res, error, 'create exercise');
  }
};

// PUT /api/exercises/:exerciseId
const updateExercise = async (req, res) => {
  try {
    const exerciseId = toId(req.params.exerciseId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;
    const paramLessonId =
      req.params.lessonId !== undefined ? toId(req.params.lessonId) : null;

    if (!exerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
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

    const existing = await loadExerciseHierarchy(res, exerciseId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
      expectedLessonId: paramLessonId,
    });
    if (!existing) return;

    if (!canManageCourse(req.user, existing)) {
      return fail(res, 403, 'You can only update exercises in your own courses.');
    }

    const title = hasKey(req.body, 'Title', 'title')
      ? pickString(req.body, 'Title', 'title')
      : existing.Title;
    if (!title) {
      return fail(res, 400, 'Title cannot be empty.');
    }

    const instructions = hasKey(
      req.body,
      'Instructions',
      'instructions',
      'Prompt',
      'prompt'
    )
      ? pickString(req.body, 'Instructions', 'instructions', 'Prompt', 'prompt')
      : existing.Instructions;
    if (!instructions) {
      return fail(res, 400, 'Instructions cannot be empty.');
    }

    let exerciseType = existing.ExerciseType;
    if (hasKey(req.body, 'ExerciseType', 'exerciseType')) {
      const normalized = normalizeExerciseType(
        req.body.ExerciseType ?? req.body.exerciseType
      );
      if (!normalized) {
        return fail(
          res,
          400,
          'ExerciseType must be HTML, CSS, or JavaScript.'
        );
      }
      exerciseType = normalized;
    }

    const starterCode = hasKey(req.body, 'StarterCode', 'starterCode')
      ? pickString(req.body, 'StarterCode', 'starterCode') || null
      : existing.StarterCode;

    await db.query(
      `UPDATE Exercise
       SET Title = ?, Instructions = ?, StarterCode = ?, ExerciseType = ?
       WHERE ExerciseID = ?`,
      [title, instructions, starterCode, exerciseType, exerciseId]
    );

    const updated = await loadExerciseHierarchy(res, exerciseId);

    return res.status(200).json({
      success: true,
      message: 'Exercise updated successfully.',
      exercise: formatExercise(updated),
    });
  } catch (error) {
    return serverError(res, error, 'update exercise');
  }
};

// DELETE /api/exercises/:exerciseId
const deleteExercise = async (req, res) => {
  try {
    const exerciseId = toId(req.params.exerciseId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);
    const paramModuleId =
      req.params.moduleId !== undefined ? toId(req.params.moduleId) : null;
    const paramLessonId =
      req.params.lessonId !== undefined ? toId(req.params.lessonId) : null;

    if (!exerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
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

    const existing = await loadExerciseHierarchy(res, exerciseId, {
      expectedCourseId: paramCourseId,
      expectedModuleId: paramModuleId,
      expectedLessonId: paramLessonId,
    });
    if (!existing) return;

    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only delete exercises from your own courses.'
      );
    }

    await db.query('DELETE FROM Exercise WHERE ExerciseID = ?', [exerciseId]);

    return res.status(200).json({
      success: true,
      message: 'Exercise deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete exercise');
  }
};

/* -------------------- Exercise_Test_Case handlers -------------------- */

// GET /api/exercises/:exerciseId/test-cases
const listExerciseTestCases = async (req, res) => {
  try {
    const exerciseId = toId(req.params.exerciseId);
    if (!exerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
    }

    const hierarchy = await loadExerciseHierarchy(res, exerciseId);
    if (!hierarchy) return;

    const canManage = canManageCourse(req.user, hierarchy);
    if (!hierarchy.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [rows] = await db.query(
      `SELECT TestCaseID, RuleType, ExpectedValue, ErrorMessage, ExerciseID
       FROM Exercise_Test_Case
       WHERE ExerciseID = ?
       ORDER BY TestCaseID ASC`,
      [exerciseId]
    );

    return res.status(200).json({
      success: true,
      exerciseId,
      lessonId: hierarchy.LessonID,
      moduleId: hierarchy.ModuleID,
      courseId: hierarchy.CourseID,
      categoryId: hierarchy.CategoryID,
      count: rows.length,
      testCases: rows,
    });
  } catch (error) {
    return serverError(res, error, 'retrieve exercise test cases');
  }
};

// POST /api/exercises/:exerciseId/test-cases
const createExerciseTestCase = async (req, res) => {
  try {
    const exerciseId = toId(req.params.exerciseId);
    if (!exerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
    }

    const hierarchy = await loadExerciseHierarchy(res, exerciseId);
    if (!hierarchy) return;

    if (!canManageCourse(req.user, hierarchy)) {
      return fail(
        res,
        403,
        'You can only add test cases to exercises in your own courses.'
      );
    }

    const ruleType = pickString(req.body, 'RuleType', 'ruleType');
    if (!ruleType) {
      return fail(res, 400, 'RuleType is required.');
    }

    const expectedValue = pickString(
      req.body,
      'ExpectedValue',
      'expectedValue'
    );
    if (!expectedValue) {
      return fail(res, 400, 'ExpectedValue is required.');
    }

    const errorMessage =
      pickString(req.body, 'ErrorMessage', 'errorMessage') || null;

    const [result] = await db.query(
      `INSERT INTO Exercise_Test_Case (RuleType, ExpectedValue, ErrorMessage, ExerciseID)
       VALUES (?, ?, ?, ?)`,
      [ruleType, expectedValue, errorMessage, exerciseId]
    );

    const [rows] = await db.query(
      `SELECT TestCaseID, RuleType, ExpectedValue, ErrorMessage, ExerciseID
       FROM Exercise_Test_Case
       WHERE TestCaseID = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Test case created successfully.',
      testCase: rows[0],
    });
  } catch (error) {
    return serverError(res, error, 'create exercise test case');
  }
};

// PUT /api/exercises/:exerciseId/test-cases/:testCaseId
const updateExerciseTestCase = async (req, res) => {
  try {
    const testCaseId = toId(req.params.testCaseId);
    const paramExerciseId =
      req.params.exerciseId !== undefined ? toId(req.params.exerciseId) : null;

    if (!testCaseId) {
      return fail(res, 400, 'Valid numeric testCaseId is required.');
    }
    if (req.params.exerciseId !== undefined && !paramExerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
    }

    const [rows] = await db.query(
      `SELECT tc.TestCaseID,
              tc.RuleType,
              tc.ExpectedValue,
              tc.ErrorMessage,
              tc.ExerciseID,
              c.InstructorID
       FROM Exercise_Test_Case tc
       JOIN Exercise ex ON tc.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE tc.TestCaseID = ?`,
      [testCaseId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Test case not found.');
    }

    const existing = rows[0];
    if (paramExerciseId && existing.ExerciseID !== paramExerciseId) {
      return fail(
        res,
        404,
        'Test case does not belong to the specified exercise.'
      );
    }

    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only update test cases in your own courses.'
      );
    }

    const ruleType = hasKey(req.body, 'RuleType', 'ruleType')
      ? pickString(req.body, 'RuleType', 'ruleType')
      : existing.RuleType;
    if (!ruleType) {
      return fail(res, 400, 'RuleType cannot be empty.');
    }

    const expectedValue = hasKey(req.body, 'ExpectedValue', 'expectedValue')
      ? pickString(req.body, 'ExpectedValue', 'expectedValue')
      : existing.ExpectedValue;
    if (!expectedValue) {
      return fail(res, 400, 'ExpectedValue cannot be empty.');
    }

    const errorMessage = hasKey(req.body, 'ErrorMessage', 'errorMessage')
      ? pickString(req.body, 'ErrorMessage', 'errorMessage') || null
      : existing.ErrorMessage;

    await db.query(
      `UPDATE Exercise_Test_Case
       SET RuleType = ?, ExpectedValue = ?, ErrorMessage = ?
       WHERE TestCaseID = ?`,
      [ruleType, expectedValue, errorMessage, testCaseId]
    );

    const [updated] = await db.query(
      `SELECT TestCaseID, RuleType, ExpectedValue, ErrorMessage, ExerciseID
       FROM Exercise_Test_Case
       WHERE TestCaseID = ?`,
      [testCaseId]
    );

    return res.status(200).json({
      success: true,
      message: 'Test case updated successfully.',
      testCase: updated[0],
    });
  } catch (error) {
    return serverError(res, error, 'update exercise test case');
  }
};

// DELETE /api/exercises/:exerciseId/test-cases/:testCaseId
const deleteExerciseTestCase = async (req, res) => {
  try {
    const testCaseId = toId(req.params.testCaseId);
    const paramExerciseId =
      req.params.exerciseId !== undefined ? toId(req.params.exerciseId) : null;

    if (!testCaseId) {
      return fail(res, 400, 'Valid numeric testCaseId is required.');
    }
    if (req.params.exerciseId !== undefined && !paramExerciseId) {
      return fail(res, 400, 'Valid numeric exerciseId is required.');
    }

    const [rows] = await db.query(
      `SELECT tc.TestCaseID, tc.ExerciseID, c.InstructorID
       FROM Exercise_Test_Case tc
       JOIN Exercise ex ON tc.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE tc.TestCaseID = ?`,
      [testCaseId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Test case not found.');
    }

    if (paramExerciseId && rows[0].ExerciseID !== paramExerciseId) {
      return fail(
        res,
        404,
        'Test case does not belong to the specified exercise.'
      );
    }

    if (!canManageCourse(req.user, rows[0])) {
      return fail(
        res,
        403,
        'You can only delete test cases from your own courses.'
      );
    }

    await db.query('DELETE FROM Exercise_Test_Case WHERE TestCaseID = ?', [
      testCaseId,
    ]);

    return res.status(200).json({
      success: true,
      message: 'Test case deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete exercise test case');
  }
};

module.exports = {
  listLessonExercises,
  getExerciseById,
  createExercise,
  updateExercise,
  deleteExercise,
  listExerciseTestCases,
  createExerciseTestCase,
  updateExerciseTestCase,
  deleteExerciseTestCase,
};