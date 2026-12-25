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

const loadExerciseHierarchy = async (
  res,
  exerciseId,
  { expectedCourseId = null, expectedModuleId = null, expectedLessonId = null } = {}
) => {
  const [rows] = await db.query(
    `SELECT ex.ExerciseID,
            ex.Title AS ExerciseTitle,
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

const hasActiveEnrollment = async (userId, courseId) => {
  const [rows] = await db.query(
    `SELECT EnrollmentID
     FROM Enrollment
     WHERE UserID = ? AND CourseID = ? AND Status IN ('Active', 'Completed')`,
    [userId, courseId]
  );
  return rows.length > 0;
};

const evaluateRule = (tc, submittedCode) => {
  const code = String(submittedCode ?? '');
  const trimmedCode = code.trim();
  const expected = String(tc.ExpectedValue ?? '').trim();
  const rule = String(tc.RuleType ?? '').trim().toLowerCase();

  if (rule === 'output_equals' || rule === 'exact_match') {
    return trimmedCode === expected;
  }
  if (rule === 'contains_tag') {
    const tagName = expected.replace(/^<|>$/g, '').trim();
    if (!tagName) return false;
    const regex = new RegExp(`<${tagName}(\\s|>|/)`, 'i');
    return regex.test(code);
  }
  if (rule === 'regex') {
    try {
      return new RegExp(tc.ExpectedValue).test(code);
    } catch (_) {
      return false;
    }
  }
  // Default: substring / contains rule (e.g., contains, includes)
  return expected.length > 0 && code.includes(expected);
};

const evaluateSubmission = async (exerciseId, submittedCode) => {
  const [testCases] = await db.query(
    `SELECT TestCaseID, RuleType, ExpectedValue, ErrorMessage
     FROM Exercise_Test_Case
     WHERE ExerciseID = ?
     ORDER BY TestCaseID ASC`,
    [exerciseId]
  );

  if (testCases.length === 0) {
    return {
      isCorrect: false,
      feedback: 'Submitted for instructor review.',
      results: [],
    };
  }

  const results = testCases.map((tc) => {
    const passed = evaluateRule(tc, submittedCode);
    return {
      TestCaseID: tc.TestCaseID,
      RuleType: tc.RuleType,
      Passed: passed,
      Message: passed
        ? 'Passed'
        : tc.ErrorMessage || `Failed rule: ${tc.RuleType}`,
    };
  });

  const allPassed = results.every((r) => r.Passed);
  const failedMessages = results
    .filter((r) => !r.Passed)
    .map((r) => r.Message);

  return {
    isCorrect: allPassed,
    feedback: allPassed
      ? 'All test cases passed.'
      : failedMessages.join(' | '),
    results,
  };
};

const formatSubmission = (row) => ({
  SubmissionID: row.SubmissionID,
  SubmittedCode: row.SubmittedCode,
  IsCorrect: Boolean(row.IsCorrect),
  Feedback: row.Feedback,
  SubmittedAt: row.SubmittedAt,
  UserID: row.UserID,
  ExerciseID: row.ExerciseID,
  ...(row.StudentName ? { StudentName: row.StudentName } : {}),
  ...(row.ExerciseTitle ? { ExerciseTitle: row.ExerciseTitle } : {}),
  ...(row.LessonID !== undefined ? { LessonID: row.LessonID } : {}),
  ...(row.ModuleID !== undefined ? { ModuleID: row.ModuleID } : {}),
  ...(row.CourseID !== undefined ? { CourseID: row.CourseID } : {}),
  ...(row.CategoryID !== undefined ? { CategoryID: row.CategoryID } : {}),
});

/* ------------------------------ handlers ------------------------------ */

// POST /api/exercises/:exerciseId/submissions
const createSubmission = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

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

    if (!canManage) {
      const enrolled = await hasActiveEnrollment(userId, hierarchy.CourseID);
      if (!enrolled) {
        return fail(
          res,
          403,
          'You must be enrolled in this course to submit an exercise attempt.'
        );
      }
    }

    const submittedCode = pickString(
      req.body,
      'SubmittedCode',
      'submittedCode',
      'Code',
      'code'
    );
    if (!submittedCode) {
      return fail(res, 400, 'SubmittedCode is required.');
    }

    const evaluation = await evaluateSubmission(exerciseId, submittedCode);
    const customFeedback = pickString(req.body, 'Feedback', 'feedback');
    const feedback = customFeedback || evaluation.feedback;

    const [result] = await db.query(
      `INSERT INTO Exercise_Submission
         (SubmittedCode, IsCorrect, Feedback, UserID, ExerciseID)
       VALUES (?, ?, ?, ?, ?)`,
      [submittedCode, evaluation.isCorrect, feedback, userId, exerciseId]
    );

    const [rows] = await db.query(
      `SELECT es.SubmissionID,
              es.SubmittedCode,
              es.IsCorrect,
              es.Feedback,
              es.SubmittedAt,
              es.UserID,
              es.ExerciseID,
              ex.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Exercise_Submission es
       JOIN Exercise ex ON es.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE es.SubmissionID = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Exercise submission recorded.',
      submission: formatSubmission(rows[0]),
      testResults: evaluation.results,
    });
  } catch (error) {
    return serverError(res, error, 'submit exercise attempt');
  }
};

