
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Code2,
  Compass,
  PlayCircle,
  TrendingUp,
  User,
  AlertCircle,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const EMPTY_DASHBOARD = {
  stats: {
    enrolledCourses: 0,
    completedLessons: 0,
    totalLessons: 0,
    quizzesPassed: 0,
    certificatesEarned: 0,
    exercisesAttempted: 0,
    exercisesPassed: 0,
    exercisesNotPassed: 0,
    codingSubmissions: 0,
    codingSuccessRate: 0,
  },
  activeCourses: [],
  recentQuizzes: [],
  recentCoding: [],
};

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

function isTrue(value) {
  return (
    value === true ||
    value === 1 ||
    value === "1" ||
    String(value).toLowerCase() === "true"
  );
}

function extractList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;

  if (!payload || typeof payload !== "object") {
    return [];
  }

  for (const key of keys) {
    if (Array.isArray(payload[key])) {
      return payload[key];
    }

    if (payload.data && Array.isArray(payload.data[key])) {
      return payload.data[key];
    }
  }

  if (Array.isArray(payload.data)) {
    return payload.data;
  }

  return [];
}

async function fetchJSON(path, token) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || "Unable to load dashboard information."
    );
  }

  return data;
}

// --------------------------------------------------
// LOAD CODING EXERCISE ACTIVITY
// --------------------------------------------------

async function loadCodingActivity(enrollments, token) {
  const courseResults = await Promise.all(
    enrollments.map(async (enrollment) => {
      const courseId = enrollment.CourseID;

      if (!courseId) return [];

      try {
        const modulesData = await fetchJSON(
          `/courses/${courseId}/modules`,
          token
        );

        const modules = extractList(modulesData, [
          "modules",
          "items",
        ]);

        const moduleResults = await Promise.all(
          modules.map(async (module) => {
            const moduleId =
              module.ModuleID ??
              module.moduleId ??
              module.id;

            if (!moduleId) return [];

            let lessons = extractList(module, [
              "lessons",
              "Lessons",
            ]);

            if (lessons.length === 0) {
              try {
                const lessonsData = await fetchJSON(
                  `/modules/${moduleId}/lessons`,
                  token
                );

                lessons = extractList(lessonsData, [
                  "lessons",
                  "items",
                ]);
              } catch {
                return [];
              }
            }

            const lessonResults = await Promise.all(
              lessons.map(async (lesson) => {
                const lessonId =
                  lesson.LessonID ??
                  lesson.lessonId ??
                  lesson.id;

                if (!lessonId) return [];

                try {
                  const exercisesData = await fetchJSON(
                    `/lessons/${lessonId}/exercises`,
                    token
                  );

                  const exercises = extractList(exercisesData, [
                    "exercises",
                    "items",
                  ]);

                  const exerciseResults = await Promise.all(
                    exercises.map(async (exercise) => {
                      const exerciseId =
                        exercise.ExerciseID ??
                        exercise.exerciseId ??
                        exercise.id;

                      if (!exerciseId) return [];

                      try {
                        const submissionsData = await fetchJSON(
                          `/exercises/${exerciseId}/submissions`,
                          token
                        );

                        const submissions = extractList(
                          submissionsData,
                          ["submissions", "items"]
                        );

                        return submissions.map((submission) => ({
                          ...submission,
                          ExerciseID: exerciseId,
                          ExerciseTitle:
                            exercise.Title ??
                            exercise.title ??
                            `Exercise #${exerciseId}`,
                          CourseID: courseId,
                          CourseTitle:
                            enrollment.CourseTitle ||
                            enrollment.Title ||
                            "Untitled Course",
                        }));
                      } catch {
                        return [];
                      }
                    })
                  );

                  return exerciseResults.flat();
                } catch {
                  return [];
                }
              })
            );

            return lessonResults.flat();
          })
        );

        return moduleResults.flat();
      } catch {
        return [];
      }
    })
  );

  return courseResults.flat();
}

// --------------------------------------------------
// DASHBOARD NORMALIZATION
// --------------------------------------------------

