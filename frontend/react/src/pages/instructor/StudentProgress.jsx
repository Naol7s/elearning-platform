
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BookOpen,
  CheckCircle2,
  Code2,
  RefreshCw,
  Search,
  Users,
  ClipboardList,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const getAuthHeaders = () => {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const apiRequest = async (endpoint) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: "GET",
    headers: getAuthHeaders(),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || data.error || "Request failed.");
  }

  return data;
};

const extractList = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];

    if (payload.data && Array.isArray(payload.data[key])) {
      return payload.data[key];
    }
  }

  if (Array.isArray(payload.data)) return payload.data;

  return [];
};

const isTrue = (value) =>
  value === true ||
  value === 1 ||
  value === "1" ||
  String(value).toLowerCase() === "true";

const getProgressPercentage = (progress) => {
  const summary = progress?.summary;

  if (!summary) return 0;

  const percentage = Number(summary.CompletionPercentage);

  if (Number.isFinite(percentage)) {
    return Math.min(100, Math.max(0, percentage));
  }

  const total = Number(summary.TotalLessons || 0);
  const completed = Number(summary.CompletedLessons || 0);

  if (!total) return 0;

  return Math.round((completed / total) * 100);
};

const formatDate = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleDateString();
};

const formatDateTime = (date) => {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Not available";
  }

  return parsedDate.toLocaleString();
};

const getStatusClass = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "completed":
      return "bg-green-100 text-green-700";
    case "dropped":
      return "bg-red-100 text-red-700";
    default:
      return "bg-blue-100 text-blue-700";
  }
};

// --------------------------------------------------
// LOAD EXERCISES BELONGING TO A COURSE
// --------------------------------------------------

async function loadCourseExercises(courseId) {
  const modulesData = await apiRequest(
    `/courses/${courseId}/modules`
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
        const lessonsData = await apiRequest(
          `/modules/${moduleId}/lessons`
        );

        lessons = extractList(lessonsData, [
          "lessons",
          "items",
        ]);
      }

      const lessonResults = await Promise.all(
        lessons.map(async (lesson) => {
          const lessonId =
            lesson.LessonID ??
            lesson.lessonId ??
            lesson.id;

          if (!lessonId) return [];

          const exercisesData = await apiRequest(
            `/lessons/${lessonId}/exercises`
          );

          return extractList(exercisesData, [
            "exercises",
            "items",
          ]);
        })
      );

      return lessonResults.flat();
    })
  );

  const exercises = moduleResults.flat();
  const uniqueExercises = new Map();

  exercises.forEach((exercise) => {
    const exerciseId =
      exercise.ExerciseID ??
      exercise.exerciseId ??
      exercise.id;

    if (exerciseId) {
      uniqueExercises.set(String(exerciseId), {
        ...exercise,
        ExerciseID: exerciseId,
      });
    }
  });

  return Array.from(uniqueExercises.values());
}

// --------------------------------------------------
// LOAD ALL CODING SUBMISSIONS FOR A COURSE
// --------------------------------------------------

async function loadCourseCodingSubmissions(courseId) {
  const exercises = await loadCourseExercises(courseId);

  const results = await Promise.all(
    exercises.map(async (exercise) => {
      try {
        const data = await apiRequest(
          `/exercises/${exercise.ExerciseID}/submissions`
        );

        const submissions = extractList(data, [
          "submissions",
          "items",
        ]);

        return submissions.map((submission) => ({
          ...submission,
          ExerciseID: exercise.ExerciseID,
          ExerciseTitle:
            exercise.Title ||
            exercise.title ||
            `Exercise #${exercise.ExerciseID}`,
        }));
      } catch {
        return [];
      }
    })
  );

  return results.flat();
}

// --------------------------------------------------
// CALCULATE CODING STATISTICS PER STUDENT
// --------------------------------------------------

