require('./config/env.js');

const express = require('express');

const cors = require('cors');

const {PORT} = require('./config/env.js');

// const db = require('./config/db.js');
// const logger = require('./middlewares/logger');
const authRoutes = require('./routes/auth.routes.js');
const adminRoutes = require('./routes/admin.routes.js');
const roleRoutes = require('./routes/roles.routes.js');
// const courseRoutes = require('./routes/course.route.js');
const profileRoutes = require('./routes/profile.routes.js');
const categoryRoutes = require('./routes/category.routes.js');
const courseRoutes = require('./routes/course.route.js');
const moduleRoutes = require('./routes/module.routes.js');
const lessonRoutes = require('./routes/lesson.routes.js');
const instructorRoutes = require('./routes/instructor.routes.js');
const exerciseSubmissionRoutes = require('./routes/exerciseSubmission.routes');
const exerciseRoutes = require('./routes/exercise.routes.js');
const progressRoutes = require('./routes/progress.routes.js');
const learningMaterialRoutes = require('./routes/learningMaterial.routes.js');
// const instructorApplicationRoutes = require('./routes/instructorApplication.routes.js');
const certificateRoutes = require('./routes/certificate.routes.js');
const courseReviewRoutes = require('./routes/courseReview.routes.js');
const reportedContentRoutes = require('./routes/reportedContent.routes.js');
const quizAnswerRoutes = require('./routes/quizAnswer.routes');
const enrollmentRoutes = require('./routes/enrollment.routes');
const quizRoutes = require('./routes/quiz.routes');








// const db = require('./config/db.js')

//import our custom middleware and routes


// initialize the express app
const app = express();
// const PORT = 4000;

//==GLOBAL MIDDLEWARES==
app.use(cors()); // Allow cross-origin requests
app.use(express.json()); // Automatically parse JSON payloads in requests
// app.use(logger); // Our custom middleware that logs every request

//ROUTES HANDLING

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('api/roles', roleRoutes);
app.use('/api/admin/roles', roleRoutes);
// app.use('/api/courses', courseRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/categories', categoryRoutes);
// 2. Courses
app.use('/api/courses', courseRoutes);

// 3. Modules (nested under Course + direct Module endpoints)
app.use('/api/courses/:courseId/modules', moduleRoutes);
app.use('/api/modules', moduleRoutes);

// 4. Lessons (nested under Course -> Module and Module + direct Lesson endpoints)
app.use('/api/courses/:courseId/modules/:moduleId/lessons', lessonRoutes);
app.use('/api/modules/:moduleId/lessons', lessonRoutes);
app.use('/api/lessons', lessonRoutes);
app.use('/api/instructor', instructorRoutes);

app.use(
  '/api/courses/:courseId/modules/:moduleId/lessons/:lessonId/exercises/:exerciseId/submissions',
  exerciseSubmissionRoutes
);
app.use('/api/exercises/:exerciseId/submissions', exerciseSubmissionRoutes);
app.use('/api/submissions', exerciseSubmissionRoutes);

app.use(
  '/api/courses/:courseId/modules/:moduleId/lessons/:lessonId/exercises',
  exerciseRoutes
);
app.use('/api/lessons/:lessonId/exercises', exerciseRoutes);
app.use('/api/exercises', exerciseRoutes);

app.use('/api/progress', progressRoutes);
app.use('/api/courses/:courseId/progress', progressRoutes);
app.use(
  '/api/courses/:courseId/modules/:moduleId/lessons/:lessonId/progress',
  progressRoutes
);
app.use('/api/lessons/:lessonId/progress', progressRoutes);


app.use(
  '/api/courses/:courseId/modules/:moduleId/lessons/:lessonId/materials',
  learningMaterialRoutes
);
app.use('/api/lessons/:lessonId/materials', learningMaterialRoutes);
app.use('/api/materials', learningMaterialRoutes);

// app.use('/api/instructor-applications', instructorApplicationRoutes);

app.use('/api/courses/:courseId/certificates', certificateRoutes);
app.use('/api/certificates', certificateRoutes);

app.use('/api/courses/:courseId/reviews', courseReviewRoutes);
app.use('/api/reviews', courseReviewRoutes);

app.use('/api/lessons/:lessonId', reportedContentRoutes);
app.use('/api/reports', reportedContentRoutes);

app.use('/api/quiz-attempts/:attemptId/answers', quizAnswerRoutes);
app.use('/api/quiz-answers', quizAnswerRoutes);

app.use('/api/enrollments', enrollmentRoutes);
app.use('/api/courses/:courseId/enrollments', enrollmentRoutes);

app.use('/api/courses/:courseId/quizzes', quizRoutes);
app.use('/api/quizzes', quizRoutes);


//profile
// app.use('/api/',profileRoutes)
//A SIMPLE HEALTH CHECK ROUTE  TO TEST THE SERVER

app.get('/health', (req, res)=>{
    res.status(200).json({status:'Server is healthy and running!'});
});

//===START THE SERVER===

app.listen(PORT, ()=>{

    console.log(`===============================`);
    console.log(`Backend Class Server is running on http://localhost:${PORT} `);
});


// akfja;lkjfaslkjfd
// app.listen(PORT, () => {
//     console.log(`=================================================`);
//     console.log(`Backend Class Server is running on http://localhost:${PORT}`);
//     console.log(`==================app.use('/api/instructor', instructorRoutes);===============================`);
//     console.log(`Available endpoints to test in Postman:`);
    // console.log(`GET  http://localhost:${PORT}/health`);
//     console.log(`POST http://localhost:${PORT}/api/auth/register`);
//     console.log(`POST http://localhost:${PORT}/api/auth/login`);
// });


// lakshfda;woljfk

module.exports = app;

