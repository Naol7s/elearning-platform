const db = require('../config/db');
const { canManageCourse } = require('../middlewares/course.middleware');

/* ------------------------------ helpers ------------------------------ */

const fail = (res, status, message, extra = {}) =>
  res.status(status).json({ success: false, message, ...extra });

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

const loadAttemptWithContext = async (res, attemptId) => {
  const [rows] = await db.query(
    `SELECT qa.AttemptID,
            qa.QuizID,
            qa.UserID,
            qa.Score,
            qa.IsPassed,
            qa.StartedAt,
            qa.SubmittedAt,
            q.Title AS QuizTitle,
            q.PassMark,
            q.CourseID,
            c.InstructorID,
            c.IsPublished AS CoursePublished
     FROM Quiz_Attempt qa
     JOIN Quiz q ON qa.QuizID = q.QuizID
     JOIN Course c ON q.CourseID = c.CourseID
     WHERE qa.AttemptID = ?`,
    [attemptId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Quiz attempt not found.');
    return null;
  }
  return rows[0];
};

const loadQuestionInQuiz = async (res, quizId, questionId) => {
  const [rows] = await db.query(
    `SELECT QuestionID,
            QuizID,
            QuestionText,
            QuestionType,
            CorrectAnswer,
            Points
     FROM Question
     WHERE QuestionID = ? AND QuizID = ?`,
    [questionId, quizId]
  );

  if (rows.length === 0) {
    fail(res, 404, 'Question not found in this quiz.');
    return null;
  }
  return rows[0];
};

// Evaluates a single answer against Question / Question_Option in the schema
const evaluateSingleAnswer = async (
  conn,
  question,
  { selectedOptionId, answerText }
) => {
  const maxPoints = Number(question.Points) || 1;
  const qType = String(question.QuestionType || '');

  if (qType === 'MultipleChoice') {
    if (!selectedOptionId) {
      return {
        selectedOptionId: null,
        answerText: null,
        isCorrect: false,
        pointsEarned: 0,
      };
    }

    const [opts] = await conn.query(
      `SELECT OptionID, QuestionID, OptionText, IsCorrect
       FROM Question_Option
       WHERE OptionID = ? AND QuestionID = ?`,
      [selectedOptionId, question.QuestionID]
    );

    if (opts.length === 0) {
      return {
        error: 'SelectedOptionID does not belong to this question.',
      };
    }

    const isCorrect = Boolean(opts[0].IsCorrect);
    return {
      selectedOptionId: opts[0].OptionID,
      answerText: answerText || null,
      isCorrect,
      pointsEarned: isCorrect ? maxPoints : 0,
    };
  }

  // TrueFalse or ShortAnswer
  const cleanAnswerText = answerText ? String(answerText).trim() : '';
  const expectedText =
    typeof question.CorrectAnswer === 'string'
      ? question.CorrectAnswer.trim()
      : '';

  const isCorrect =
    cleanAnswerText.length > 0 &&
    expectedText.length > 0 &&
    cleanAnswerText.toLowerCase() === expectedText.toLowerCase();

  return {
    selectedOptionId: null,
    answerText: cleanAnswerText || null,
    isCorrect,
    pointsEarned: isCorrect ? maxPoints : 0,
  };
};

// Recomputes Quiz_Attempt.Score and Quiz_Attempt.IsPassed from Question & Quiz_Answer
const recalculateAttemptScore = async (conn, attemptId, quizId, passMark) => {
  const [[totals]] = await conn.query(
    `SELECT COALESCE(SUM(q.Points), 0) AS TotalPoints
     FROM Question q
     WHERE q.QuizID = ?`,
    [quizId]
  );

  const [[earned]] = await conn.query(
    `SELECT COALESCE(SUM(qa_ans.PointsEarned), 0) AS EarnedPoints
     FROM Quiz_Answer qa_ans
     JOIN Question q ON qa_ans.QuestionID = q.QuestionID
     WHERE qa_ans.AttemptID = ? AND q.QuizID = ?`,
    [attemptId, quizId]
  );

  const totalPoints = Number(totals.TotalPoints) || 0;
  const earnedPoints = Number(earned.EarnedPoints) || 0;
  const score =
    totalPoints > 0
      ? Number(((earnedPoints / totalPoints) * 100).toFixed(2))
      : 0;
  const isPassed = score >= Number(passMark ?? 50);

  await conn.query(
    `UPDATE Quiz_Attempt
     SET Score = ?, IsPassed = ?
     WHERE AttemptID = ?`,
    [score, isPassed, attemptId]
  );

  return {
    score,
    isPassed,
    earnedPoints,
    totalPoints,
    passMark: Number(passMark ?? 50),
  };
};

/* ------------------------------ handlers ------------------------------ */

// POST /api/quiz-attempts/:attemptId/answers  (supports single answer object or { answers: [...] })
const upsertAttemptAnswers = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      conn.release();
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const attemptId = toId(req.params.attemptId);
    if (!attemptId) {
      conn.release();
      return fail(res, 400, 'Valid numeric attemptId is required.');
    }

    const attempt = await loadAttemptWithContext(res, attemptId);
    if (!attempt) {
      conn.release();
      return;
    }

    const canManage = canManageCourse(req.user, attempt);
    if (Number(attempt.UserID) !== actorId && !canManage) {
      conn.release();
      return fail(
        res,
        403,
        'You can only submit or update answers for your own quiz attempt.'
      );
    }

    if (attempt.SubmittedAt && !canManage) {
      conn.release();
      return fail(
        res,
        409,
        'This quiz attempt has already been submitted and finalized.'
      );
    }

    const rawItems = Array.isArray(req.body?.answers)
      ? req.body.answers
      : Array.isArray(req.body?.Answers)
      ? req.body.Answers
      : [req.body];

    if (rawItems.length === 0) {
      conn.release();
      return fail(res, 400, 'At least one answer payload is required.');
    }

    await conn.beginTransaction();

    const savedAnswers = [];

    for (const item of rawItems) {
      const questionId = toId(item?.QuestionID ?? item?.questionId);
      if (!questionId) {
        await conn.rollback();
        conn.release();
        return fail(res, 400, 'Valid numeric QuestionID is required.');
      }

      const question = await loadQuestionInQuiz(res, attempt.QuizID, questionId);
      if (!question) {
        await conn.rollback();
        conn.release();
        return;
      }

      const selectedOptionId = toId(
        item?.SelectedOptionID ??
          item?.selectedOptionId ??
          item?.OptionID ??
          item?.optionId
      );
      const answerText = pickString(
        item,
        'AnswerText',
        'answerText',
        'Answer',
        'answer'
      );

      const evaluated = await evaluateSingleAnswer(conn, question, {
        selectedOptionId,
        answerText,
      });

      if (evaluated.error) {
        await conn.rollback();
        conn.release();
        return fail(res, 400, evaluated.error);
      }

      await conn.query(
        `INSERT INTO Quiz_Answer
           (AnswerText, IsCorrect, PointsEarned, AttemptID, QuestionID, SelectedOptionID)
         VALUES (?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           AnswerText = VALUES(AnswerText),
           IsCorrect = VALUES(IsCorrect),
           PointsEarned = VALUES(PointsEarned),
           SelectedOptionID = VALUES(SelectedOptionID)`,
        [
          evaluated.answerText,
          evaluated.isCorrect,
          evaluated.pointsEarned,
          attemptId,
          questionId,
          evaluated.selectedOptionId,
        ]
      );

      const [ansRows] = await conn.query(
        `SELECT AnswerID,
                AnswerText,
                IsCorrect,
                PointsEarned,
                AttemptID,
                QuestionID,
                SelectedOptionID
         FROM Quiz_Answer
         WHERE AttemptID = ? AND QuestionID = ?`,
        [attemptId, questionId]
      );

      savedAnswers.push({
        ...ansRows[0],
        IsCorrect: Boolean(ansRows[0].IsCorrect),
        PointsEarned: Number(ansRows[0].PointsEarned),
      });
    }

    const attemptSummary = await recalculateAttemptScore(
      conn,
      attemptId,
      attempt.QuizID,
      attempt.PassMark
    );

    await conn.commit();
    conn.release();

    return res.status(200).json({
      success: true,
      message: 'Quiz answer(s) saved and evaluated.',
      answers: savedAnswers,
      attemptSummary,
    });
  } catch (error) {
    try {
      await conn.rollback();
    } catch (_) {}
    conn.release();
    return serverError(res, error, 'save quiz answers');
  }
};