function buildStudentCodingStats(submissions, userId) {
  const studentSubmissions = submissions
    .filter(
      (submission) =>
        String(submission.UserID) === String(userId)
    )
    .sort(
      (a, b) =>
        new Date(b.SubmittedAt || 0) -
        new Date(a.SubmittedAt || 0)
    );

  const exerciseMap = new Map();

  studentSubmissions.forEach((submission) => {
    const exerciseId = submission.ExerciseID;

    if (!exerciseId) return;

    const key = String(exerciseId);

    if (!exerciseMap.has(key)) {
      exerciseMap.set(key, {
        passed: false,
      });
    }

    if (isTrue(submission.IsCorrect)) {
      exerciseMap.get(key).passed = true;
    }
  });

  const exercisesAttempted = exerciseMap.size;

  const exercisesPassed = Array.from(
    exerciseMap.values()
  ).filter((exercise) => exercise.passed).length;

  return {
    ExercisesAttempted: exercisesAttempted,
    ExercisesPassed: exercisesPassed,
    CodingSubmissions: studentSubmissions.length,
    CodingSuccessRate:
      exercisesAttempted > 0
        ? Math.round(
            (exercisesPassed / exercisesAttempted) * 100
          )
        : 0,
    RecentCodingActivity: studentSubmissions[0] || null,
  };
}

// --------------------------------------------------
// LOAD ALL QUIZ ATTEMPTS FOR A COURSE
// --------------------------------------------------

async function loadCourseQuizAttempts(courseId) {
  const quizData = await apiRequest(
    `/courses/${courseId}/quizzes`
  );

  const quizzes = extractList(quizData, [
    "quizzes",
    "items",
  ]);

  const results = await Promise.all(
    quizzes.map(async (quiz) => {
      const quizId =
        quiz.QuizID ??
        quiz.quizId ??
        quiz.id;

      if (!quizId) return [];

      try {
        const attemptData = await apiRequest(
          `/quizzes/${quizId}/attempts`
        );

        const attempts = extractList(attemptData, [
          "attempts",
          "items",
        ]);

        return attempts.map((attempt) => ({
          ...attempt,
          QuizID: quizId,
          QuizTitle:
            quiz.Title ||
            quiz.title ||
            `Quiz #${quizId}`,
        }));
      } catch {
        return [];
      }
    })
  );

  return results.flat();
}

// --------------------------------------------------
// CALCULATE QUIZ STATISTICS PER STUDENT
// --------------------------------------------------

function buildStudentQuizStats(attempts, userId) {
  const studentAttempts = attempts
    .filter(
      (attempt) =>
        String(attempt.UserID) === String(userId)
    )
    .sort(
      (a, b) =>
        new Date(b.SubmittedAt || b.StartedAt || 0) -
        new Date(a.SubmittedAt || a.StartedAt || 0)
    );

  // Only submitted attempts contribute to performance metrics.
  const submittedAttempts = studentAttempts.filter(
    (attempt) => Boolean(attempt.SubmittedAt)
  );

  const quizMap = new Map();

  submittedAttempts.forEach((attempt) => {
    const quizId = attempt.QuizID;

    if (!quizId) return;

    const key = String(quizId);

    if (!quizMap.has(key)) {
      quizMap.set(key, {
        passed: false,
        title: attempt.QuizTitle || `Quiz #${quizId}`,
      });
    }

    if (isTrue(attempt.IsPassed)) {
      quizMap.get(key).passed = true;
    }
  });

  const quizzesAttempted = quizMap.size;

  const quizzesPassed = Array.from(
    quizMap.values()
  ).filter((quiz) => quiz.passed).length;

  const quizzesFailed = quizzesAttempted - quizzesPassed;

  const scoredAttempts = submittedAttempts.filter(
    (attempt) =>
      attempt.Score !== null &&
      attempt.Score !== undefined &&
      Number.isFinite(Number(attempt.Score))
  );

  const averageScore = scoredAttempts.length
    ? Number(
        (
          scoredAttempts.reduce(
            (total, attempt) =>
              total + Number(attempt.Score),
            0
          ) / scoredAttempts.length
        ).toFixed(2)
      )
    : 0;

  return {
    QuizzesAttempted: quizzesAttempted,
    QuizzesPassed: quizzesPassed,
    QuizzesFailed: quizzesFailed,
    QuizAttempts: submittedAttempts.length,
    AverageQuizScore: averageScore,
    QuizSuccessRate:
      quizzesAttempted > 0
        ? Math.round(
            (quizzesPassed / quizzesAttempted) * 100
          )
        : 0,
    RecentQuizActivity: submittedAttempts[0] || null,
    UnfinishedQuizAttempts: studentAttempts.filter(
      (attempt) => !attempt.SubmittedAt
    ).length,
  };
}

