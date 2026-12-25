
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  RefreshCw,
  TrendingUp,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function formatDate(value) {
  if (!value) return "No activity recorded";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleDateString();
}

export default function MyProgress() {
  const [courses, setCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProgress = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("syntaxcraft_token");

      if (!token) {
        throw new Error("Please sign in to view your learning progress.");
      }

      const response = await fetch(`${API_BASE_URL}/progress/me`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to load your learning progress."
        );
      }

      setCourses(Array.isArray(data.courses) ? data.courses : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setCourses([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  // Overall statistics
  const totalCourses = courses.length;

  const completedCourses = courses.filter(
    (course) => course.EnrollmentStatus === "Completed"
  ).length;

  const activeCourses = courses.filter(
    (course) => course.EnrollmentStatus === "Active"
  ).length;

  const totalLessons = courses.reduce(
    (total, course) => total + Number(course.TotalLessons || 0),
    0
  );

  const completedLessons = courses.reduce(
    (total, course) => total + Number(course.CompletedLessons || 0),
    0
  );

  const remainingLessons = Math.max(
    0,
    totalLessons - completedLessons
  );

  const overallProgress =
    totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : 0;

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <Card key={item}>
              <CardContent className="space-y-3 pt-6">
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
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            My Learning Progress
          </h1>

          <p className="text-sm text-muted-foreground">
            Monitor your learning journey and course achievements.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadProgress}
          disabled={isLoading}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh Progress
        </Button>
      </div>

      {/* Error message */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"
        >
          {error}
        </div>
      )}

      {/* Overall progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-600" />
            Overall Learning Progress
          </CardTitle>

          <CardDescription>
            Your combined progress across all enrolled courses.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Lesson completion
            </span>

            <span className="text-2xl font-bold">
              {overallProgress}%
            </span>
          </div>

          <div
            className="h-3 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={overallProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Overall lesson completion"
          >
            <div
              className="h-full rounded-full bg-emerald-600 transition-all duration-500"
              style={{ width: `${overallProgress}%` }}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            {completedLessons} of {totalLessons} lessons completed.
          </p>
        </CardContent>
      </Card>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs text-muted-foreground">
                Enrolled Courses
              </p>
              <p className="text-2xl font-bold">{totalCourses}</p>
            </div>

            <BookOpen className="h-5 w-5 text-emerald-600" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs text-muted-foreground">
                Completed Courses
              </p>
              <p className="text-2xl font-bold">{completedCourses}</p>
            </div>

            <Award className="h-5 w-5 text-amber-600" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs text-muted-foreground">
                Active Courses
              </p>
              <p className="text-2xl font-bold">{activeCourses}</p>
            </div>

            <TrendingUp className="h-5 w-5 text-blue-600" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between pt-6">
            <div>
              <p className="text-xs text-muted-foreground">
                Remaining Lessons
              </p>
              <p className="text-2xl font-bold">{remainingLessons}</p>
            </div>

            <Clock className="h-5 w-5 text-blue-600" />
          </CardContent>
        </Card>
      </div>

      {/* Course progress */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold">
            Progress by Course
          </h2>

          <p className="text-xs text-muted-foreground">
            Detailed completion statistics for each enrolled course.
          </p>
        </div>

        {courses.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <BookOpen className="h-10 w-10 text-muted-foreground" />

              <h3 className="font-semibold">
                No learning progress yet
              </h3>

              <p className="max-w-sm text-sm text-muted-foreground">
                Enroll in a course and complete lessons to see your
                learning progress here.
              </p>

              <Button asChild>
                <Link to="/courses">
                  <Compass className="mr-2 h-4 w-4" />
                  Browse Courses
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {courses.map((course) => {
              const percentage = Math.min(
                100,
                Math.max(
                  0,
                  Number(course.CompletionPercentage || 0)
                )
              );

              const isCompleted =
                course.EnrollmentStatus === "Completed";

              return (
                <Card key={course.CourseID}>
                  <CardHeader className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">
                        {course.CategoryName || "General"}
                      </Badge>

                      <Badge
                        variant={isCompleted ? "default" : "secondary"}
                      >
                        {course.EnrollmentStatus || "Unknown"}
                      </Badge>
                    </div>

                    <CardTitle className="text-base">
                      {course.CourseTitle}
                    </CardTitle>

                    <CardDescription>
                      Last activity: {formatDate(course.LastVisitedAt)}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Completion
                      </span>

                      <span className="font-semibold">
                        {percentage}%
                      </span>
                    </div>

                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-valuenow={percentage}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${course.CourseTitle} completion`}
                    >
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {course.CompletedLessons} of {course.TotalLessons}{" "}
                      lessons completed
                    </p>

                    <Button
                      asChild
                      variant="outline"
                      className="w-full"
                    >
                      <Link to={`/student/courses/${course.CourseID}`}>
                        Continue Learning
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