// GET /api/quiz-attempts/:attemptId/answers
const listAttemptAnswers = async (req, res) => {
  try {
    const actorId = getUserId(req.user);
    if (!actorId) {
      return fail(res, 401, 'Authenticated user ID is missing.');
    }

    const attemptId = toId(req.params.attemptId);
    if (!attemptId) {
      return fail(res, 400, 'Valid numeric attemptId is required.');
    }

    const attempt = await loadAttemptWithContext(res, attemptId);
    if (!attempt) return;

    const canManage = canManageCourse(req.user, attempt);
    if (Number(attempt.UserID) !== actorId && !canManage) {
      return fail(res, 403, 'You are not authorized to view these quiz answers.');
    }

    const [rows] = await db.query(
      `SELECT qa_ans.AnswerID,
              qa_ans.AnswerText,
              qa_ans.IsCorrect,
              qa_ans.PointsEarned,
              qa_ans.AttemptID,
              qa_ans.QuestionID,
              qa_ans.SelectedOptionID,
              q.QuestionText,
              q.QuestionType,
              q.Points AS MaxPoints,
              q.CorrectAnswer,
              qo.OptionText AS SelectedOptionText
       FROM Quiz_Answer qa_ans
       JOIN Question q ON qa_ans.QuestionID = q.QuestionID
       LEFT JOIN Question_Option qo ON qa_ans.SelectedOptionID = qo.OptionID
       WHERE qa_ans.AttemptID = ?
       ORDER BY q.QuestionID ASC`,
      [attemptId]
    );

    return res.status(200).json({
      success: true,
      attemptId,
      quizId: attempt.QuizID,
      count: rows.length,
      answers: rows.map((r) => ({
        AnswerID: r.AnswerID,
        AnswerText: r.AnswerText,
        IsCorrect: Boolean(r.IsCorrect),
        PointsEarned: Number(r.PointsEarned),
        AttemptID: r.AttemptID,
        QuestionID: r.QuestionID,
        SelectedOptionID: r.SelectedOptionID,
        SelectedOptionText: r.SelectedOptionText || null,
        QuestionText: r.QuestionText,
        QuestionType: r.QuestionType,
        MaxPoints: Number(r.MaxPoints),
        ...(canManage ? { CorrectAnswer: r.CorrectAnswer } : {}),
      })),
    });
  } catch (error) {
    return serverError(res, error, 'retrieve quiz answers');
  }
};

