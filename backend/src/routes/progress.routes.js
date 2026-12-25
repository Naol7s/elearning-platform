const express = require('express');
const router = express.Router({ mergeParams: true });

const { authorization } = require('../middlewares/auth.middleware');
const {
  recordLessonVisit,
  updateLessonCompletion,
  getCourseProgress,
  getMyOverallProgress,
} = require('../controllers/progress.controller');

// Overall enrolled progress for the current user (/api/progress/me)
router.get('/me', authorization, getMyOverallProgress);

// Course-level progress breakdown (/api/courses/:courseId/progress)
router.get('/', authorization, getCourseProgress);

// Lesson-level progress tracking (/api/lessons/:lessonId/progress or nested under course/module/lesson)
router.post('/visit', authorization, recordLessonVisit);
router.put('/', authorization, updateLessonCompletion);

module.exports = router;