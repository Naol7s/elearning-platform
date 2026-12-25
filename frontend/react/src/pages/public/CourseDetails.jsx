
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  ChevronRight,
  GraduationCap,
  Layers,
  User,
} from "lucide-react";

import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const TOKEN_STORAGE_KEY = "syntaxcraft_token";

// --------------------------------------------------
// API HELPERS
// --------------------------------------------------

async function fetchAPI(url, token, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const error = new Error(
      data.message || "Something went wrong. Please try again."
    );

    error.status = response.status;
    throw error;
  }

  return data;
}

const isValidEnrollment = (enrollment) =>
  ["Active", "Completed"].includes(enrollment?.Status);

async function loadModuleLessons(modules, token) {
  return Promise.all(
    modules.map(async (module) => {
      const lessonData = await fetchAPI(
        `${API_BASE_URL}/modules/${encodeURIComponent(
          module.ModuleID
        )}/lessons`,
        token
      );

      return {
        ...module,
        lessons: Array.isArray(lessonData.lessons)
          ? lessonData.lessons
          : [],
      };
    })
  );
}

async function loadCourseProgress(courseId, token) {
  return fetchAPI(
    `${API_BASE_URL}/courses/${encodeURIComponent(
      courseId
    )}/progress`,
    token
  );
}

// --------------------------------------------------
// COURSE DETAILS PAGE
// --------------------------------------------------