function normalizeDashboardData(
  progressPayload,
  enrollmentsPayload,
  certificatesPayload,
  quizAttempts,
  codingSubmissions
) {
  const progressCourses = Array.isArray(progressPayload?.courses)
    ? progressPayload.courses
    : [];

  const enrollments = Array.isArray(enrollmentsPayload?.enrollments)
    ? enrollmentsPayload.enrollments
    : [];

  const validEnrollments = enrollments.filter(
    (item) =>
      String(item.Status || item.EnrollmentStatus || "").toLowerCase() !==
      "dropped"
  );

  const validProgress = progressCourses.filter(
    (item) =>
      String(item.EnrollmentStatus || "").toLowerCase() !== "dropped"
  );

  const totalLessons = validProgress.reduce(
    (total, item) => total + Number(item.TotalLessons || 0),
    0
  );

  const completedLessons = validProgress.reduce(
    (total, item) => total + Number(item.CompletedLessons || 0),
    0
  );

  const activeCourses = validProgress
    .filter(
      (item) =>
        String(item.EnrollmentStatus || "").toLowerCase() === "active"
    )
    .map((course) => {
      const enrollment = validEnrollments.find(
        (item) => Number(item.CourseID) === Number(course.CourseID)
      );

      return {
        id: course.CourseID,
        title:
          course.CourseTitle ||
          enrollment?.CourseTitle ||
          "Untitled Course",
        category: enrollment?.CategoryName || "General",
        progressPercent: Math.min(
          100,
          Math.max(0, Number(course.CompletionPercentage || 0))
        ),
        lastAccessed: formatDate(
          course.LastVisitedAt || enrollment?.EnrolledAt
        ),
      };
    });

  const passedAttempts = quizAttempts.filter(
    (attempt) => isTrue(attempt.IsPassed)
  );

  const certificates = Array.isArray(certificatesPayload?.certificates)
    ? certificatesPayload.certificates
    : [];

  const recentQuizzes = quizAttempts
    .slice()
    .sort(
      (a, b) =>
        new Date(b.SubmittedAt || b.StartedAt || 0) -
        new Date(a.SubmittedAt || a.StartedAt || 0)
    )
    .slice(0, 5);

  // Count unique exercises, not individual submissions.
  const exerciseMap = new Map();

  codingSubmissions.forEach((submission) => {
    const exerciseId = submission.ExerciseID;

    if (!exerciseId) return;

    const key = String(exerciseId);

    if (!exerciseMap.has(key)) {
      exerciseMap.set(key, {
        exerciseId,
        passed: false,
      });
    }

    const exercise = exerciseMap.get(key);

    if (isTrue(submission.IsCorrect)) {
      exercise.passed = true;
    }
  });

  const exercisesAttempted = exerciseMap.size;

  const exercisesPassed = Array.from(exerciseMap.values()).filter(
    (exercise) => exercise.passed
  ).length;

  const exercisesNotPassed = Math.max(
    0,
    exercisesAttempted - exercisesPassed
  );

  const codingSubmissionsCount = codingSubmissions.length;

  const codingSuccessRate =
    exercisesAttempted > 0
      ? Math.round(
          (exercisesPassed / exercisesAttempted) * 100
        )
      : 0;

  const recentCoding = codingSubmissions
    .slice()
    .sort(
      (a, b) =>
        new Date(b.SubmittedAt || 0) -
        new Date(a.SubmittedAt || 0)
    )
    .slice(0, 5);

  return {
    stats: {
      enrolledCourses: validEnrollments.length,
      completedLessons,
      totalLessons,
      quizzesPassed: passedAttempts.length,
      certificatesEarned: certificates.length,
      exercisesAttempted,
      exercisesPassed,
      exercisesNotPassed,
      codingSubmissions: codingSubmissionsCount,
      codingSuccessRate,
    },
    activeCourses,
    recentQuizzes,
    recentCoding,
  };
}

// --------------------------------------------------
// MAIN DASHBOARD
// --------------------------------------------------