// PUT /api/quiz-answers/:answerId/grade  (Instructor/Admin override for ShortAnswer or manual grading)
const gradeQuizAnswer = async (req, res) => {
  const conn = await db.getConnection();
  try {
    const answerId = toId(req.params.answerId);
    if (!answerId) {
      conn.release();
      return fail(res, 400, 'Valid numeric answerId is required.');
    }

    const [rows] = await conn.query(
      `SELECT qa_ans.AnswerID,
              qa_ans.AnswerText,
              qa_ans.IsCorrect,
              qa_ans.PointsEarned,
              qa_ans.AttemptID,
              qa_ans.QuestionID,
              qa_ans.SelectedOptionID,
              q.QuizID,
              q.Points AS MaxPoints,
              qu.PassMark,
              qu.CourseID,
              c.InstructorID
       FROM Quiz_Answer qa_ans
       JOIN Question q ON qa_ans.QuestionID = q.QuestionID
       JOIN Quiz qu ON q.QuizID = qu.QuizID
       JOIN Course c ON qu.CourseID = c.CourseID
       WHERE qa_ans.AnswerID = ?`,
      [answerId]
    );

    if (rows.length === 0) {
      conn.release();
      return fail(res, 404, 'Quiz answer not found.');
    }

    const existing = rows[0];
    if (!canManageCourse(req.user, existing)) {
      conn.release();
      return fail(
        res,
        403,
        'You can only grade answers for quizzes in your own courses.'
      );
    }

    const maxPoints = Number(existing.MaxPoints) || 1;
    let pointsEarned = Number(existing.PointsEarned);

    if (hasKey(req.body, 'PointsEarned', 'pointsEarned', 'Points', 'points')) {
      const rawPoints = Number(
        req.body.PointsEarned ??
          req.body.pointsEarned ??
          req.body.Points ??
          req.body.points
      );
      if (Number.isNaN(rawPoints) || rawPoints < 0 || rawPoints > maxPoints) {
        conn.release();
        return fail(
          res,
          400,
          `PointsEarned must be a number between 0 and ${maxPoints}.`
        );
      }
      pointsEarned = Math.round(rawPoints);
    }

    let isCorrect = Boolean(existing.IsCorrect);
    if (hasKey(req.body, 'IsCorrect', 'isCorrect')) {
      isCorrect = Boolean(req.body.IsCorrect ?? req.body.isCorrect);
      if (!hasKey(req.body, 'PointsEarned', 'pointsEarned', 'Points', 'points')) {
        pointsEarned = isCorrect ? maxPoints : 0;
      }
    } else if (hasKey(req.body, 'PointsEarned', 'pointsEarned', 'Points', 'points')) {
      isCorrect = pointsEarned > 0;
    }

    await conn.beginTransaction();

    await conn.query(
      `UPDATE Quiz_Answer
       SET IsCorrect = ?, PointsEarned = ?
       WHERE AnswerID = ?`,
      [isCorrect, pointsEarned, answerId]
    );

    const attemptSummary = await recalculateAttemptScore(
      conn,
      existing.AttemptID,
      existing.QuizID,
      existing.PassMark
    );

    await conn.commit();
    conn.release();

    return res.status(200).json({
      success: true,
      message: 'Quiz answer grade updated.',
      answer: {
        AnswerID: existing.AnswerID,
        AttemptID: existing.AttemptID,
        QuestionID: existing.QuestionID,
        SelectedOptionID: existing.SelectedOptionID,
        AnswerText: existing.AnswerText,
        IsCorrect: isCorrect,
        PointsEarned: pointsEarned,
      },
      attemptSummary,
    });
  } catch (error) {
    try {
      await conn.rollback();
    } catch (_) {}
    conn.release();
    return serverError(res, error, 'grade quiz answer');
  }
};

module.exports = {
  upsertAttemptAnswers,
  listAttemptAnswers,
  gradeQuizAnswer,
};