// --------------------------------------------------
// NORMALIZE STUDENT
// --------------------------------------------------

const normalizeStudent = (
  enrollment,
  course,
  progress,
  progressError,
  codingStats = {},
  quizStats = {}
) => {
  return {
    EnrollmentID: enrollment.EnrollmentID,
    UserID: enrollment.UserID,
    StudentName: enrollment.StudentName || "Unknown student",
    StudentEmail: enrollment.StudentEmail || "",
    EnrollmentStatus: enrollment.Status || "Active",
    EnrolledAt: enrollment.EnrolledAt,
    CourseID: course.CourseID,
    CourseTitle: course.Title || "Untitled course",

    TotalLessons: Number(
      progress?.summary?.TotalLessons || 0
    ),

    CompletedLessons: Number(
      progress?.summary?.CompletedLessons || 0
    ),

    CompletionPercentage: getProgressPercentage(progress),

    ProgressError: progressError || null,

    ExercisesAttempted: codingStats.ExercisesAttempted || 0,
    ExercisesPassed: codingStats.ExercisesPassed || 0,
    CodingSubmissions: codingStats.CodingSubmissions || 0,
    CodingSuccessRate: codingStats.CodingSuccessRate || 0,
    RecentCodingActivity: codingStats.RecentCodingActivity || null,

    QuizzesAttempted: quizStats.QuizzesAttempted || 0,
    QuizzesPassed: quizStats.QuizzesPassed || 0,
    QuizzesFailed: quizStats.QuizzesFailed || 0,
    QuizAttempts: quizStats.QuizAttempts || 0,
    AverageQuizScore: quizStats.AverageQuizScore || 0,
    QuizSuccessRate: quizStats.QuizSuccessRate || 0,
    RecentQuizActivity: quizStats.RecentQuizActivity || null,
    UnfinishedQuizAttempts: quizStats.UnfinishedQuizAttempts || 0,
  };
};

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function StudentProgress() {
  const { courseId } = useParams();

  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);

  const [selectedCourseId, setSelectedCourseId] = useState(
    courseId || "all"
  );

  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [partialError, setPartialError] = useState("");

  const loadStudentProgress = useCallback(async () => {
    setLoading(true);
    setError("");
    setPartialError("");
    setSelectedStudent(null);

    try {
      const dashboardData = await apiRequest(
        "/instructor/dashboard"
      );

      const instructorCourses = dashboardData.courses || [];

      setCourses(instructorCourses);

      const selectedCourses = courseId
        ? instructorCourses.filter(
            (course) =>
              String(course.CourseID) === String(courseId)
          )
        : instructorCourses;

      if (courseId && selectedCourses.length === 0) {
        setStudents([]);
        setError(
          "This course was not found in your instructor dashboard."
        );
        return;
      }

      const allStudents = [];
      const errors = [];

      for (const course of selectedCourses) {
        let enrollmentData;

        try {
          enrollmentData = await apiRequest(
            `/courses/${course.CourseID}/enrollments`
          );
        } catch (enrollmentError) {
          errors.push(
            `${course.Title}: ${enrollmentError.message}`
          );
          continue;
        }

        const enrollments = extractList(enrollmentData, [
          "enrollments",
          "items",
        ]);

        // Load coding submissions once per course.
        let codingSubmissions = [];

        try {
          codingSubmissions =
            await loadCourseCodingSubmissions(course.CourseID);
        } catch {
          errors.push(
            `${course.Title}: Coding activity could not be loaded.`
          );
        }

        // Load quiz attempts once per course.
        let quizAttempts = [];

        try {
          quizAttempts =
            await loadCourseQuizAttempts(course.CourseID);
        } catch {
          errors.push(
            `${course.Title}: Quiz activity could not be loaded.`
          );
        }

        const courseStudents = await Promise.all(
          enrollments.map(async (enrollment) => {
            let progressData = null;
            let progressError = null;

            try {
              progressData = await apiRequest(
                `/courses/${course.CourseID}/progress?userId=${encodeURIComponent(
                  enrollment.UserID
                )}`
              );
            } catch (requestError) {
              progressError = requestError.message;

              errors.push(
                `${enrollment.StudentName || enrollment.StudentEmail}: ${requestError.message}`
              );
            }

            const codingStats = buildStudentCodingStats(
              codingSubmissions,
              enrollment.UserID
            );

            const quizStats = buildStudentQuizStats(
              quizAttempts,
              enrollment.UserID
            );

            return normalizeStudent(
              enrollment,
              course,
              progressData,
              progressError,
              codingStats,
              quizStats
            );
          })
        );

        allStudents.push(...courseStudents);
      }

      setStudents(allStudents);

      if (errors.length > 0) {
        setPartialError(
          "Some enrollment, progress, coding, or quiz activity records could not be loaded. Other available records are displayed."
        );
      }
    } catch (requestError) {
      setError(
        requestError.message || "Unable to load student progress."
      );
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    setSelectedCourseId(courseId || "all");
  }, [courseId]);

  useEffect(() => {
    loadStudentProgress();
  }, [loadStudentProgress]);

  // --------------------------------------------------
  // FILTER STUDENTS
  // --------------------------------------------------

  const filteredStudents = useMemo(() => {
    return students.filter((student) => {
      const matchesCourse =
        selectedCourseId === "all" ||
        String(student.CourseID) === String(selectedCourseId);

      const matchesStatus =
        statusFilter === "all" ||
        student.EnrollmentStatus.toLowerCase() ===
          statusFilter.toLowerCase();

      const search = searchTerm.toLowerCase();

      const matchesSearch =
        student.StudentName.toLowerCase().includes(search) ||
        student.StudentEmail.toLowerCase().includes(search) ||
        student.CourseTitle.toLowerCase().includes(search);

      return (
        matchesCourse &&
        matchesStatus &&
        matchesSearch
      );
    });
  }, [students, selectedCourseId, statusFilter, searchTerm]);

  // --------------------------------------------------
  // OVERALL STATISTICS
  // --------------------------------------------------

  const statistics = useMemo(() => {
    const activeStudents = students.filter(
      (student) =>
        student.EnrollmentStatus.toLowerCase() === "active"
    );

    const completedStudents = students.filter(
      (student) =>
        student.EnrollmentStatus.toLowerCase() === "completed"
    );

    const droppedStudents = students.filter(
      (student) =>
        student.EnrollmentStatus.toLowerCase() === "dropped"
    );

    const studentsWithProgress = students.filter(
      (student) =>
        student.EnrollmentStatus.toLowerCase() !== "dropped" &&
        !student.ProgressError
    );

    const averageProgress = studentsWithProgress.length
      ? Math.round(
          studentsWithProgress.reduce(
            (total, student) =>
              total + student.CompletionPercentage,
            0
          ) / studentsWithProgress.length
        )
      : 0;

    const totalExercisesAttempted = students.reduce(
      (total, student) =>
        total + student.ExercisesAttempted,
      0
    );

    const totalExercisesPassed = students.reduce(
      (total, student) =>
        total + student.ExercisesPassed,
      0
    );

    const totalCodingSubmissions = students.reduce(
      (total, student) =>
        total + student.CodingSubmissions,
      0
    );

    const totalQuizzesAttempted = students.reduce(
      (total, student) =>
        total + student.QuizzesAttempted,
      0
    );

    const totalQuizzesPassed = students.reduce(
      (total, student) =>
        total + student.QuizzesPassed,
      0
    );

    const totalQuizAttempts = students.reduce(
      (total, student) =>
        total + student.QuizAttempts,
      0
    );

    const studentsWithQuizScores = students.filter(
      (student) => student.QuizAttempts > 0
    );

    const averageQuizScore = studentsWithQuizScores.length
      ? Number(
          (
            studentsWithQuizScores.reduce(
              (total, student) =>
                total + student.AverageQuizScore,
              0
            ) / studentsWithQuizScores.length
          ).toFixed(1)
        )
      : 0;

    return {
      total: students.length,
      active: activeStudents.length,
      completed: completedStudents.length,
      dropped: droppedStudents.length,
      averageProgress,
      totalExercisesAttempted,
      totalExercisesPassed,
      totalCodingSubmissions,
      totalQuizzesAttempted,
      totalQuizzesPassed,
      totalQuizAttempts,
      averageQuizScore,
    };
  }, [students]);

  // --------------------------------------------------
  // LOADING AND ERROR STATES
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto mb-3 h-7 w-7 animate-spin text-blue-600" />
          <p className="text-gray-600">
            Loading student progress...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4 p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>

        <button
          onClick={loadStudentProgress}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  // --------------------------------------------------
  // PAGE
  // --------------------------------------------------

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* HEADER */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Student Progress
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Monitor enrollment, lesson completion, coding exercises, and quiz performance.
          </p>
        </div>

        <button
          onClick={loadStudentProgress}
          className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {partialError && (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
          {partialError}
        </div>
      )}

      {/* ENROLLMENT STATISTICS */}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">
          Enrollment Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Enrollments"
            value={statistics.total}
            description="All enrollment records"
            icon={<Users className="h-5 w-5 text-blue-600" />}
          />

          <StatCard
            title="Active Students"
            value={statistics.active}
            description="Currently learning"
            icon={<BookOpen className="h-5 w-5 text-green-600" />}
          />

          <StatCard
            title="Completed"
            value={statistics.completed}
            description="Completed enrollments"
            icon={<CheckCircle2 className="h-5 w-5 text-emerald-600" />}
          />

          <StatCard
            title="Average Progress"
            value={`${statistics.averageProgress}%`}
            description="Excluding dropped enrollments"
            icon={<Code2 className="h-5 w-5 text-violet-600" />}
          />
        </div>
      </section>

      {/* CODING STATISTICS */}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Code2 className="h-5 w-5 text-violet-600" />
          Coding Exercise Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Exercises Attempted"
            value={statistics.totalExercisesAttempted}
            description="Unique student-exercise attempts"
            icon={<Code2 className="h-5 w-5 text-blue-600" />}
          />

          <StatCard
            title="Exercises Passed"
            value={statistics.totalExercisesPassed}
            description="Unique student-exercise passes"
            icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
          />

          <StatCard
            title="Total Submissions"
            value={statistics.totalCodingSubmissions}
            description="All coding submission records"
            icon={<BookOpen className="h-5 w-5 text-violet-600" />}
          />
        </div>
      </section>

      {/* QUIZ STATISTICS */}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-gray-900">
          <ClipboardList className="h-5 w-5 text-blue-600" />
          Quiz Performance Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Quizzes Attempted"
            value={statistics.totalQuizzesAttempted}
            description="Unique student-quiz attempts"
            icon={<ClipboardList className="h-5 w-5 text-blue-600" />}
          />

          <StatCard
            title="Quizzes Passed"
            value={statistics.totalQuizzesPassed}
            description="Unique student-quiz passes"
            icon={<CheckCircle2 className="h-5 w-5 text-green-600" />}
          />

          <StatCard
            title="Total Quiz Attempts"
            value={statistics.totalQuizAttempts}
            description="Submitted quiz attempts"
            icon={<BookOpen className="h-5 w-5 text-violet-600" />}
          />

          <StatCard
            title="Average Quiz Score"
            value={`${statistics.averageQuizScore}%`}
            description="Average of student averages"
            icon={<Code2 className="h-5 w-5 text-orange-600" />}
          />
        </div>
      </section>

      {/* FILTERS */}

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Course
          </label>

          <select
            value={selectedCourseId}
            onChange={(event) =>
              setSelectedCourseId(event.target.value)
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            {!courseId && (
              <option value="all">All Courses</option>
            )}

            {courses.map((course) => (
              <option
                key={course.CourseID}
                value={String(course.CourseID)}
              >
                {course.Title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Enrollment Status
          </label>

          <select
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="dropped">Dropped</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Search
          </label>

          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />

            <input
              type="text"
              value={searchTerm}
              onChange={(event) =>
                setSearchTerm(event.target.value)
              }
              placeholder="Search student or course..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* STUDENTS TABLE */}

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-4 py-4">
          <h2 className="font-semibold text-gray-900">
            Enrolled Students
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Showing {filteredStudents.length} of {students.length} records
          </p>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-gray-700">
              No students found
            </p>

            <p className="mt-1 text-sm text-gray-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1450px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Course</th>
                  <th className="px-4 py-3">Progress</th>
                  <th className="px-4 py-3">Lessons</th>
                  <th className="px-4 py-3">Exercises</th>
                  <th className="px-4 py-3">Coding Passes</th>
                  <th className="px-4 py-3">Quizzes</th>
                  <th className="px-4 py-3">Quiz Passes</th>
                  <th className="px-4 py-3">Average Quiz Score</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredStudents.map((student) => (
                  <tr
                    key={`${student.CourseID}-${student.EnrollmentID}`}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-4 py-4">
                      <p className="font-medium text-gray-900">
                        {student.StudentName}
                      </p>

                      <p className="text-xs text-gray-500">
                        {student.StudentEmail || "No email available"}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      {student.CourseTitle}
                    </td>

                    <td className="px-4 py-4">
                      {student.ProgressError ? (
                        <span className="text-xs text-red-600">
                          Progress unavailable
                        </span>
                      ) : (
                        <div className="w-36">
                          <div className="mb-1 flex justify-between text-xs">
                            <span className="text-gray-500">
                              Completion
                            </span>

                            <span className="font-medium text-gray-700">
                              {student.CompletionPercentage}%
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-gray-200">
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{
                                width: `${student.CompletionPercentage}%`,
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-4 py-4 text-gray-700">
                      {student.ProgressError
                        ? "—"
                        : `${student.CompletedLessons}/${student.TotalLessons}`}
                    </td>

                    <td className="px-4 py-4">
                      <span className="font-medium text-gray-900">
                        {student.ExercisesAttempted}
                      </span>

                      <span className="ml-1 text-xs text-gray-500">
                        attempted
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span className="font-medium text-green-700">
                        {student.ExercisesPassed}
                      </span>

                      <span className="ml-1 text-xs text-gray-500">
                        passed
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span className="font-medium text-gray-900">
                        {student.QuizzesAttempted}
                      </span>

                      <span className="ml-1 text-xs text-gray-500">
                        attempted
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <span className="font-medium text-green-700">
                        {student.QuizzesPassed}
                      </span>

                      <span className="ml-1 text-xs text-gray-500">
                        passed
                      </span>
                    </td>

                    <td className="px-4 py-4 font-medium text-gray-700">
                      {student.QuizAttempts > 0
                        ? `${student.AverageQuizScore}%`
                        : "—"}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusClass(
                          student.EnrollmentStatus
                        )}`}
                      >
                        {student.EnrollmentStatus}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <button
                        onClick={() =>
                          setSelectedStudent(student)
                        }
                        className="font-medium text-blue-600 hover:text-blue-800"
                      >
                        View Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* STUDENT DETAILS MODAL */}

      {selectedStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedStudent(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Student Details
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  Enrollment, learning, coding, and quiz performance.
                </p>
              </div>

              <button
                onClick={() => setSelectedStudent(null)}
                className="rounded-md px-2 py-1 text-gray-500 hover:bg-gray-100"
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <DetailRow
                label="Student"
                value={selectedStudent.StudentName}
              />

              <DetailRow
                label="Email"
                value={
                  selectedStudent.StudentEmail || "Not available"
                }
              />

              <DetailRow
                label="Course"
                value={selectedStudent.CourseTitle}
              />

              <DetailRow
                label="Enrollment Status"
                value={selectedStudent.EnrollmentStatus}
              />

              <DetailRow
                label="Enrollment Date"
                value={formatDate(selectedStudent.EnrolledAt)}
              />

              <div className="border-t pt-4">
                <h3 className="mb-3 font-semibold text-gray-900">
                  Learning Progress
                </h3>

                <DetailRow
                  label="Completed Lessons"
                  value={`${selectedStudent.CompletedLessons} of ${selectedStudent.TotalLessons}`}
                />

                <DetailRow
                  label="Lesson Completion"
                  value={
                    selectedStudent.ProgressError
                      ? "Unavailable"
                      : `${selectedStudent.CompletionPercentage}%`
                  }
                />
              </div>

              <div className="border-t pt-4">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <Code2 className="h-4 w-4 text-violet-600" />
                  Coding Performance
                </h3>

                <DetailRow
                  label="Exercises Attempted"
                  value={selectedStudent.ExercisesAttempted}
                />

                <DetailRow
                  label="Exercises Passed"
                  value={selectedStudent.ExercisesPassed}
                />

                <DetailRow
                  label="Total Submissions"
                  value={selectedStudent.CodingSubmissions}
                />

                <DetailRow
                  label="Exercise Success Rate"
                  value={`${selectedStudent.CodingSuccessRate}%`}
                />

                <DetailRow
                  label="Latest Coding Activity"
                  value={
                    selectedStudent.RecentCodingActivity
                      ? formatDateTime(
                          selectedStudent.RecentCodingActivity.SubmittedAt
                        )
                      : "No submissions yet"
                  }
                />

                {selectedStudent.RecentCodingActivity && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Most recent exercise
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-900">
                      {selectedStudent.RecentCodingActivity.ExerciseTitle}
                    </p>

                    <span
                      className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-medium ${
                        isTrue(
                          selectedStudent.RecentCodingActivity.IsCorrect
                        )
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {isTrue(
                        selectedStudent.RecentCodingActivity.IsCorrect
                      )
                        ? "Passed"
                        : "Not passed"}
                    </span>
                  </div>
                )}
              </div>

              {/* QUIZ PERFORMANCE DETAILS */}

              <div className="border-t pt-4">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <ClipboardList className="h-4 w-4 text-blue-600" />
                  Quiz Performance
                </h3>

                <DetailRow
                  label="Quizzes Attempted"
                  value={selectedStudent.QuizzesAttempted}
                />

                <DetailRow
                  label="Quizzes Passed"
                  value={selectedStudent.QuizzesPassed}
                />

                <DetailRow
                  label="Quizzes Failed"
                  value={selectedStudent.QuizzesFailed}
                />

                <DetailRow
                  label="Total Submitted Attempts"
                  value={selectedStudent.QuizAttempts}
                />

                <DetailRow
                  label="Average Quiz Score"
                  value={`${selectedStudent.AverageQuizScore}%`}
                />

                <DetailRow
                  label="Quiz Success Rate"
                  value={`${selectedStudent.QuizSuccessRate}%`}
                />

                <DetailRow
                  label="Unfinished Attempts"
                  value={selectedStudent.UnfinishedQuizAttempts}
                />

                <DetailRow
                  label="Latest Quiz Activity"
                  value={
                    selectedStudent.RecentQuizActivity
                      ? formatDateTime(
                          selectedStudent.RecentQuizActivity.SubmittedAt
                        )
                      : "No submitted quiz attempts yet"
                  }
                />

                {selectedStudent.RecentQuizActivity && (
                  <div className="mt-3 rounded-lg bg-gray-50 p-3">
                    <p className="text-xs text-gray-500">
                      Most recent quiz
                    </p>

                    <p className="mt-1 text-sm font-medium text-gray-900">
                      {selectedStudent.RecentQuizActivity.QuizTitle}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700">
                        Score: {Number(
                          selectedStudent.RecentQuizActivity.Score || 0
                        )}%
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                          isTrue(
                            selectedStudent.RecentQuizActivity.IsPassed
                          )
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {isTrue(
                          selectedStudent.RecentQuizActivity.IsPassed
                        )
                          ? "Passed"
                          : "Failed"}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {selectedStudent.ProgressError && (
                <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                  Progress details could not be loaded:{" "}
                  {selectedStudent.ProgressError}
                </p>
              )}
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Link
                to={`/instructor/courses/${selectedStudent.CourseID}`}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                View Course
              </Link>

              <button
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

function StatCard({ title, value, description, icon }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">
          {title}
        </p>

        {icon}
      </div>

      <p className="mt-2 text-3xl font-bold text-gray-900">
        {value}
      </p>

      <p className="mt-1 text-xs text-gray-500">
        {description}
      </p>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="flex flex-col gap-1 border-b border-gray-100 pb-3 sm:flex-row sm:justify-between">
      <span className="text-sm text-gray-500">{label}</span>

      <span className="break-words text-sm font-medium text-gray-900 sm:text-right">
        {value}
      </span>
    </div>
  );
}