export default function Dashboard({ currentUser = null }) {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(EMPTY_DASHBOARD);
  const [isLoading, setIsLoading] = useState(true);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setIsLoading(true);
      setNotice("");

      const token = localStorage.getItem("syntaxcraft_token");

      if (!token) {
        if (active) {
          setDashboard(EMPTY_DASHBOARD);
          setNotice("Please sign in to view your learning dashboard.");
          setIsLoading(false);
        }
        return;
      }

      try {
        const [enrollments, progress, certificates] = await Promise.all([
          fetchJSON("/enrollments/me", token),
          fetchJSON("/progress/me", token),
          fetchJSON("/certificates/me", token),
        ]);

        const validEnrollments = (
          enrollments.enrollments || []
        ).filter(
          (item) =>
            String(item.Status || item.EnrollmentStatus || "").toLowerCase() !==
            "dropped"
        );

        // Load quiz attempts.
        const quizResults = await Promise.all(
          validEnrollments.map(async (enrollment) => {
            try {
              const data = await fetchJSON(
                `/courses/${enrollment.CourseID}/quizzes`,
                token
              );

              const quizzes = extractList(data, [
                "quizzes",
                "items",
              ]);

              const attempts = await Promise.all(
                quizzes.map(async (quiz) => {
                  try {
                    const attemptData = await fetchJSON(
                      `/quizzes/${quiz.QuizID}/attempts`,
                      token
                    );

                    return extractList(attemptData, [
                      "attempts",
                      "items",
                    ]);
                  } catch {
                    return [];
                  }
                })
              );

              return attempts.flat();
            } catch {
              return [];
            }
          })
        );

        const attempts = quizResults.flat();

        // Load coding submissions.
        const codingSubmissions = await loadCodingActivity(
          validEnrollments,
          token
        );

        if (active) {
          setDashboard(
            normalizeDashboardData(
              progress,
              enrollments,
              certificates,
              attempts,
              codingSubmissions
            )
          );
        }
      } catch (error) {
        if (active) {
          setDashboard(EMPTY_DASHBOARD);
          setNotice(
            error.message || "Could not load dashboard information."
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [currentUser]);

  const studentName =
    currentUser?.FullName || currentUser?.name || "Student";

  const overallProgress =
    dashboard.stats.totalLessons > 0
      ? Math.round(
          (dashboard.stats.completedLessons /
            dashboard.stats.totalLessons) *
            100
        )
      : 0;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-9 w-72 animate-pulse rounded bg-muted" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Card key={item}>
              <CardContent className="space-y-2 pt-6">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-7 w-16 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Welcome back, {studentName}
            </h1>

            <Badge variant="secondary" className="capitalize">
              {currentUser?.RoleName || currentUser?.role || "Student"}
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground">
            Continue learning, practice your skills, and track your progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/student/my-courses">
              <BookOpen className="mr-1.5 h-4 w-4" />
              My Courses
            </Link>
          </Button>

          <Button asChild variant="outline" size="sm">
            <Link to="/student/certificates">
              <Award className="mr-1.5 h-4 w-4" />
              Certificates
            </Link>
          </Button>

          <Button asChild variant="outline" size="sm">
            <Link to="/student/profile">
              <User className="mr-1.5 h-4 w-4" />
              Profile
            </Link>
          </Button>

          <Button asChild size="sm">
            <Link to="/courses">
              <Compass className="mr-1.5 h-4 w-4" />
              Browse Courses
            </Link>
          </Button>
        </div>
      </div>

      {notice && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      {/* GENERAL STATISTICS */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Learning Overview</h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Enrolled Courses
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.enrolledCourses}
                </p>
              </div>
              <BookOpen className="h-5 w-5 text-emerald-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Lesson Completion
                </p>
                <p className="text-2xl font-bold">
                  {overallProgress}%
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {dashboard.stats.completedLessons} /{" "}
                  {dashboard.stats.totalLessons} lessons
                </p>
              </div>
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Quizzes Passed
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.quizzesPassed}
                </p>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Certificates Earned
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.certificatesEarned}
                </p>
              </div>
              <Award className="h-5 w-5 text-amber-600" />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CODING EXERCISE STATISTICS */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Code2 className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold">
            Coding Exercise Performance
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Exercises Attempted
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.exercisesAttempted}
                </p>
              </div>
              <Code2 className="h-5 w-5 text-blue-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Exercises Passed
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.exercisesPassed}
                </p>
              </div>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Not Yet Passed
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.exercisesNotPassed}
                </p>
              </div>
              <Clock className="h-5 w-5 text-amber-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Total Submissions
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.codingSubmissions}
                </p>
              </div>
              <ClipboardCheck className="h-5 w-5 text-violet-600" />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center justify-between pt-6">
              <div>
                <p className="text-xs text-muted-foreground">
                  Success Rate
                </p>
                <p className="text-2xl font-bold">
                  {dashboard.stats.codingSuccessRate}%
                </p>
              </div>
              <TrendingUp className="h-5 w-5 text-emerald-600" />
            </CardContent>
          </Card>
        </div>
      </section>

      {/* CONTINUE LEARNING AND QUIZ ACTIVITY */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Continue Learning</h2>

            <Link
              to="/student/my-courses"
              className="text-xs font-medium text-emerald-600 hover:underline"
            >
              View all courses →
            </Link>
          </div>

          {dashboard.activeCourses.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-start justify-between gap-3 py-6 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    No active courses yet
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Browse available courses and enroll to start learning.
                  </p>
                </div>

                <Button asChild size="sm">
                  <Link to="/courses">Browse Courses</Link>
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {dashboard.activeCourses.map((course) => (
                <Card
                  key={course.id}
                  className="flex flex-col justify-between"
                >
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">{course.category}</Badge>
                      <Badge variant="secondary">
                        {course.progressPercent}%
                      </Badge>
                    </div>

                    <CardTitle className="text-base">
                      {course.title}
                    </CardTitle>

                    <CardDescription className="text-xs">
                      Continue your lessons
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-2">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{
                          width: `${course.progressPercent}%`,
                        }}
                      />
                    </div>

                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      Last active: {course.lastAccessed}
                    </p>
                  </CardContent>

                  <CardFooter className="border-t pt-3">
                    <Button
                      className="w-full"
                      onClick={() =>
                        navigate(`/student/courses/${course.id}`)
                      }
                    >
                      <PlayCircle className="mr-1.5 h-4 w-4" />
                      Resume Course
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* RECENT QUIZ ACTIVITY */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Recent Quiz Activity
            </h2>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </div>

          <Card>
            <CardContent className="space-y-3 py-4">
              {dashboard.recentQuizzes.length === 0 ? (
                <div className="py-5 text-center">
                  <ClipboardCheck className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                  <p className="text-sm font-medium">
                    No quiz attempts yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your quiz results will appear here after you take a quiz.
                  </p>
                </div>
              ) : (
                dashboard.recentQuizzes.map((attempt, index) => (
                  <div
                    key={attempt.AttemptID ?? `${attempt.QuizID}-${index}`}
                    className="flex items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium">
                        Quiz #{attempt.QuizID}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {formatDate(
                          attempt.SubmittedAt || attempt.StartedAt
                        )}
                      </p>

                      <Badge
                        variant={
                          isTrue(attempt.IsPassed)
                            ? "default"
                            : "secondary"
                        }
                        className="mt-1"
                      >
                        {attempt.SubmittedAt
                          ? isTrue(attempt.IsPassed)
                            ? "Passed"
                            : "Not passed"
                          : "In progress"}
                      </Badge>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="font-semibold">
                        {attempt.Score ?? "—"}
                        {attempt.Score !== null &&
                        attempt.Score !== undefined
                          ? "%"
                          : ""}
                      </p>

                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto p-0 text-xs"
                        onClick={() =>
                          navigate(
                            `/student/quiz-attempts/${attempt.AttemptID}`
                          )
                        }
                      >
                        View result
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* RECENT CODING ACTIVITY */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold">
              Recent Coding Activity
            </h2>
          </div>

          <Link
            to="/student/my-courses"
            className="text-xs font-medium text-emerald-600 hover:underline"
          >
            My Courses →
          </Link>
        </div>

        <Card>
          <CardContent className="space-y-3 py-4">
            {dashboard.recentCoding.length === 0 ? (
              <div className="py-6 text-center">
                <Code2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

                <p className="text-sm font-medium">
                  No coding submissions yet
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  Complete a coding exercise and submit your solution to see
                  your activity here.
                </p>
              </div>
            ) : (
              dashboard.recentCoding.map((submission, index) => {
                const submissionId =
                  submission.SubmissionID ??
                  submission.submissionId ??
                  index;

                const isCorrect = isTrue(
                  submission.IsCorrect ?? submission.isCorrect
                );

                return (
                  <div
                    key={submissionId}
                    className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-medium">
                        {submission.ExerciseTitle ||
                          `Exercise #${submission.ExerciseID}`}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {submission.CourseTitle}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        {formatDate(submission.SubmittedAt)}
                      </p>

                      {submission.Feedback && (
                        <p className="text-xs text-muted-foreground">
                          Feedback: {submission.Feedback}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Badge
                        variant="secondary"
                        className={
                          isCorrect
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-800"
                        }
                      >
                        {isCorrect ? "Passed" : "Submitted"}
                      </Badge>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          navigate(
                            `/student/courses/${submission.CourseID}`
                          )
                        }
                      >
                        Open Course
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