// GET /api/exercises/:exerciseId/submissions
const listExerciseSubmissions = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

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
    const targetUserId = toId(req.query.userId ?? req.query.UserID);

    const conditions = ['es.ExerciseID = ?'];
    const params = [exerciseId];

    if (!canManage) {
      conditions.push('es.UserID = ?');
      params.push(actorId);
    } else if (targetUserId) {
      conditions.push('es.UserID = ?');
      params.push(targetUserId);
    }

    const [submissions] = await db.query(
      `SELECT es.SubmissionID,
              es.SubmittedCode,
              es.IsCorrect,
              es.Feedback,
              es.SubmittedAt,
              es.UserID,
              u.FullName AS StudentName,
              es.ExerciseID,
              ex.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Exercise_Submission es
       JOIN Users u ON es.UserID = u.UserID
       JOIN Exercise ex ON es.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE ${conditions.join(' AND ')}
       ORDER BY es.SubmittedAt DESC, es.SubmissionID DESC`,
      params
    );

    return res.status(200).json({
      success: true,
      courseId: hierarchy.CourseID,
      categoryId: hierarchy.CategoryID,
      moduleId: hierarchy.ModuleID,
      lessonId: hierarchy.LessonID,
      exerciseId,
      count: submissions.length,
      submissions: submissions.map(formatSubmission),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve exercise submissions');
  }
};

// GET /api/submissions/:submissionId
const getSubmissionById = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const submissionId = toId(req.params.submissionId);
    if (!submissionId) {
      return fail(res, 400, 'Valid numeric submissionId is required.');
    }

    const [rows] = await db.query(
      `SELECT es.SubmissionID,
              es.SubmittedCode,
              es.IsCorrect,
              es.Feedback,
              es.SubmittedAt,
              es.UserID,
              u.FullName AS StudentName,
              es.ExerciseID,
              ex.Title AS ExerciseTitle,
              ex.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID,
              c.InstructorID
       FROM Exercise_Submission es
       JOIN Users u ON es.UserID = u.UserID
       JOIN Exercise ex ON es.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE es.SubmissionID = ?`,
      [submissionId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Submission not found.');
    }

    const sub = rows[0];
    const canManage = canManageCourse(req.user, sub);
    if (!canManage && Number(sub.UserID) !== actorId) {
      return fail(res, 403, 'You are not allowed to view this submission.');
    }

    const { InstructorID, ...clean } = sub;

    return res.status(200).json({
      success: true,
      submission: formatSubmission(clean),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve submission');
  }
};

// PUT /api/submissions/:submissionId/review
const reviewSubmission = async (req, res) => {
  try {
    const submissionId = toId(req.params.submissionId);
    if (!submissionId) {
      return fail(res, 400, 'Valid numeric submissionId is required.');
    }

    const [rows] = await db.query(
      `SELECT es.SubmissionID,
              es.SubmittedCode,
              es.IsCorrect,
              es.Feedback,
              es.SubmittedAt,
              es.UserID,
              es.ExerciseID,
              ex.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID,
              c.InstructorID
       FROM Exercise_Submission es
       JOIN Exercise ex ON es.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE es.SubmissionID = ?`,
      [submissionId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Submission not found.');
    }

    const existing = rows[0];
    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only review submissions for your own courses.'
      );
    }

    const isCorrect = hasKey(req.body, 'IsCorrect', 'isCorrect')
      ? Boolean(req.body.IsCorrect ?? req.body.isCorrect)
      : Boolean(existing.IsCorrect);

    const feedback = hasKey(req.body, 'Feedback', 'feedback')
      ? pickString(req.body, 'Feedback', 'feedback') || null
      : existing.Feedback;

    await db.query(
      `UPDATE Exercise_Submission
       SET IsCorrect = ?, Feedback = ?
       WHERE SubmissionID = ?`,
      [isCorrect, feedback, submissionId]
    );

    const [updatedRows] = await db.query(
      `SELECT es.SubmissionID,
              es.SubmittedCode,
              es.IsCorrect,
              es.Feedback,
              es.SubmittedAt,
              es.UserID,
              es.ExerciseID,
              ex.LessonID,
              l.ModuleID,
              m.CourseID,
              c.CategoryID
       FROM Exercise_Submission es
       JOIN Exercise ex ON es.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE es.SubmissionID = ?`,
      [submissionId]
    );

    return res.status(200).json({
      success: true,
      message: 'Submission review saved.',
      submission: formatSubmission(updatedRows[0]),
    });
  } catch (error) {
    return serverError(res, error, 'review submission');
  }
};

// DELETE /api/submissions/:submissionId
const deleteSubmission = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const submissionId = toId(req.params.submissionId);
    if (!submissionId) {
      return fail(res, 400, 'Valid numeric submissionId is required.');
    }

    const [rows] = await db.query(
      `SELECT es.SubmissionID, es.UserID, c.InstructorID
       FROM Exercise_Submission es
       JOIN Exercise ex ON es.ExerciseID = ex.ExerciseID
       JOIN Lesson l ON ex.LessonID = l.LessonID
       JOIN Module m ON l.ModuleID = m.ModuleID
       JOIN Course c ON m.CourseID = c.CourseID
       WHERE es.SubmissionID = ?`,
      [submissionId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Submission not found.');
    }

    const sub = rows[0];
    const canManage = canManageCourse(req.user, sub);
    const isOwner = Number(sub.UserID) === actorId;
    const isAdmin = getRoleName(req.user) === 'administrator';

    if (!canManage && !isOwner && !isAdmin) {
      return fail(res, 403, 'You are not allowed to delete this submission.');
    }

    await db.query('DELETE FROM Exercise_Submission WHERE SubmissionID = ?', [
      submissionId,
    ]);

    return res.status(200).json({
      success: true,
      message: 'Submission deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete submission');
  }
};

module.exports = {
  createSubmission,
  listExerciseSubmissions,
  getSubmissionById,
  reviewSubmission,
  deleteSubmission,
};