export default function CourseDetails() {
  const { courseId } = useParams();

  // Course information
  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [activeLessonId, setActiveLessonId] = useState(null);

  // Enrollment and progress
  const [enrollment, setEnrollment] = useState(null);
  const [courseProgress, setCourseProgress] = useState(null);

  // Loading states
  const [isLoading, setIsLoading] = useState(true);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isSavingProgress, setIsSavingProgress] = useState(false);

  // Certificate states
  const [certificate, setCertificate] = useState(null);
  const [isIssuingCertificate, setIsIssuingCertificate] =
    useState(false);
  const [certificateError, setCertificateError] = useState("");
  const [certificateMessage, setCertificateMessage] = useState("");

  // Error messages
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const isEnrolled = isValidEnrollment(enrollment);

  // --------------------------------------------------
  // 1. LOAD COURSE AND ENROLLMENT
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    async function loadCourseDetails() {
      setIsLoading(true);
      setError("");
      setActionError("");
      setCertificate(null);
      setCertificateError("");
      setCertificateMessage("");

      setCourse(null);
      setModules([]);
      setEnrollment(null);
      setCourseProgress(null);
      setActiveLessonId(null);

      try {
        const token = localStorage.getItem(TOKEN_STORAGE_KEY);

        // Authentication is required to access course details.
        if (!token) {
          throw new Error("Please log in to access course content.");
        }

        const requestOptions = {
          signal: controller.signal,
        };

        const [courseData, enrollmentData] = await Promise.all([
          fetchAPI(
            `${API_BASE_URL}/courses/${encodeURIComponent(courseId)}`,
            token,
            requestOptions
          ),
          fetchAPI(
            `${API_BASE_URL}/enrollments/me`,
            token,
            requestOptions
          ),
        ]);

        if (controller.signal.aborted) return;

        const currentCourse = courseData.course;

        if (!currentCourse) {
          throw new Error("Course information was not returned.");
        }

        const enrollments = Array.isArray(enrollmentData.enrollments)
          ? enrollmentData.enrollments
          : [];

        const currentEnrollment = enrollments.find(
          (item) =>
            String(item.CourseID) === String(courseId)
        );

        setCourse(currentCourse);
        setEnrollment(currentEnrollment || null);

        // Load module information.
        const moduleData = await fetchAPI(
          `${API_BASE_URL}/courses/${encodeURIComponent(
            courseId
          )}/modules`,
          token,
          requestOptions
        );

        const courseModules = Array.isArray(moduleData.modules)
          ? moduleData.modules
          : [];

        if (controller.signal.aborted) return;

        // Do not download lesson content before enrollment.
        if (!isValidEnrollment(currentEnrollment)) {
          setModules(
            courseModules.map((module) => ({
              ...module,
              lessons: [],
            }))
          );
          return;
        }

        // Enrolled students can access lesson content.
        const modulesWithLessons = await loadModuleLessons(
          courseModules,
          token
        );

        if (controller.signal.aborted) return;

        setModules(modulesWithLessons);

        // Load the student's course progress.
        try {
          const progressData = await loadCourseProgress(
            courseId,
            token
          );

          if (!controller.signal.aborted) {
            setCourseProgress(progressData);
          }
        } catch (progressError) {
          console.error(
            "Unable to load course progress:",
            progressError
          );
        }

        // Select the first lesson.
        const firstLesson = modulesWithLessons
          .flatMap((module) => module.lessons || [])
          .sort((a, b) => {
            const moduleA = modulesWithLessons.find(
              (module) =>
                String(module.ModuleID) === String(a.ModuleID)
            );

            const moduleB = modulesWithLessons.find(
              (module) =>
                String(module.ModuleID) === String(b.ModuleID)
            );

            return (
              (moduleA?.OrderNo ?? 0) -
                (moduleB?.OrderNo ?? 0) ||
              (a.OrderNo ?? 0) - (b.OrderNo ?? 0)
            );
          })[0];

        if (!controller.signal.aborted) {
          setActiveLessonId(firstLesson?.LessonID ?? null);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err.message || "Unable to load course details."
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    if (courseId) {
      loadCourseDetails();
    } else {
      setError("Invalid course ID.");
      setIsLoading(false);
    }

    return () => controller.abort();
  }, [courseId]);

  // --------------------------------------------------
  // 2. LESSON AND PROGRESS DATA
  // --------------------------------------------------

  const allLessons = useMemo(
    () => modules.flatMap((module) => module.lessons || []),
    [modules]
  );

  const activeLesson = allLessons.find(
    (lesson) =>
      String(lesson.LessonID) === String(activeLessonId)
  );

  const activeModule = modules.find((module) =>
    (module.lessons || []).some(
      (lesson) =>
        String(lesson.LessonID) === String(activeLessonId)
    )
  );

  const progressSummary = courseProgress?.summary || {};

  const totalLessons =
    progressSummary.TotalLessons ?? allLessons.length;

  const completedLessons =
    progressSummary.CompletedLessons ?? 0;

  const progressPercent = Math.min(
    100,
    Math.max(
      0,
      Number(progressSummary.CompletionPercentage) || 0
    )
  );

  const isLessonCompleted = (lessonId) =>
    Boolean(
      courseProgress?.lessons?.find(
        (lesson) =>
          String(lesson.LessonID) === String(lessonId) &&
          Boolean(lesson.IsCompleted)
      )
    );

  const isCurrentCompleted = activeLesson
    ? isLessonCompleted(activeLesson.LessonID)
    : false;

  // --------------------------------------------------
  // 3. RECORD LESSON VISITS
  // --------------------------------------------------

  const recordLessonVisit = async (lessonId, force = false) => {
    if ((!isEnrolled && !force) || !lessonId) return;

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!token) return;

    try {
      await fetchAPI(
        `${API_BASE_URL}/lessons/${encodeURIComponent(
          lessonId
        )}/progress/visit`,
        token,
        {
          method: "POST",
        }
      );
    } catch (err) {
      console.error("Unable to record lesson visit:", err);
    }
  };

  const handleSelectLesson = (lesson) => {
    if (!lesson?.LessonID || !isEnrolled) return;

    setActiveLessonId(lesson.LessonID);
    setActionError("");

    recordLessonVisit(lesson.LessonID);
  };

  // --------------------------------------------------
  // 4. ENROLL IN COURSE
  // --------------------------------------------------

  const handleEnroll = async () => {
    if (isEnrolling) return;

    setIsEnrolling(true);
    setActionError("");

    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (!token) {
        throw new Error("Please log in before enrolling.");
      }

      const data = await fetchAPI(
        `${API_BASE_URL}/enrollments`,
        token,
        {
          method: "POST",
          body: JSON.stringify({
            CourseID: Number(courseId),
          }),
        }
      );

      setEnrollment(data.enrollment || {
        CourseID: Number(courseId),
        Status: "Active",
      });

      // Load course progress after successful enrollment.
      const progressData = await loadCourseProgress(
        courseId,
        token
      );

      setCourseProgress(progressData);

      // Load lesson content after enrollment.
      const moduleData = await fetchAPI(
        `${API_BASE_URL}/courses/${encodeURIComponent(
          courseId
        )}/modules`,
        token
      );

      const courseModules = Array.isArray(moduleData.modules)
        ? moduleData.modules
        : [];

      const modulesWithLessons = await loadModuleLessons(
        courseModules,
        token
      );

      setModules(modulesWithLessons);

      const firstLesson = modulesWithLessons
        .flatMap((module) => module.lessons || [])
        .sort((a, b) => {
          const moduleA = modulesWithLessons.find(
            (module) =>
              String(module.ModuleID) === String(a.ModuleID)
          );

          const moduleB = modulesWithLessons.find(
            (module) =>
              String(module.ModuleID) === String(b.ModuleID)
          );

          return (
            (moduleA?.OrderNo ?? 0) -
              (moduleB?.OrderNo ?? 0) ||
            (a.OrderNo ?? 0) - (b.OrderNo ?? 0)
          );
        })[0];

      if (firstLesson) {
        setActiveLessonId(firstLesson.LessonID);
        await recordLessonVisit(firstLesson.LessonID, true);
      }
    } catch (err) {
      setActionError(
        err.message || "Unable to enroll in this course."
      );
    } finally {
      setIsEnrolling(false);
    }
  };

  // --------------------------------------------------
  // 5. MARK LESSON COMPLETE OR INCOMPLETE
  // --------------------------------------------------

  const handleToggleComplete = async () => {
    if (!activeLesson || !isEnrolled || isSavingProgress) {
      return;
    }

    setIsSavingProgress(true);
    setActionError("");

    const nextCompleted = !isCurrentCompleted;

    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (!token) {
        throw new Error("Please log in again.");
      }

      const data = await fetchAPI(
        `${API_BASE_URL}/lessons/${encodeURIComponent(
          activeLesson.LessonID
        )}/progress`,
        token,
        {
          method: "PUT",
          body: JSON.stringify({
            IsCompleted: nextCompleted,
          }),
        }
      );

      // Refresh the complete progress response from the backend.
      try {
        const refreshedProgress = await loadCourseProgress(
          courseId,
          token
        );

        setCourseProgress(refreshedProgress);

        if (refreshedProgress.enrollment?.Status) {
          setEnrollment((previous) => ({
            ...previous,
            ...refreshedProgress.enrollment,
          }));
        }
      } catch (refreshError) {
        console.error(
          "Unable to refresh course progress:",
          refreshError
        );

        // Use the completion endpoint's returned data as fallback.
        setCourseProgress((previous) => {
          const previousLessons = previous?.lessons || [];

          const updatedLessons = previousLessons.some(
            (lesson) =>
              String(lesson.LessonID) ===
              String(activeLesson.LessonID)
          )
            ? previousLessons.map((lesson) =>
                String(lesson.LessonID) ===
                String(activeLesson.LessonID)
                  ? {
                      ...lesson,
                      IsCompleted: nextCompleted,
                    }
                  : lesson
              )
            : [
                ...previousLessons,
                {
                  LessonID: activeLesson.LessonID,
                  IsCompleted: nextCompleted,
                },
              ];

          return {
            ...previous,
            lessons: updatedLessons,
            summary: data.courseProgress
              ? {
                  TotalLessons:
                    data.courseProgress.totalLessons,
                  CompletedLessons:
                    data.courseProgress.completedLessons,
                  CompletionPercentage:
                    data.courseProgress.completionPercentage,
                }
              : previous?.summary,
          };
        });

        if (data.courseProgress?.enrollmentStatus) {
          setEnrollment((previous) => ({
            ...previous,
            Status: data.courseProgress.enrollmentStatus,
          }));
        }
      }
    } catch (err) {
      setActionError(
        err.message || "Unable to update lesson completion."
      );
    } finally {
      setIsSavingProgress(false);
    }
  };

  // --------------------------------------------------
  // 6. ISSUE COURSE CERTIFICATE
  // --------------------------------------------------

  const handleIssueCertificate = async () => {
    if (isIssuingCertificate) return;

    setIsIssuingCertificate(true);
    setCertificateError("");
    setCertificateMessage("");

    try {
      const token = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (!token) {
        throw new Error("Please log in to get your certificate.");
      }

      if (progressPercent < 100 || totalLessons === 0) {
        throw new Error(
          "Complete all lessons before requesting your certificate."
        );
      }

      const data = await fetchAPI(
        `${API_BASE_URL}/courses/${encodeURIComponent(
          courseId
        )}/certificates`,
        token,
        {
          method: "POST",
        }
      );

      if (!data.certificate) {
        throw new Error(
          "The certificate was not returned by the server."
        );
      }

      setCertificate(data.certificate);

      setCertificateMessage(
        data.message || "Your certificate is ready!"
      );

      const progressData = await loadCourseProgress(
        courseId,
        token
      );

      setCourseProgress(progressData);

      if (progressData.enrollment?.Status) {
        setEnrollment((previous) => ({
          ...previous,
          ...progressData.enrollment,
        }));
      }
    } catch (err) {
      setCertificateError(
        err.message || "Unable to issue your certificate."
      );
    } finally {
      setIsIssuingCertificate(false);
    }
  };

  // --------------------------------------------------
  // 7. LESSON NAVIGATION
  // --------------------------------------------------

  const activeIndex = allLessons.findIndex(
    (lesson) =>
      String(lesson.LessonID) === String(activeLessonId)
  );

  const handlePrevious = () => {
    if (activeIndex > 0) {
      handleSelectLesson(allLessons[activeIndex - 1]);
    }
  };

  const handleNext = () => {
    if (
      activeIndex >= 0 &&
      activeIndex < allLessons.length - 1
    ) {
      handleSelectLesson(allLessons[activeIndex + 1]);
    }
  };

  // --------------------------------------------------
  // 8. LOADING AND ERROR SCREENS
  // --------------------------------------------------

  if (isLoading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="animate-pulse text-muted-foreground">
          Loading course and lessons...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-5 py-8">
        <Button variant="ghost" asChild>
          <Link to="/courses">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Link>
        </Button>

        <Card>
          <CardContent className="p-6">
            <p className="font-medium text-destructive">
              {error}
            </p>

            {error.toLowerCase().includes("log in") && (
              <Button asChild className="mt-4">
                <Link to="/login">Log In</Link>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!course) {
    return (
      <p className="py-12 text-center">
        Course not found.
      </p>
    );
  }

  // --------------------------------------------------
  // 9. MAIN COURSE DETAILS PAGE
  // --------------------------------------------------

  return (
    <div className="space-y-8">
      <Button variant="ghost" asChild>
        <Link to="/courses">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Courses
        </Link>
      </Button>

      {/* Course overview */}
      <Card className="overflow-hidden">
        {course.Thumbnail && (
          <div className="aspect-video max-h-[380px] overflow-hidden bg-muted">
            <img
              src={course.Thumbnail}
              alt={course.Title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <CardHeader className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Badge variant="secondary">
              {course.CategoryName || "Course"}
            </Badge>

            <Badge variant="outline">
              {course.Difficulty || "Beginner"}
            </Badge>

            {course.IsFeatured && <Badge>Featured</Badge>}
          </div>

          <CardTitle className="text-3xl">
            {course.Title}
          </CardTitle>

          <p className="text-muted-foreground">
            {course.Description || "No description available."}
          </p>
        </CardHeader>

        <CardContent className="grid gap-4 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <InfoItem
            icon={GraduationCap}
            label="Difficulty"
            value={course.Difficulty || "Not specified"}
          />

          <InfoItem
            icon={Clock}
            label="Duration"
            value={
              course.EstimatedDuration
                ? `${course.EstimatedDuration} hours`
                : "Not specified"
            }
          />

          <InfoItem
            icon={User}
            label="Instructor"
            value={course.InstructorName || "Not assigned"}
          />

          <InfoItem
            icon={Layers}
            label="Modules"
            value={modules.length}
          />
        </CardContent>
      </Card>

      {/* Enrollment section */}
      {!isEnrolled && (
        <Card className="border-primary/20">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
            <div>
              <h2 className="text-lg font-semibold">
                Start Learning Today
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Enroll in this course to unlock lessons, save
                your progress, and track completed lessons.
              </p>

              {enrollment?.Status === "Dropped" && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Your previous enrollment was dropped. You can
                  enroll again to continue learning.
                </p>
              )}
            </div>

            <Button
              onClick={handleEnroll}
              disabled={isEnrolling}
            >
              {isEnrolling ? "Enrolling..." : "Enroll Now"}
              <GraduationCap className="ml-2 h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      )}

      {actionError && !activeLesson && (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      )}

      {/* Completed enrollment badge */}
      {enrollment?.Status === "Completed" && (
        <Badge className="bg-emerald-600 text-white">
          Course Completed
        </Badge>
      )}

      {/* Course progress */}
      {isEnrolled && (
        <Card>
          <CardContent className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <Award className="h-5 w-5 text-emerald-600" />
                Your Course Progress
              </div>

              <span className="text-sm font-semibold">
                {progressPercent}%
              </span>
            </div>

            <div
              className="h-3 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course completion"
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <p className="text-sm text-muted-foreground">
              {completedLessons} of {totalLessons} lessons completed
            </p>
          </CardContent>
        </Card>
      )}

      {/* Learning objectives */}
      {course.Objectives && (
        <Card>
          <CardHeader>
            <CardTitle>What You Will Learn</CardTitle>
          </CardHeader>

          <CardContent>
            <p className="whitespace-pre-line text-muted-foreground">
              {course.Objectives}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Lesson workspace */}
      <div className="grid items-start gap-6 lg:grid-cols-[320px_1fr]">
        {/* Module and lesson sidebar */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5" />
              Course Content
            </CardTitle>

            <p className="text-sm text-muted-foreground">
              {isEnrolled
                ? `${allLessons.length} lessons in ${modules.length} modules`
                : `${modules.length} modules available`}
            </p>
          </CardHeader>

          <CardContent className="space-y-5">
            {modules.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No modules have been added to this course yet.
              </p>
            ) : !isEnrolled ? (
              <div className="rounded-lg border border-dashed p-4 text-center">
                <BookOpen className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />

                <p className="font-medium">
                  Lessons are locked
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Enroll in this course to access the lessons
                  and learning materials.
                </p>
              </div>
            ) : (
              modules.map((module) => (
                <div
                  key={module.ModuleID}
                  className="space-y-2"
                >
                  <h3 className="font-semibold">
                    {module.OrderNo}. {module.Title}
                  </h3>

                  {module.lessons.length === 0 ? (
                    <p className="pl-3 text-xs text-muted-foreground">
                      No lessons available.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {module.lessons.map((lesson) => {
                        const completed = isLessonCompleted(
                          lesson.LessonID
                        );

                        const selected =
                          String(activeLessonId) ===
                          String(lesson.LessonID);

                        return (
                          <button
                            key={lesson.LessonID}
                            type="button"
                            onClick={() =>
                              handleSelectLesson(lesson)
                            }
                            className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                              selected
                                ? "bg-primary text-primary-foreground"
                                : "hover:bg-muted"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              {completed ? (
                                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                              ) : (
                                <BookOpen className="h-4 w-4 shrink-0" />
                              )}

                              <span className="truncate">
                                {lesson.OrderNo}. {lesson.Title}
                              </span>
                            </span>

                            <ChevronRight className="h-4 w-4 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Active lesson content */}
        <Card className="min-h-[400px]">
          {activeLesson && isEnrolled ? (
            <>
              <CardHeader>
                <Badge variant="outline" className="w-fit">
                  {activeModule?.Title}
                </Badge>

                <CardTitle className="text-2xl">
                  {activeLesson.Title}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-6">
                <div>
                  <h3 className="mb-3 flex items-center gap-2 font-semibold">
                    <BookOpen className="h-5 w-5" />
                    Lesson Content
                  </h3>

                  <div className="whitespace-pre-wrap leading-7 text-muted-foreground">
                    {activeLesson.Content ||
                      "No lesson content available."}
                  </div>
                </div>

                {activeLesson.CodeExample && (
                  <div>
                    <h3 className="mb-3 flex items-center gap-2 font-semibold">
                      <Code2 className="h-5 w-5" />
                      Code Example
                    </h3>

                    <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-sm text-slate-100">
                      <code>{activeLesson.CodeExample}</code>
                    </pre>
                  </div>
                )}

                {actionError && (
                  <p
                    role="alert"
                    className="text-sm text-destructive"
                  >
                    {actionError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
                  <Button
                    variant="outline"
                    disabled={activeIndex <= 0}
                    onClick={handlePrevious}
                  >
                    Previous Lesson
                  </Button>

                  <Button
                    onClick={handleToggleComplete}
                    disabled={isSavingProgress}
                    variant={
                      isCurrentCompleted ? "outline" : "default"
                    }
                  >
                    {isSavingProgress
                      ? "Saving..."
                      : isCurrentCompleted
                        ? "Mark as Incomplete"
                        : "Mark as Complete"}

                    <CheckCircle2 className="ml-2 h-4 w-4" />
                  </Button>

                  <Button
                    disabled={
                      activeIndex < 0 ||
                      activeIndex >= allLessons.length - 1
                    }
                    onClick={handleNext}
                  >
                    Next Lesson
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex min-h-[400px] flex-col items-center justify-center text-center">
              <BookOpen className="mb-4 h-12 w-12 text-muted-foreground" />

              <h3 className="text-xl font-semibold">
                {isEnrolled
                  ? "No Lesson Selected"
                  : "Enroll to Access Lessons"}
              </h3>

              <p className="mt-2 text-muted-foreground">
                {isEnrolled
                  ? "Select a lesson from the course content to begin."
                  : "Enroll in this course to access lesson content, code examples, and progress tracking."}
              </p>
            </CardContent>
          )}
        </Card>
      </div>

      {/* Course completion message */}
      {isEnrolled &&
        progressPercent === 100 &&
        totalLessons > 0 && (
          <Card className="border-emerald-200 bg-emerald-50/50">
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div className="flex items-center gap-2 font-medium text-emerald-900">
                <CheckCircle2 className="h-5 w-5" />
                Congratulations! You completed {course.Title}.
              </div>

              <Button size="sm" asChild>
                <Link to="/student">
                  <BookOpen className="mr-2 h-4 w-4" />
                  Student Dashboard
                </Link>
              </Button>
            </CardContent>
          </Card>
        )}

      {/* Certificate section */}
      {isEnrolled &&
        progressPercent === 100 &&
        totalLessons > 0 && (
          <Card className="border-emerald-200">
            <CardContent className="space-y-4 p-6">
              <div className="flex items-center gap-3">
                <Award className="h-9 w-9 text-emerald-600" />

                <div>
                  <h2 className="text-lg font-bold">
                    Your Certificate Is Ready!
                  </h2>

                  <p className="text-sm text-muted-foreground">
                    You have completed every lesson in this course.
                  </p>
                </div>
              </div>

              {certificateMessage && (
                <p className="text-sm text-emerald-700">
                  {certificateMessage}
                </p>
              )}

              {certificateError && (
                <p
                  role="alert"
                  className="text-sm text-destructive"
                >
                  {certificateError}
                </p>
              )}

              {certificate ? (
                <div className="space-y-3">
                  <div className="rounded-lg border bg-muted/30 p-4">
                    <p className="text-sm text-muted-foreground">
                      Certificate Code
                    </p>

                    <p className="break-all font-semibold">
                      {certificate.CertificateCode}
                    </p>
                  </div>

                  <Button asChild>
                    <Link to="/student/certificates">
                      <Award className="mr-2 h-4 w-4" />
                      View My Certificates
                    </Link>
                  </Button>
                </div>
              ) : (
                <Button
                  onClick={handleIssueCertificate}
                  disabled={isIssuingCertificate}
                >
                  <Award className="mr-2 h-4 w-4" />

                  {isIssuingCertificate
                    ? "Generating Certificate..."
                    : "Get My Certificate"}
                </Button>
              )}
            </CardContent>
          </Card>
        )}
    </div>
  );
}

// --------------------------------------------------
// REUSABLE COURSE INFORMATION ITEM
// --------------------------------------------------

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-4">
      <Icon className="mt-1 h-5 w-5 shrink-0 text-primary" />

      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">
          {label}
        </p>

        <p className="break-words font-medium">
          {value}
        </p>
      </div>
    </div>
  );
}
