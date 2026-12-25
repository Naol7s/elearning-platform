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

const toPositiveInt = (value, fallback = null) => {
  if (value === undefined || value === null || value === '') return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : NaN;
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

const getUserId = (user) => toId(user?.UserID ?? user?.userId ?? user?.id);

const QUESTION_TYPES = new Map([
  ['multiplechoice', 'MultipleChoice'],
  ['truefalse', 'TrueFalse'],
  ['shortanswer', 'ShortAnswer'],
]);

const normalizeQuestionType = (value, fallback = 'MultipleChoice') => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return fallback;
  }
  return QUESTION_TYPES.get(String(value).trim().toLowerCase()) || null;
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

const loadQuizContext = async (res, quizId, expectedCourseId = null) => {
  const [rows] = await db.query(
    `SELECT q.QuizID,
            q.Title,
            q.PassMark,
            q.TimeLimitMinutes,
            q.CourseID,
            c.CategoryID,
            cat.Name AS CategoryName,
            c.InstructorID,
            c.IsPublished AS CoursePublished
     FROM Quiz q
     JOIN Course c ON q.CourseID = c.CourseID
     JOIN Category cat ON c.CategoryID = cat.CategoryID
     WHERE q.QuizID = ?`,
    [quizId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Quiz not found.');
    return null;
  }

  const quiz = rows[0];
  if (expectedCourseId && quiz.CourseID !== expectedCourseId) {
    fail(res, 404, 'Quiz does not belong to the specified course.');
    return null;
  }
  return quiz;
};

const loadQuestionContext = async (res, questionId, expectedQuizId = null) => {
  const [rows] = await db.query(
    `SELECT qs.QuestionID,
            qs.QuizID,
            qs.QuestionText,
            qs.QuestionType,
            qs.CorrectAnswer,
            qs.Points,
            q.CourseID,
            c.CategoryID,
            c.InstructorID,
            c.IsPublished AS CoursePublished
     FROM Question qs
     JOIN Quiz q ON qs.QuizID = q.QuizID
     JOIN Course c ON q.CourseID = c.CourseID
     WHERE qs.QuestionID = ?`,
    [questionId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Question not found.');
    return null;
  }

  const question = rows[0];
  if (expectedQuizId && question.QuizID !== expectedQuizId) {
    fail(res, 404, 'Question does not belong to the specified quiz.');
    return null;
  }
  return question;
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

const fetchQuestionsWithOptions = async (quizId, canManage) => {
  const [questions] = await db.query(
    `SELECT QuestionID, QuizID, QuestionText, QuestionType, CorrectAnswer, Points
     FROM Question
     WHERE QuizID = ?
     ORDER BY QuestionID ASC`,
    [quizId]
  );

  if (questions.length === 0) return [];

  const questionIds = questions.map((q) => q.QuestionID);
  const placeholders = questionIds.map(() => '?').join(', ');
  const [options] = await db.query(
    `SELECT OptionID, QuestionID, OptionText, IsCorrect
     FROM Question_Option
     WHERE QuestionID IN (${placeholders})
     ORDER BY OptionID ASC`,
    questionIds
  );

  const optionsByQuestion = new Map();
  for (const opt of options) {
    const formatted = canManage
      ? {
          OptionID: opt.OptionID,
          QuestionID: opt.QuestionID,
          OptionText: opt.OptionText,
          IsCorrect: Boolean(opt.IsCorrect),
        }
      : {
          OptionID: opt.OptionID,
          QuestionID: opt.QuestionID,
          OptionText: opt.OptionText,
        };
    if (!optionsByQuestion.has(opt.QuestionID)) {
      optionsByQuestion.set(opt.QuestionID, []);
    }
    optionsByQuestion.get(opt.QuestionID).push(formatted);
  }

  return questions.map((q) => ({
    QuestionID: q.QuestionID,
    QuizID: q.QuizID,
    QuestionText: q.QuestionText,
    QuestionType: q.QuestionType,
    Points: Number(q.Points),
    ...(canManage ? { CorrectAnswer: q.CorrectAnswer } : {}),
    options: optionsByQuestion.get(q.QuestionID) ?? [],
  }));
};

const formatAttemptRow = (row, extra = {}) => ({
  AttemptID: row.AttemptID,
  Score: row.Score !== null && row.Score !== undefined ? Number(row.Score) : null,
  IsPassed:
    row.IsPassed !== null && row.IsPassed !== undefined
      ? Boolean(row.IsPassed)
      : null,
  StartedAt: row.StartedAt,
  SubmittedAt: row.SubmittedAt,
  UserID: row.UserID,
  QuizID: row.QuizID,
  ...extra,
});

const TIME_LIMIT_GRACE_SECONDS = 5;

const getTimeLimitMinutes = (quiz) => {
  if (quiz?.TimeLimitMinutes === null || quiz?.TimeLimitMinutes === undefined) {
    return null;
  }
  const n = Number(quiz.TimeLimitMinutes);
  return Number.isFinite(n) && n > 0 ? n : null;
};

const isExpired = (startedAt, timeLimitMinutes) => {
  if (!timeLimitMinutes || !startedAt) return false;
  const startMs = new Date(startedAt).getTime();
  if (Number.isNaN(startMs)) return false;
  const deadlineMs =
    startMs + timeLimitMinutes * 60 * 1000 + TIME_LIMIT_GRACE_SECONDS * 1000;
  return Date.now() > deadlineMs;
};

/* ---------------------------- Quiz handlers ---------------------------- */

// GET /api/courses/:courseId/quizzes
const listCourseQuizzes = async (req, res) => {
  try {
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

    const [quizzes] = await db.query(
      `SELECT q.QuizID,
              q.Title,
              q.PassMark,
              q.TimeLimitMinutes,
              q.CourseID,
              COUNT(qs.QuestionID) AS QuestionCount,
              COALESCE(SUM(qs.Points), 0) AS TotalPoints
       FROM Quiz q
       LEFT JOIN Question qs ON qs.QuizID = q.QuizID
       WHERE q.CourseID = ?
       GROUP BY q.QuizID, q.Title, q.PassMark, q.TimeLimitMinutes, q.CourseID
       ORDER BY q.QuizID ASC`,
      [courseId]
    );

    return res.status(200).json({
      success: true,
      courseId,
      categoryId: course.CategoryID,
      count: quizzes.length,
      quizzes: quizzes.map((q) => ({
        QuizID: q.QuizID,
        Title: q.Title,
        PassMark: Number(q.PassMark),
        TimeLimitMinutes:
          q.TimeLimitMinutes !== null ? Number(q.TimeLimitMinutes) : null,
        CourseID: q.CourseID,
        CategoryID: course.CategoryID,
        QuestionCount: Number(q.QuestionCount),
        TotalPoints: Number(q.TotalPoints),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve course quizzes');
  }
};

// GET /api/quizzes/:quizId
const getQuizById = async (req, res) => {
  try {
    const quizId = toId(req.params.quizId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);

    if (!quizId) {
      return fail(res, 400, 'Valid numeric quizId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const quiz = await loadQuizContext(res, quizId, paramCourseId);
    if (!quiz) return;

    const canManage = canManageCourse(req.user, quiz);
    if (!quiz.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const questions = await fetchQuestionsWithOptions(quizId, canManage);

    return res.status(200).json({
      success: true,
      quiz: {
        QuizID: quiz.QuizID,
        Title: quiz.Title,
        PassMark: Number(quiz.PassMark),
        TimeLimitMinutes:
          quiz.TimeLimitMinutes !== null ? Number(quiz.TimeLimitMinutes) : null,
        CourseID: quiz.CourseID,
        CategoryID: quiz.CategoryID,
        CategoryName: quiz.CategoryName,
        questions,
      },
    });
  } catch (error) {
    return serverError(res, error, 'retrieve quiz');
  }
};

// POST /api/courses/:courseId/quizzes
const createQuiz = async (req, res) => {
  try {
    const courseId = req.courseId ?? toId(req.params.courseId);
    if (!courseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const course = await loadCourseContext(res, courseId);
    if (!course) return;

    if (!canManageCourse(req.user, course)) {
      return fail(res, 403, 'You can only create quizzes for your own courses.');
    }

    const title = pickString(req.body, 'Title', 'title');
    if (!title) {
      return fail(res, 400, 'Quiz title is required.');
    }

    let passMark = 50;
    if (hasKey(req.body, 'PassMark', 'passMark')) {
      const rawMark = Number(req.body.PassMark ?? req.body.passMark);
      if (Number.isNaN(rawMark) || rawMark < 0 || rawMark > 100) {
        return fail(res, 400, 'PassMark must be a number between 0 and 100.');
      }
      passMark = Math.round(rawMark);
    }

    const timeLimitMinutes = toPositiveInt(
      req.body.TimeLimitMinutes ?? req.body.timeLimitMinutes,
      null
    );
    if (Number.isNaN(timeLimitMinutes)) {
      return fail(
        res,
        400,
        'TimeLimitMinutes must be a positive integer or null.'
      );
    }

    const [result] = await db.query(
      `INSERT INTO Quiz (Title, PassMark, TimeLimitMinutes, CourseID)
       VALUES (?, ?, ?, ?)`,
      [title, passMark, timeLimitMinutes, courseId]
    );

    const created = await loadQuizContext(res, result.insertId);

    return res.status(201).json({
      success: true,
      message: 'Quiz created successfully.',
      quiz: {
        QuizID: created.QuizID,
        Title: created.Title,
        PassMark: Number(created.PassMark),
        TimeLimitMinutes:
          created.TimeLimitMinutes !== null
            ? Number(created.TimeLimitMinutes)
            : null,
        CourseID: created.CourseID,
        CategoryID: created.CategoryID,
      },
    });
  } catch (error) {
    return serverError(res, error, 'create quiz');
  }
};

// PUT /api/quizzes/:quizId
const updateQuiz = async (req, res) => {
  try {
    const quizId = toId(req.params.quizId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);

    if (!quizId) {
      return fail(res, 400, 'Valid numeric quizId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const existing = await loadQuizContext(res, quizId, paramCourseId);
    if (!existing) return;

    if (!canManageCourse(req.user, existing)) {
      return fail(res, 403, 'You can only update quizzes in your own courses.');
    }

    const title = hasKey(req.body, 'Title', 'title')
      ? pickString(req.body, 'Title', 'title')
      : existing.Title;
    if (!title) {
      return fail(res, 400, 'Quiz title cannot be empty.');
    }

    let passMark = Number(existing.PassMark);
    if (hasKey(req.body, 'PassMark', 'passMark')) {
      const rawMark = Number(req.body.PassMark ?? req.body.passMark);
      if (Number.isNaN(rawMark) || rawMark < 0 || rawMark > 100) {
        return fail(res, 400, 'PassMark must be a number between 0 and 100.');
      }
      passMark = Math.round(rawMark);
    }

    let timeLimitMinutes = existing.TimeLimitMinutes;
    if (hasKey(req.body, 'TimeLimitMinutes', 'timeLimitMinutes')) {
      const nextLimit = toPositiveInt(
        req.body.TimeLimitMinutes ?? req.body.timeLimitMinutes,
        null
      );
      if (Number.isNaN(nextLimit)) {
        return fail(
          res,
          400,
          'TimeLimitMinutes must be a positive integer or null.'
        );
      }
      timeLimitMinutes = nextLimit;
    }

    await db.query(
      `UPDATE Quiz
       SET Title = ?, PassMark = ?, TimeLimitMinutes = ?
       WHERE QuizID = ?`,
      [title, passMark, timeLimitMinutes, quizId]
    );

    const updated = await loadQuizContext(res, quizId);

    return res.status(200).json({
      success: true,
      message: 'Quiz updated successfully.',
      quiz: {
        QuizID: updated.QuizID,
        Title: updated.Title,
        PassMark: Number(updated.PassMark),
        TimeLimitMinutes:
          updated.TimeLimitMinutes !== null
            ? Number(updated.TimeLimitMinutes)
            : null,
        CourseID: updated.CourseID,
        CategoryID: updated.CategoryID,
      },
    });
  } catch (error) {
    return serverError(res, error, 'update quiz');
  }
};

// DELETE /api/quizzes/:quizId
const deleteQuiz = async (req, res) => {
  try {
    const quizId = toId(req.params.quizId);
    const paramCourseId =
      req.courseId ??
      (req.params.courseId !== undefined ? toId(req.params.courseId) : null);

    if (!quizId) {
      return fail(res, 400, 'Valid numeric quizId is required.');
    }
    if (req.params.courseId !== undefined && !paramCourseId) {
      return fail(res, 400, 'Valid numeric courseId is required.');
    }

    const existing = await loadQuizContext(res, quizId, paramCourseId);
    if (!existing) return;

    if (!canManageCourse(req.user, existing)) {
      return fail(res, 403, 'You can only delete quizzes from your own courses.');
    }

    await db.query('DELETE FROM Quiz WHERE QuizID = ?', [quizId]);

    return res.status(200).json({
      success: true,
      message: 'Quiz deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete quiz');
  }
};

/* ----------------------- Question & Option handlers ----------------------- */

// POST /api/quizzes/:quizId/questions
const createQuestion = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const quizId = toId(req.params.quizId);
    if (!quizId) {
      conn.release();
      return fail(res, 400, 'Valid numeric quizId is required.');
    }

    const quiz = await loadQuizContext(res, quizId);
    if (!quiz) {
      conn.release();
      return;
    }

    if (!canManageCourse(req.user, quiz)) {
      conn.release();
      return fail(
        res,
        403,
        'You can only add questions to quizzes in your own courses.'
      );
    }

    const questionText = pickString(
      req.body,
      'QuestionText',
      'questionText',
      'Prompt',
      'prompt'
    );
    if (!questionText) {
      conn.release();
      return fail(res, 400, 'QuestionText is required.');
    }

    const questionType = normalizeQuestionType(
      req.body.QuestionType ?? req.body.questionType,
      'MultipleChoice'
    );
    if (!questionType) {
      conn.release();
      return fail(
        res,
        400,
        'QuestionType must be MultipleChoice, TrueFalse, or ShortAnswer.'
      );
    }

    let points = 1;
    if (hasKey(req.body, 'Points', 'points')) {
      const rawPoints = Number(req.body.Points ?? req.body.points);
      if (!Number.isInteger(rawPoints) || rawPoints <= 0) {
        conn.release();
        return fail(res, 400, 'Points must be a positive integer.');
      }
      points = rawPoints;
    }

    const correctAnswer =
      pickString(req.body, 'CorrectAnswer', 'correctAnswer') || null;

    await conn.beginTransaction();

    const [result] = await conn.query(
      `INSERT INTO Question (QuestionText, QuestionType, CorrectAnswer, Points, QuizID)
       VALUES (?, ?, ?, ?, ?)`,
      [questionText, questionType, correctAnswer, points, quizId]
    );

    const questionId = result.insertId;

    const rawOptions = Array.isArray(req.body.options)
      ? req.body.options
      : Array.isArray(req.body.Options)
      ? req.body.Options
      : [];

    for (const opt of rawOptions) {
      const optionText = pickString(
        opt,
        'OptionText',
        'optionText',
        'Text',
        'text'
      );
      if (!optionText) continue;
      const isCorrect = Boolean(opt?.IsCorrect ?? opt?.isCorrect ?? false);

      await conn.query(
        `INSERT INTO Question_Option (OptionText, IsCorrect, QuestionID)
         VALUES (?, ?, ?)`,
        [optionText, isCorrect, questionId]
      );
    }

    await conn.commit();
    conn.release();

    const [qRows] = await db.query(
      `SELECT QuestionID, QuizID, QuestionText, QuestionType, CorrectAnswer, Points
       FROM Question
       WHERE QuestionID = ?`,
      [questionId]
    );
    const [optRows] = await db.query(
      `SELECT OptionID, QuestionID, OptionText, IsCorrect
       FROM Question_Option
       WHERE QuestionID = ?
       ORDER BY OptionID ASC`,
      [questionId]
    );

    return res.status(201).json({
      success: true,
      message: 'Question created successfully.',
      question: {
        ...qRows[0],
        Points: Number(qRows[0].Points),
        options: optRows.map((o) => ({ ...o, IsCorrect: Boolean(o.IsCorrect) })),
      },
    });
  } catch (error) {
    try {
      await conn.rollback();
    } catch (_) {}
    conn.release();
    return serverError(res, error, 'create quiz question');
  }
};

// PUT /api/questions/:questionId
const updateQuestion = async (req, res) => {
  try {
    const questionId = toId(req.params.questionId);
    if (!questionId) {
      return fail(res, 400, 'Valid numeric questionId is required.');
    }

    const existing = await loadQuestionContext(res, questionId);
    if (!existing) return;

    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only update questions in your own courses.'
      );
    }

    const questionText = hasKey(
      req.body,
      'QuestionText',
      'questionText',
      'Prompt',
      'prompt'
    )
      ? pickString(req.body, 'QuestionText', 'questionText', 'Prompt', 'prompt')
      : existing.QuestionText;
    if (!questionText) {
      return fail(res, 400, 'QuestionText cannot be empty.');
    }

    let questionType = existing.QuestionType;
    if (hasKey(req.body, 'QuestionType', 'questionType')) {
      const nextType = normalizeQuestionType(
        req.body.QuestionType ?? req.body.questionType,
        null
      );
      if (!nextType) {
        return fail(
          res,
          400,
          'QuestionType must be MultipleChoice, TrueFalse, or ShortAnswer.'
        );
      }
      questionType = nextType;
    }

    let points = Number(existing.Points);
    if (hasKey(req.body, 'Points', 'points')) {
      const rawPoints = Number(req.body.Points ?? req.body.points);
      if (!Number.isInteger(rawPoints) || rawPoints <= 0) {
        return fail(res, 400, 'Points must be a positive integer.');
      }
      points = rawPoints;
    }

    const correctAnswer = hasKey(req.body, 'CorrectAnswer', 'correctAnswer')
      ? pickString(req.body, 'CorrectAnswer', 'correctAnswer') || null
      : existing.CorrectAnswer;

    await db.query(
      `UPDATE Question
       SET QuestionText = ?, QuestionType = ?, CorrectAnswer = ?, Points = ?
       WHERE QuestionID = ?`,
      [questionText, questionType, correctAnswer, points, questionId]
    );

    const [updated] = await db.query(
      `SELECT QuestionID, QuizID, QuestionText, QuestionType, CorrectAnswer, Points
       FROM Question
       WHERE QuestionID = ?`,
      [questionId]
    );

    return res.status(200).json({
      success: true,
      message: 'Question updated successfully.',
      question: {
        ...updated[0],
        Points: Number(updated[0].Points),
      },
    });
  } catch (error) {
    return serverError(res, error, 'update quiz question');
  }
};

// DELETE /api/questions/:questionId
const deleteQuestion = async (req, res) => {
  try {
    const questionId = toId(req.params.questionId);
    if (!questionId) {
      return fail(res, 400, 'Valid numeric questionId is required.');
    }

    const existing = await loadQuestionContext(res, questionId);
    if (!existing) return;

    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only delete questions from your own courses.'
      );
    }

    await db.query('DELETE FROM Question WHERE QuestionID = ?', [questionId]);

    return res.status(200).json({
      success: true,
      message: 'Question deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete quiz question');
  }
};

// POST /api/questions/:questionId/options
const createOption = async (req, res) => {
  try {
    const questionId = toId(req.params.questionId);
    if (!questionId) {
      return fail(res, 400, 'Valid numeric questionId is required.');
    }

    const question = await loadQuestionContext(res, questionId);
    if (!question) return;

    if (!canManageCourse(req.user, question)) {
      return fail(
        res,
        403,
        'You can only add options to questions in your own courses.'
      );
    }

    const optionText = pickString(
      req.body,
      'OptionText',
      'optionText',
      'Text',
      'text'
    );
    if (!optionText) {
      return fail(res, 400, 'OptionText is required.');
    }

    const isCorrect = Boolean(req.body.IsCorrect ?? req.body.isCorrect ?? false);

    const [result] = await db.query(
      `INSERT INTO Question_Option (OptionText, IsCorrect, QuestionID)
       VALUES (?, ?, ?)`,
      [optionText, isCorrect, questionId]
    );

    const [rows] = await db.query(
      `SELECT OptionID, QuestionID, OptionText, IsCorrect
       FROM Question_Option
       WHERE OptionID = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: 'Option created successfully.',
      option: {
        ...rows[0],
        IsCorrect: Boolean(rows[0].IsCorrect),
      },
    });
  } catch (error) {
    return serverError(res, error, 'create quiz option');
  }
};

// PUT /api/options/:optionId
const updateOption = async (req, res) => {
  try {
    const optionId = toId(req.params.optionId);
    if (!optionId) {
      return fail(res, 400, 'Valid numeric optionId is required.');
    }

    const [rows] = await db.query(
      `SELECT qo.OptionID,
              qo.QuestionID,
              qo.OptionText,
              qo.IsCorrect,
              c.InstructorID
       FROM Question_Option qo
       JOIN Question qs ON qo.QuestionID = qs.QuestionID
       JOIN Quiz q ON qs.QuizID = q.QuizID
       JOIN Course c ON q.CourseID = c.CourseID
       WHERE qo.OptionID = ?`,
      [optionId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Question option not found.');
    }

    const existing = rows[0];
    if (!canManageCourse(req.user, existing)) {
      return fail(
        res,
        403,
        'You can only update options in your own courses.'
      );
    }

    const optionText = hasKey(
      req.body,
      'OptionText',
      'optionText',
      'Text',
      'text'
    )
      ? pickString(req.body, 'OptionText', 'optionText', 'Text', 'text')
      : existing.OptionText;
    if (!optionText) {
      return fail(res, 400, 'OptionText cannot be empty.');
    }

    const isCorrect = hasKey(req.body, 'IsCorrect', 'isCorrect')
      ? Boolean(req.body.IsCorrect ?? req.body.isCorrect)
      : Boolean(existing.IsCorrect);

    await db.query(
      `UPDATE Question_Option
       SET OptionText = ?, IsCorrect = ?
       WHERE OptionID = ?`,
      [optionText, isCorrect, optionId]
    );

    const [updated] = await db.query(
      `SELECT OptionID, QuestionID, OptionText, IsCorrect
       FROM Question_Option
       WHERE OptionID = ?`,
      [optionId]
    );

    return res.status(200).json({
      success: true,
      message: 'Option updated successfully.',
      option: {
        ...updated[0],
        IsCorrect: Boolean(updated[0].IsCorrect),
      },
    });
  } catch (error) {
    return serverError(res, error, 'update quiz option');
  }
};

// DELETE /api/options/:optionId
const deleteOption = async (req, res) => {
  try {
    const optionId = toId(req.params.optionId);
    if (!optionId) {
      return fail(res, 400, 'Valid numeric optionId is required.');
    }

    const [rows] = await db.query(
      `SELECT qo.OptionID, c.InstructorID
       FROM Question_Option qo
       JOIN Question qs ON qo.QuestionID = qs.QuestionID
       JOIN Quiz q ON qs.QuizID = q.QuizID
       JOIN Course c ON q.CourseID = c.CourseID
       WHERE qo.OptionID = ?`,
      [optionId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Question option not found.');
    }

    if (!canManageCourse(req.user, rows[0])) {
      return fail(
        res,
        403,
        'You can only delete options from your own courses.'
      );
    }

    await db.query('DELETE FROM Question_Option WHERE OptionID = ?', [optionId]);

    return res.status(200).json({
      success: true,
      message: 'Option deleted successfully.',
    });
  } catch (error) {
    return serverError(res, error, 'delete quiz option');
  }
};

/* ------------------------- Quiz_Attempt handlers ------------------------- */

// POST /api/quizzes/:quizId/attempts/start
const startQuizAttempt = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      conn.release();
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const quizId = toId(req.params.quizId);
    if (!quizId) {
      conn.release();
      return fail(res, 400, 'Valid numeric quizId is required.');
    }

    const quiz = await loadQuizContext(res, quizId);
    if (!quiz) {
      conn.release();
      return;
    }

    const canManage = canManageCourse(req.user, quiz);
    if (!quiz.CoursePublished && !canManage) {
      conn.release();
      return fail(res, 403, 'This course is not published yet.');
    }

    if (!canManage) {
      const enrolled = await hasActiveEnrollment(userId, quiz.CourseID);
      if (!enrolled) {
        conn.release();
        return fail(
          res,
          403,
          'You must be enrolled in this course to start this quiz.'
        );
      }
    }

    const timeLimitMinutes = getTimeLimitMinutes(quiz);

    const [existingRows] = await conn.query(
      `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
       FROM Quiz_Attempt
       WHERE UserID = ? AND QuizID = ? AND SubmittedAt IS NULL
       ORDER BY AttemptID DESC
       LIMIT 1`,
      [userId, quizId]
    );

    if (existingRows.length > 0) {
      const openAttempt = existingRows[0];
      if (!isExpired(openAttempt.StartedAt, timeLimitMinutes)) {
        conn.release();
        return res.status(200).json({
          success: true,
          message: 'Resuming existing quiz attempt.',
          attempt: formatAttemptRow(openAttempt, {
            CourseID: quiz.CourseID,
            CategoryID: quiz.CategoryID,
            PassMark: Number(quiz.PassMark),
            TimeLimitMinutes: timeLimitMinutes,
          }),
        });
      }

      await conn.query(
        `UPDATE Quiz_Attempt
         SET SubmittedAt = CURRENT_TIMESTAMP,
             Score = COALESCE(Score, 0),
             IsPassed = COALESCE(IsPassed, FALSE)
         WHERE AttemptID = ? AND SubmittedAt IS NULL`,
        [openAttempt.AttemptID]
      );
    }

    const [result] = await conn.query(
      `INSERT INTO Quiz_Attempt (Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID)
       VALUES (NULL, NULL, CURRENT_TIMESTAMP, NULL, ?, ?)`,
      [userId, quizId]
    );

    const [rows] = await conn.query(
      `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
       FROM Quiz_Attempt
       WHERE AttemptID = ?`,
      [result.insertId]
    );

    conn.release();

    return res.status(201).json({
      success: true,
      message: 'Quiz attempt started.',
      attempt: formatAttemptRow(rows[0], {
        CourseID: quiz.CourseID,
        CategoryID: quiz.CategoryID,
        PassMark: Number(quiz.PassMark),
        TimeLimitMinutes: timeLimitMinutes,
      }),
    });
  } catch (error) {
    try {
      conn.release();
    } catch (_) {}
    return serverError(res, error, 'start quiz attempt');
  }
};

// POST /api/quizzes/:quizId/attempts
const submitQuizAttempt = async (req, res) => {
  const conn = await db.getConnection();
  let inTransaction = false;
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      conn.release();
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const quizId = toId(req.params.quizId);
    if (!quizId) {
      conn.release();
      return fail(res, 400, 'Valid numeric quizId is required.');
    }

    const quiz = await loadQuizContext(res, quizId);
    if (!quiz) {
      conn.release();
      return;
    }

    const canManage = canManageCourse(req.user, quiz);
    if (!quiz.CoursePublished && !canManage) {
      conn.release();
      return fail(res, 403, 'This course is not published yet.');
    }

    if (!canManage) {
      const enrolled = await hasActiveEnrollment(userId, quiz.CourseID);
      if (!enrolled) {
        conn.release();
        return fail(
          res,
          403,
          'You must be enrolled in this course to attempt this quiz.'
        );
      }
    }

    const requestedAttemptId = toId(
      req.body?.AttemptID ?? req.body?.attemptId ?? req.params?.attemptId
    );

    let attemptRows;
    if (requestedAttemptId) {
      [attemptRows] = await conn.query(
        `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
         FROM Quiz_Attempt
         WHERE AttemptID = ? AND QuizID = ?`,
        [requestedAttemptId, quizId]
      );
      if (attemptRows.length === 0) {
        conn.release();
        return fail(res, 404, 'Quiz attempt not found for this quiz.');
      }
      if (Number(attemptRows[0].UserID) !== Number(userId) && !canManage) {
        conn.release();
        return fail(res, 403, 'You cannot submit another user’s quiz attempt.');
      }
    } else {
      [attemptRows] = await conn.query(
        `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
         FROM Quiz_Attempt
         WHERE UserID = ? AND QuizID = ?
         ORDER BY AttemptID DESC
         LIMIT 1`,
        [userId, quizId]
      );
      if (attemptRows.length === 0) {
        conn.release();
        return fail(
          res,
          400,
          'No quiz attempt found. Start an attempt before submitting.'
        );
      }
    }

    const attempt = attemptRows[0];
    if (attempt.SubmittedAt !== null && attempt.SubmittedAt !== undefined) {
      conn.release();
      return fail(res, 409, 'This quiz attempt has already been submitted.');
    }

    const timeLimitMinutes = getTimeLimitMinutes(quiz);
    if (isExpired(attempt.StartedAt, timeLimitMinutes)) {
      conn.release();
      return fail(res, 409, 'The time limit has passed for this quiz attempt.');
    }

    const rawAnswers = Array.isArray(req.body.answers)
      ? req.body.answers
      : Array.isArray(req.body.Answers)
      ? req.body.Answers
      : [];

    const answerMap = new Map();
    for (const ans of rawAnswers) {
      const qId = toId(ans?.QuestionID ?? ans?.questionId);
      if (!qId) continue;
      answerMap.set(qId, {
        selectedOptionId: toId(
          ans?.SelectedOptionID ??
            ans?.selectedOptionId ??
            ans?.OptionID ??
            ans?.optionId
        ),
        answerText: pickString(
          ans,
          'AnswerText',
          'answerText',
          'Answer',
          'answer'
        ),
      });
    }

    const [questions] = await conn.query(
      `SELECT QuestionID, QuestionType, CorrectAnswer, Points
       FROM Question
       WHERE QuizID = ?`,
      [quizId]
    );

    let earnedPoints = 0;
    let totalPoints = 0;

    for (const q of questions) {
      const qPoints = Number(q.Points) || 0;
      totalPoints += qPoints;

      const submitted = answerMap.get(Number(q.QuestionID));
      let isCorrect = false;

      if (q.QuestionType === 'MultipleChoice') {
        if (submitted?.selectedOptionId) {
          const [opts] = await conn.query(
            `SELECT IsCorrect FROM Question_Option WHERE OptionID = ? AND QuestionID = ?`,
            [submitted.selectedOptionId, q.QuestionID]
          );
          isCorrect = opts.length > 0 && Boolean(opts[0].IsCorrect);
        }
      } else {
        const cleanAns = (submitted?.answerText || '').trim().toLowerCase();
        const expectedAns = String(q.CorrectAnswer || '').trim().toLowerCase();
        isCorrect =
          cleanAns.length > 0 &&
          expectedAns.length > 0 &&
          cleanAns === expectedAns;
      }

      if (isCorrect) {
        earnedPoints += qPoints;
      }
    }

    const score =
      totalPoints > 0
        ? Number(((earnedPoints / totalPoints) * 100).toFixed(2))
        : 0;
    const passMark = Number(quiz.PassMark ?? 50);
    const isPassed = score >= passMark;

    await conn.beginTransaction();
    inTransaction = true;

    const [updateResult] = await conn.query(
      `UPDATE Quiz_Attempt
       SET Score = ?,
           IsPassed = ?,
           SubmittedAt = CURRENT_TIMESTAMP
       WHERE AttemptID = ? AND SubmittedAt IS NULL`,
      [score, isPassed, attempt.AttemptID]
    );

    if (updateResult.affectedRows === 0) {
      await conn.rollback();
      inTransaction = false;
      conn.release();
      return fail(res, 409, 'This quiz attempt has already been submitted.');
    }

    await conn.commit();
    inTransaction = false;

    const [updatedRows] = await conn.query(
      `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
       FROM Quiz_Attempt
       WHERE AttemptID = ?`,
      [attempt.AttemptID]
    );

    conn.release();

    return res.status(201).json({
      success: true,
      message: 'Quiz attempt submitted successfully.',
      attempt: formatAttemptRow(updatedRows[0], {
        CourseID: quiz.CourseID,
        CategoryID: quiz.CategoryID,
        PassMark: passMark,
        TimeLimitMinutes: timeLimitMinutes,
        EarnedPoints: earnedPoints,
        TotalPoints: totalPoints,
      }),
    });
  } catch (error) {
    if (inTransaction) {
      try {
        await conn.rollback();
      } catch (_) {}
    }
    try {
      conn.release();
    } catch (_) {}
    return serverError(res, error, 'submit quiz attempt');
  }
};

// GET /api/quizzes/:quizId/attempts
const listQuizAttempts = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const quizId = toId(req.params.quizId);
    if (!quizId) {
      return fail(res, 400, 'Valid numeric quizId is required.');
    }

    const quiz = await loadQuizContext(res, quizId);
    if (!quiz) return;

    const canManage = canManageCourse(req.user, quiz);
    if (!quiz.CoursePublished && !canManage) {
      return fail(res, 403, 'This course is not published yet.');
    }

    const [rows] = canManage
      ? await db.query(
          `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
           FROM Quiz_Attempt
           WHERE QuizID = ?
           ORDER BY AttemptID DESC`,
          [quizId]
        )
      : await db.query(
          `SELECT AttemptID, Score, IsPassed, StartedAt, SubmittedAt, UserID, QuizID
           FROM Quiz_Attempt
           WHERE QuizID = ? AND UserID = ?
           ORDER BY AttemptID DESC`,
          [quizId, userId]
        );

    return res.status(200).json({
      success: true,
      attempts: rows.map((row) =>
        formatAttemptRow(row, {
          CourseID: quiz.CourseID,
          CategoryID: quiz.CategoryID,
          PassMark: Number(quiz.PassMark),
        })
      ),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve quiz attempts');
  }
};

// GET /api/quizzes/attempts/:attemptId
const getQuizAttemptById = async (req, res) => {
  try {
    const userId = getUserId(req.user);
    if (!userId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const attemptId = toId(req.params.attemptId);
    if (!attemptId) {
      return fail(res, 400, 'Valid numeric attemptId is required.');
    }

    const [rows] = await db.query(
      `SELECT qa.AttemptID, qa.Score, qa.IsPassed, qa.StartedAt, qa.SubmittedAt,
              qa.UserID, qa.QuizID, q.CourseID, q.PassMark, c.InstructorID
       FROM Quiz_Attempt qa
       JOIN Quiz q ON qa.QuizID = q.QuizID
       JOIN Course c ON q.CourseID = c.CourseID
       WHERE qa.AttemptID = ?`,
      [attemptId]
    );

    if (rows.length === 0) {
      return fail(res, 404, 'Quiz attempt not found.');
    }

    const attempt = rows[0];
    if (
      Number(attempt.UserID) !== Number(userId) &&
      !canManageCourse(req.user, attempt)
    ) {
      return fail(res, 403, 'You are not allowed to view this quiz attempt.');
    }

    return res.status(200).json({
      success: true,
      attempt: formatAttemptRow(attempt, {
        CourseID: attempt.CourseID,
        PassMark: Number(attempt.PassMark),
      }),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve quiz attempt');
  }
};

module.exports = {
  listCourseQuizzes,
  getQuizById,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  createOption,
  updateOption,
  deleteOption,
  startQuizAttempt,
  submitQuizAttempt,
  listQuizAttempts,
  getQuizAttemptById,
};