
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Code2,
  FileText,
  PlayCircle,
  RefreshCw,
  History,
  FlaskConical,
} from "lucide-react";

import { Button, buttonVariants } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

import CourseQuizList from "../../components/quizzes/CourseQuizList";
import CodePlayground from "../../components/exercises/CodePlayground";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

// --------------------------------------------------
// API HELPERS
// --------------------------------------------------

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function extractList(payload, keys = []) {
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
}

// --------------------------------------------------
// DATA NORMALIZATION
// --------------------------------------------------

function normalizeLesson(lesson, index) {
  return {
    lessonId:
      lesson.LessonID ??
      lesson.lessonId ??
      lesson.id ??
      `lesson-${index + 1}`,

    title:
      lesson.Title ??
      lesson.LessonTitle ??
      lesson.title ??
      `Lesson ${index + 1}`,

    type: String(
      lesson.ContentType ?? lesson.type ?? lesson.kind ?? "lesson"
    ).toLowerCase(),

    content:
      lesson.Content ??
      lesson.Body ??
      lesson.Description ??
      lesson.content ??
      "",

    videoUrl: lesson.VideoUrl ?? lesson.videoUrl ?? "",

    quizId: lesson.QuizID ?? lesson.quizId ?? null,

    completed: Boolean(
      lesson.IsCompleted ??
        lesson.completed ??
        lesson.isCompleted ??
        false
    ),
  };
}

function normalizeModule(module, index) {
  const rawLessons = Array.isArray(module.lessons)
    ? module.lessons
    : Array.isArray(module.Lessons)
      ? module.Lessons
      : [];

  return {
    moduleId:
      module.ModuleID ??
      module.moduleId ??
      module.id ??
      `module-${index + 1}`,

    title:
      module.Title ??
      module.ModuleTitle ??
      module.title ??
      `Module ${index + 1}`,

    orderIndex: Number(
      module.OrderNo ?? module.OrderIndex ?? module.orderIndex ?? index + 1
    ),

    lessons: rawLessons.map(normalizeLesson),
  };
}

function normalizeExercise(exercise, index) {
  return {
    exerciseId:
      exercise.ExerciseID ??
      exercise.exerciseId ??
      exercise.id ??
      `exercise-${index + 1}`,

    title:
      exercise.Title ??
      exercise.title ??
      `Exercise ${index + 1}`,

    instructions:
      exercise.Instructions ??
      exercise.instructions ??
      "",

    exerciseType:
      exercise.ExerciseType ??
      exercise.exerciseType ??
      "JavaScript",

    starterCode:
      exercise.StarterCode ??
      exercise.starterCode ??
      "",

    testCaseCount:
      exercise.TestCaseCount ??
      exercise.testCaseCount ??
      0,
  };
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString();
}

// --------------------------------------------------
// PLAYGROUND HELPERS
// --------------------------------------------------

function getInitialPlaygroundCode(exercise) {
  const type = String(exercise?.exerciseType || "").toLowerCase();
  const starterCode = exercise?.starterCode || "";

  return {
    html: type === "html" ? starterCode : undefined,

    css: type === "css" ? starterCode : undefined,

    javascript:
      type === "javascript" || type === "js"
        ? starterCode
        : undefined,
  };
}

function combinePlaygroundCode(code) {
  return [
    "<!-- HTML -->",
    code.html || "",
    "",
    "/* CSS */",
    code.css || "",
    "",
    "/* JavaScript */",
    code.javascript || "",
  ].join("\n");
}

function normalizeTestResults(result) {
  const candidates = [
    result?.testResults,
    result?.results,
    result?.submission?.testResults,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;

    if (Array.isArray(candidate?.results)) {
      return candidate.results;
    }

    if (Array.isArray(candidate?.testResults)) {
      return candidate.testResults;
    }
  }

  return [];
}

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function LearnCourse() {
  const navigate = useNavigate();
  const { courseId } = useParams();

  // Course information
  const [courseTitle, setCourseTitle] = useState("Course Workspace");
  const [courseDescription, setCourseDescription] = useState("");

  // Curriculum
  const [modules, setModules] = useState([]);
  const [expandedModules, setExpandedModules] = useState({});
  const [activeLessonId, setActiveLessonId] = useState(null);
  const [completedIds, setCompletedIds] = useState({});

  // Exercises
  const [exercises, setExercises] = useState([]);
  const [selectedExerciseId, setSelectedExerciseId] = useState(null);
  const [testResults, setTestResults] = useState([]);
  const [submissionFeedback, setSubmissionFeedback] = useState("");
  const [submissions, setSubmissions] = useState([]);

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingExercises, setIsLoadingExercises] = useState(false);
  const [isLoadingSubmissions, setIsLoadingSubmissions] = useState(false);
  const [isSubmittingExercise, setIsSubmittingExercise] = useState(false);
  const [isSavingProgress, setIsSavingProgress] = useState(false);

  const [statusMessage, setStatusMessage] = useState(null);

  // --------------------------------------------------
  // FETCH HELPER
  // --------------------------------------------------

  const fetchJson = useCallback(async (path, options = {}) => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        ...getAuthHeaders(),
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || data.success === false) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }, []);

  // --------------------------------------------------
  // LOAD COURSE CONTENT
  // --------------------------------------------------

  const loadCourseContent = useCallback(async () => {
    if (!courseId) {
      setIsLoading(false);
      setStatusMessage({
        type: "error",
        text: "Missing course ID in route.",
      });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      const [courseData, modulesData, progressData] = await Promise.all([
        fetchJson(`/courses/${courseId}`),
        fetchJson(`/courses/${courseId}/modules`),
        fetchJson(`/courses/${courseId}/progress`).catch(() => null),
      ]);

      const course = courseData.course || courseData.data || courseData;

      setCourseTitle(course.Title ?? course.title ?? "Course Workspace");

      setCourseDescription(
        course.Description ?? course.description ?? ""
      );

      const rawModules = extractList(modulesData, [
        "modules",
        "items",
      ]);

      const normalizedModules = rawModules
        .map(normalizeModule)
        .sort((a, b) => a.orderIndex - b.orderIndex);

      const hydratedModules = await Promise.all(
        normalizedModules.map(async (module) => {
          if (module.lessons.length > 0) {
            return module;
          }

          try {
            const lessonsData = await fetchJson(
              `/modules/${module.moduleId}/lessons`
            );

            const lessons = extractList(lessonsData, [
              "lessons",
              "items",
            ]).map(normalizeLesson);

            return {
              ...module,
              lessons,
            };
          } catch {
            return module;
          }
        })
      );

      const completedMap = {};
      const initialExpanded = {};

      let firstLessonId = null;

      hydratedModules.forEach((module, index) => {
        initialExpanded[module.moduleId] = index === 0;

        module.lessons.forEach((lesson) => {
          if (firstLessonId === null) {
            firstLessonId = lesson.lessonId;
          }

          if (lesson.completed) {
            completedMap[lesson.lessonId] = true;
          }
        });
      });

      if (progressData) {
        const progressLessons = extractList(progressData, [
          "lessons",
          "completedLessons",
          "items",
        ]);

        progressLessons.forEach((entry) => {
          const lessonId =
            entry.LessonID ?? entry.lessonId ?? entry.id;

          if (
            lessonId !== undefined &&
            lessonId !== null &&
            Boolean(entry.IsCompleted ?? entry.completed ?? false)
          ) {
            completedMap[lessonId] = true;
          }
        });
      }

      setModules(hydratedModules);
      setExpandedModules(initialExpanded);
      setCompletedIds(completedMap);
      setActiveLessonId(firstLessonId);
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "Unable to load course lessons.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [courseId, fetchJson]);

  useEffect(() => {
    loadCourseContent();
  }, [loadCourseContent]);

  // --------------------------------------------------
  // DERIVED DATA
  // --------------------------------------------------

  const allLessons = useMemo(
    () => modules.flatMap((module) => module.lessons),
    [modules]
  );

  const activeLesson = useMemo(
    () =>
      allLessons.find(
        (lesson) => String(lesson.lessonId) === String(activeLessonId)
      ) ||
      allLessons[0] ||
      null,
    [allLessons, activeLessonId]
  );

  const selectedExercise = useMemo(
    () =>
      exercises.find(
        (exercise) =>
          String(exercise.exerciseId) === String(selectedExerciseId)
      ) || null,
    [exercises, selectedExerciseId]
  );

  const completedCount = useMemo(
    () =>
      allLessons.filter((lesson) => completedIds[lesson.lessonId]).length,
    [allLessons, completedIds]
  );

  const progressPercent =
    allLessons.length > 0
      ? Math.round((completedCount / allLessons.length) * 100)
      : 0;

  // --------------------------------------------------
  // LOAD EXERCISES
  // --------------------------------------------------

  const loadExercises = useCallback(async () => {
    if (!activeLesson) {
      setExercises([]);
      setSelectedExerciseId(null);
      return;
    }

    setIsLoadingExercises(true);

    setExercises([]);
    setSelectedExerciseId(null);
    setTestResults([]);
    setSubmissionFeedback("");
    setSubmissions([]);

    try {
      const data = await fetchJson(
        `/lessons/${activeLesson.lessonId}/exercises`
      );

      const exerciseList = extractList(data, [
        "exercises",
        "items",
      ]).map(normalizeExercise);

      setExercises(exerciseList);

      if (exerciseList.length > 0) {
        setSelectedExerciseId(exerciseList[0].exerciseId);
      }
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "Unable to load lesson exercises.",
      });
    } finally {
      setIsLoadingExercises(false);
    }
  }, [activeLesson, fetchJson]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  // --------------------------------------------------
  // LOAD SUBMISSION HISTORY
  // --------------------------------------------------

  const loadSubmissions = useCallback(async () => {
    if (!selectedExercise) {
      setSubmissions([]);
      return;
    }

    setIsLoadingSubmissions(true);

    try {
      const data = await fetchJson(
        `/exercises/${selectedExercise.exerciseId}/submissions`
      );

      setSubmissions(
        extractList(data, ["submissions", "items"])
      );
    } catch (error) {
      setSubmissions([]);

      setStatusMessage({
        type: "error",
        text: error.message || "Unable to load submission history.",
      });
    } finally {
      setIsLoadingSubmissions(false);
    }
  }, [selectedExercise, fetchJson]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  // --------------------------------------------------
  // CURRICULUM ACTIONS
  // --------------------------------------------------

  function toggleModule(moduleId) {
    setExpandedModules((previous) => ({
      ...previous,
      [moduleId]: !previous[moduleId],
    }));
  }

  // --------------------------------------------------
  // MARK LESSON COMPLETED
  // --------------------------------------------------

  async function handleMarkCompleted(lesson) {
    if (!lesson || isSavingProgress) return;

    setIsSavingProgress(true);
    setStatusMessage(null);

    try {
      await fetchJson(`/lessons/${lesson.lessonId}/progress`, {
        method: "PUT",
        body: JSON.stringify({
          IsCompleted: true,
        }),
      });

      setCompletedIds((previous) => ({
        ...previous,
        [lesson.lessonId]: true,
      }));

      setStatusMessage({
        type: "success",
        text: `Marked "${lesson.title}" as completed.`,
      });
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "Could not save lesson progress.",
      });
    } finally {
      setIsSavingProgress(false);
    }
  }

  // --------------------------------------------------
  // SUBMIT PLAYGROUND CODE
  // --------------------------------------------------

  async function handleSubmitExercise(playgroundCode) {
    if (!selectedExercise || isSubmittingExercise) return;

    const submittedCode = combinePlaygroundCode(playgroundCode);

    if (!submittedCode.trim()) {
      setSubmissionFeedback("Please write some code before submitting.");
      return;
    }

    setIsSubmittingExercise(true);
    setTestResults([]);
    setSubmissionFeedback("");

    try {
      const result = await fetchJson(
        `/exercises/${selectedExercise.exerciseId}/submissions`,
        {
          method: "POST",
          body: JSON.stringify({
            SubmittedCode: submittedCode,
          }),
        }
      );

      const submission = result.submission || {};

      setSubmissionFeedback(
        submission.Feedback ||
          submission.feedback ||
          result.message ||
          "Your submission was received."
      );

      setTestResults(normalizeTestResults(result));

      const historyData = await fetchJson(
        `/exercises/${selectedExercise.exerciseId}/submissions`
      );

      setSubmissions(
        extractList(historyData, ["submissions", "items"])
      );
    } catch (error) {
      setSubmissionFeedback(
        error.message || "Unable to submit your exercise."
      );
    } finally {
      setIsSubmittingExercise(false);
    }
  }

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="h-96 animate-pulse rounded bg-muted" />
          <div className="h-96 animate-pulse rounded bg-muted lg:col-span-2" />
        </div>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN UI
  // --------------------------------------------------

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* COURSE HEADER */}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Link
              to="/student/my-courses"
              className={buttonVariants({
                variant: "ghost",
                size: "sm",
              })}
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              My Courses
            </Link>

            <Badge variant="secondary">
              {progressPercent}% Complete
            </Badge>
          </div>

          <h1 className="text-2xl font-bold tracking-tight">
            {courseTitle}
          </h1>

          {courseDescription && (
            <p className="text-sm text-muted-foreground">
              {courseDescription}
            </p>
          )}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadCourseContent}
        >
          <RefreshCw className="mr-1.5 h-4 w-4" />
          Reload
        </Button>
      </div>

      {/* COURSE PROGRESS */}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Course Progress</span>

          <span>
            {completedCount} / {allLessons.length} lessons completed
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* STATUS MESSAGE */}

      {statusMessage && (
        <div
          role="status"
          className={`rounded-md border px-4 py-3 text-sm ${
            statusMessage.type === "error"
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-emerald-300 bg-emerald-50 text-emerald-700"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* CURRICULUM AND LESSON WORKSPACE */}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* CURRICULUM SIDEBAR */}

        <Card className="h-fit shadow-xs">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              Curriculum
            </CardTitle>

            <CardDescription>
              {modules.length} module(s) · {allLessons.length} lesson(s)
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-2">
            {modules.length === 0 ? (
              <p className="py-4 text-sm text-muted-foreground">
                No modules found for this course yet.
              </p>
            ) : (
              modules.map((module) => {
                const isOpen = Boolean(
                  expandedModules[module.moduleId]
                );

                return (
                  <div
                    key={module.moduleId}
                    className="rounded-md border"
                  >
                    <button
                      type="button"
                      onClick={() => toggleModule(module.moduleId)}
                      className="flex w-full items-center justify-between px-3 py-2.5 text-left text-sm font-medium hover:bg-muted/50"
                    >
                      <span>{module.title}</span>

                      {isOpen ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="divide-y border-t">
                        {module.lessons.length === 0 ? (
                          <p className="px-3 py-2 text-xs text-muted-foreground">
                            No lessons in this module.
                          </p>
                        ) : (
                          module.lessons.map((lesson) => {
                            const isActive =
                              String(activeLesson?.lessonId) ===
                              String(lesson.lessonId);

                            const isDone = Boolean(
                              completedIds[lesson.lessonId]
                            );

                            return (
                              <button
                                key={lesson.lessonId}
                                type="button"
                                onClick={() =>
                                  setActiveLessonId(lesson.lessonId)
                                }
                                className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition ${
                                  isActive
                                    ? "bg-emerald-50 font-medium text-emerald-900"
                                    : "hover:bg-muted/40"
                                }`}
                              >
                                <span className="flex items-center gap-2">
                                  {isDone ? (
                                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                  ) : lesson.type === "video" ? (
                                    <PlayCircle className="h-4 w-4 shrink-0 text-muted-foreground" />
                                  ) : (
                                    <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                                  )}

                                  <span className="line-clamp-2">
                                    {lesson.title}
                                  </span>
                                </span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* ACTIVE LESSON */}

        <div className="space-y-4 lg:col-span-2">
          {!activeLesson ? (
            <Card>
              <CardContent className="py-10 text-center text-sm text-muted-foreground">
                Select a lesson from the curriculum to start learning.
              </CardContent>
            </Card>
          ) : (
            <>
              {/* LESSON CONTENT */}

              <Card className="shadow-xs">
                <CardHeader className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="outline" className="capitalize">
                      {activeLesson.type}
                    </Badge>

                    {completedIds[activeLesson.lessonId] && (
                      <Badge className="bg-emerald-600 text-white">
                        Completed
                      </Badge>
                    )}
                  </div>

                  <CardTitle className="text-xl">
                    {activeLesson.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  {activeLesson.videoUrl && (
                    <div className="aspect-video overflow-hidden rounded-md border bg-black">
                      <video
                        controls
                        src={activeLesson.videoUrl}
                        className="h-full w-full"
                      />
                    </div>
                  )}

                  <div className="whitespace-pre-wrap rounded-md border bg-muted/30 p-4 text-sm leading-relaxed">
                    {activeLesson.content ||
                      "Lesson materials and notes will appear here."}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <Button
                      type="button"
                      disabled={
                        isSavingProgress ||
                        Boolean(completedIds[activeLesson.lessonId])
                      }
                      onClick={() => handleMarkCompleted(activeLesson)}
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="mr-1.5 h-4 w-4" />

                      {completedIds[activeLesson.lessonId]
                        ? "Lesson Completed"
                        : isSavingProgress
                          ? "Saving..."
                          : "Mark as Completed"}
                    </Button>

                    {activeLesson.quizId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          navigate(
                            `/student/quizzes/${activeLesson.quizId}`
                          )
                        }
                      >
                        <ClipboardCheck className="mr-1.5 h-4 w-4" />
                        Take Lesson Quiz
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* CODING EXERCISES */}

              <Card className="shadow-xs">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Code2 className="h-4 w-4 text-emerald-600" />
                    Coding Exercises
                  </CardTitle>

                  <CardDescription>
                    Practice the concepts from this lesson and submit your
                    solutions.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-5">
                  {isLoadingExercises ? (
                    <p className="text-sm text-muted-foreground">
                      Loading exercises...
                    </p>
                  ) : exercises.length === 0 ? (
                    <div className="rounded-md border border-dashed p-6 text-center">
                      <Code2 className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />

                      <p className="text-sm font-medium">
                        No exercises available
                      </p>

                      <p className="mt-1 text-xs text-muted-foreground">
                        Your instructor has not added exercises to this lesson
                        yet.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* EXERCISE SELECTION */}

                      <div className="space-y-2">
                        <label className="text-sm font-medium">
                          Select an exercise
                        </label>

                        <div className="grid gap-2 sm:grid-cols-2">
                          {exercises.map((exercise) => (
                            <button
                              key={exercise.exerciseId}
                              type="button"
                              onClick={() =>
                                setSelectedExerciseId(exercise.exerciseId)
                              }
                              className={`rounded-md border p-3 text-left transition ${
                                String(selectedExerciseId) ===
                                String(exercise.exerciseId)
                                  ? "border-emerald-500 bg-emerald-50"
                                  : "hover:bg-muted/50"
                              }`}
                            >
                              <p className="text-sm font-medium">
                                {exercise.title}
                              </p>

                              <div className="mt-2 flex flex-wrap gap-2">
                                <Badge variant="outline">
                                  {exercise.exerciseType}
                                </Badge>

                                <Badge variant="secondary">
                                  {exercise.testCaseCount} test(s)
                                </Badge>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>

                      {selectedExercise && (
                        <>
                          {/* EXERCISE INSTRUCTIONS */}

                          <div className="space-y-3 rounded-md border p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <h3 className="font-semibold">
                                {selectedExercise.title}
                              </h3>

                              <Badge variant="outline">
                                {selectedExercise.exerciseType}
                              </Badge>
                            </div>

                            <div>
                              <h4 className="mb-1 text-sm font-medium">
                                Instructions
                              </h4>

                              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                                {selectedExercise.instructions ||
                                  "Follow the exercise requirements and submit your solution."}
                              </p>
                            </div>
                          </div>

                          {/* COMBINED CODE PLAYGROUND */}

                          <CodePlayground
                            key={selectedExercise.exerciseId}
                            initialCode={getInitialPlaygroundCode(
                              selectedExercise
                            )}
                            onSubmit={handleSubmitExercise}
                            isSubmitting={isSubmittingExercise}
                          />

                          {/* SUBMISSION FEEDBACK */}

                          {submissionFeedback && (
                            <div
                              role="status"
                              className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
                            >
                              <div className="mb-1 flex items-center gap-2 font-semibold">
                                <CheckCircle2 className="h-4 w-4" />
                                Submission Feedback
                              </div>

                              <p className="whitespace-pre-wrap">
                                {submissionFeedback}
                              </p>
                            </div>
                          )}

                          {/* TEST RESULTS */}

                          {testResults.length > 0 && (
                            <div className="space-y-3 rounded-md border p-4">
                              <h4 className="flex items-center gap-2 text-sm font-semibold">
                                <FlaskConical className="h-4 w-4" />
                                Test Results
                              </h4>

                              <div className="space-y-2">
                                {testResults.map((test, index) => {
                                  const passed = Boolean(
                                    test.passed ??
                                      test.isCorrect ??
                                      test.success
                                  );

                                  return (
                                    <div
                                      key={test.testCaseId ?? index}
                                      className="flex items-start justify-between gap-3 rounded-md bg-muted/40 p-3"
                                    >
                                      <div className="space-y-1">
                                        <p className="text-sm font-medium">
                                          {test.name ||
                                            test.RuleType ||
                                            `Test ${index + 1}`}
                                        </p>

                                        {(test.message ||
                                          test.feedback ||
                                          test.ErrorMessage) && (
                                          <p className="text-xs text-muted-foreground">
                                            {test.message ||
                                              test.feedback ||
                                              test.ErrorMessage}
                                          </p>
                                        )}
                                      </div>

                                      <Badge
                                        variant="secondary"
                                        className={
                                          passed
                                            ? "bg-emerald-100 text-emerald-800"
                                            : "bg-red-100 text-red-800"
                                        }
                                      >
                                        {passed ? "Passed" : "Failed"}
                                      </Badge>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* SUBMISSION HISTORY */}

                          <div className="space-y-3 border-t pt-4">
                            <div className="flex items-center justify-between">
                              <h4 className="flex items-center gap-2 text-sm font-semibold">
                                <History className="h-4 w-4" />
                                Submission History
                              </h4>

                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={loadSubmissions}
                                disabled={isLoadingSubmissions}
                              >
                                <RefreshCw className="mr-1 h-3.5 w-3.5" />
                                Refresh
                              </Button>
                            </div>

                            {isLoadingSubmissions ? (
                              <p className="text-xs text-muted-foreground">
                                Loading submission history...
                              </p>
                            ) : submissions.length === 0 ? (
                              <p className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground">
                                You have not submitted this exercise yet.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {submissions.map((submission, index) => {
                                  const submissionId =
                                    submission.SubmissionID ??
                                    submission.submissionId ??
                                    index;

                                  const isCorrect = Boolean(
                                    submission.IsCorrect ??
                                      submission.isCorrect
                                  );

                                  return (
                                    <div
                                      key={submissionId}
                                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                                    >
                                      <div className="space-y-1">
                                        <p className="text-sm font-medium">
                                          Submission #{submissionId}
                                        </p>

                                        <p className="text-xs text-muted-foreground">
                                          {formatDate(
                                            submission.SubmittedAt ??
                                              submission.submittedAt
                                          )}
                                        </p>

                                        {(submission.Feedback ??
                                          submission.feedback) && (
                                          <p className="text-xs text-muted-foreground">
                                            {submission.Feedback ??
                                              submission.feedback}
                                          </p>
                                        )}
                                      </div>

                                      <Badge
                                        variant="secondary"
                                        className={
                                          isCorrect
                                            ? "bg-emerald-100 text-emerald-800"
                                            : ""
                                        }
                                      >
                                        {isCorrect
                                          ? "Correct"
                                          : "Submitted"}
                                      </Badge>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* COURSE QUIZZES */}

      <CourseQuizList courseId={courseId} />
    </div>
  );
}
