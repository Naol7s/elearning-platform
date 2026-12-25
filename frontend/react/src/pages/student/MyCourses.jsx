
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  Compass,
  PlayCircle,
  RefreshCw,
  Search,
  Trash2,
} from "lucide-react";

import { Button, buttonVariants } from "../../components/ui/button";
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

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function formatDate(value) {
  if (!value) return "Not visited yet";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Recently"
    : date.toLocaleDateString();
}

function normalizeEnrollment(enrollment, progress = {}) {
  return {
    enrollmentId: enrollment.EnrollmentID,
    courseId: enrollment.CourseID,
    title: enrollment.CourseTitle || "Untitled Course",
    category: enrollment.CategoryName || "General",
    description:
      enrollment.CourseDescription ||
      "Continue your lessons and exercises.",
    status: String(enrollment.Status || "Active").toLowerCase(),
    progressPercent: Math.min(
      100,
      Math.max(0, Number(progress.CompletionPercentage || 0))
    ),
    completedLessons: Number(progress.CompletedLessons || 0),
    totalLessons: Number(progress.TotalLessons || 0),
    lastAccessed: formatDate(
      progress.LastVisitedAt || enrollment.EnrolledAt
    ),
  };
}

export default function MyCourses() {
  const navigate = useNavigate();

  const [enrollments, setEnrollments] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [busyKey, setBusyKey] = useState(null);
  const [statusMessage, setStatusMessage] = useState(null);

  // Load enrolled courses and progress.
  const loadMyEnrollments = useCallback(async () => {
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const headers = getAuthHeaders();

      if (!headers.Authorization) {
        throw new Error("Please sign in to view your enrolled courses.");
      }

      const [enrollmentResponse, progressResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/enrollments/me`, { headers }),
        fetch(`${API_BASE_URL}/progress/me`, { headers }),
      ]);

      const enrollmentData = await parseResponse(enrollmentResponse);

      const progressData = progressResponse.ok
        ? await progressResponse.json().catch(() => ({}))
        : {};

      const enrollmentList = Array.isArray(enrollmentData.enrollments)
        ? enrollmentData.enrollments
        : [];

      const progressList = Array.isArray(progressData.courses)
        ? progressData.courses
        : [];

      const normalized = enrollmentList.map((enrollment) => {
        const progress = progressList.find(
          (item) =>
            Number(item.CourseID) === Number(enrollment.CourseID)
        );

        return normalizeEnrollment(enrollment, progress || {});
      });

      setEnrollments(normalized);

      if (!progressResponse.ok || progressData.success === false) {
        setStatusMessage({
          type: "error",
          text: "Your enrollments loaded, but course progress is temporarily unavailable.",
        });
      }
    } catch (error) {
      setEnrollments([]);
      setStatusMessage({
        type: "error",
        text: error.message || "Unable to load your enrolled courses.",
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyEnrollments();
  }, [loadMyEnrollments]);

  // Search and filter courses.
  const filteredEnrollments = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return enrollments.filter((course) => {
      const matchesStatus =
        statusFilter === "all" || course.status === statusFilter;

      if (!matchesStatus) return false;
      if (!query) return true;

      return (
        course.title.toLowerCase().includes(query) ||
        course.category.toLowerCase().includes(query) ||
        String(course.courseId).includes(query)
      );
    });
  }, [enrollments, searchQuery, statusFilter]);

  // Drop an active enrollment.
  async function handleDropCourse(enrollment) {
    if (enrollment.status !== "active") return;

    const confirmed = window.confirm(
      `Are you sure you want to drop "${enrollment.title}"?`
    );

    if (!confirmed) return;

    const key = `drop-${enrollment.courseId}`;

    setBusyKey(key);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `${API_BASE_URL}/courses/${enrollment.courseId}/enrollments/drop`,
        {
          method: "POST",
          headers: getAuthHeaders(),
          body: JSON.stringify({}),
        }
      );

      const data = await parseResponse(response);

      setEnrollments((previous) =>
        previous.map((item) =>
          item.courseId === enrollment.courseId
            ? { ...item, status: "dropped" }
            : item
        )
      );

      setStatusMessage({
        type: "success",
        text: data.message || "Course dropped successfully.",
      });
    } catch (error) {
      setStatusMessage({
        type: "error",
        text: error.message || "Unable to drop this course.",
      });
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page heading */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            My Courses
          </h1>
          <p className="text-sm text-muted-foreground">
            View your enrollments and track your learning progress.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={loadMyEnrollments}
            disabled={isLoading}
          >
            <RefreshCw
              className={`mr-1.5 h-4 w-4 ${
                isLoading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>

          <Link
            to="/courses"
            className={`${buttonVariants({
              size: "sm",
            })} bg-emerald-600 text-white hover:bg-emerald-700`}
          >
            <Compass className="mr-1.5 h-4 w-4" />
            Browse Courses
          </Link>
        </div>
      </div>

      {/* Feedback message */}
      {statusMessage && (
        <div
          role="alert"
          className={`rounded-md border px-4 py-3 text-sm ${
            statusMessage.type === "error"
              ? "border-red-300 bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300"
              : "border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Search and status filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />

          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search enrolled courses..."
            aria-label="Search enrolled courses"
            className="w-full rounded-md border bg-background py-1.5 pl-8 pr-3 text-sm outline-none focus:border-emerald-600"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["all", "active", "completed", "dropped"].map((status) => (
            <Button
              key={status}
              type="button"
              size="sm"
              variant={statusFilter === status ? "default" : "outline"}
              onClick={() => setStatusFilter(status)}
              className="capitalize"
            >
              {status}
            </Button>
          ))}
        </div>
      </div>

      {/* Course cards */}
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <Card key={item}>
              <CardContent className="space-y-3 pt-6">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-6 w-48 animate-pulse rounded bg-muted" />
                <div className="h-2 w-full animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filteredEnrollments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-start justify-between gap-3 py-8 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
              <BookOpen className="h-4 w-4" />
              <span>No enrolled courses match your current view.</span>
            </div>

            <Link
              to="/courses"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
              })}
            >
              Explore Catalog
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEnrollments.map((enrollment) => {
            const isDropping =
              busyKey === `drop-${enrollment.courseId}`;

            return (
              <Card
                key={enrollment.enrollmentId}
                className="flex flex-col justify-between shadow-xs"
              >
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline">
                      {enrollment.category}
                    </Badge>

                    <Badge
                      variant={
                        enrollment.status === "completed"
                          ? "default"
                          : "secondary"
                      }
                      className="capitalize"
                    >
                      {enrollment.status}
                    </Badge>
                  </div>

                  <CardTitle className="text-base leading-snug">
                    {enrollment.title}
                  </CardTitle>

                  <CardDescription className="line-clamp-2 text-xs">
                    {enrollment.description}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Progress</span>
                    <span>{enrollment.progressPercent}%</span>
                  </div>

                  <div
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuenow={enrollment.progressPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={`${enrollment.title} progress`}
                  >
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{
                        width: `${enrollment.progressPercent}%`,
                      }}
                    />
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    {enrollment.completedLessons} of{" "}
                    {enrollment.totalLessons} lessons completed
                  </p>

                  <p className="text-[11px] text-muted-foreground">
                    Last active: {enrollment.lastAccessed}
                  </p>
                </CardContent>

                <CardFooter className="flex flex-col gap-2 border-t pt-3">
                  {enrollment.status !== "dropped" && (
                    <Button
                      type="button"
                      className="w-full"
                      onClick={() =>
                        navigate(
                          `/student/courses/${enrollment.courseId}`
                        )
                      }
                    >
                      <PlayCircle className="mr-1.5 h-4 w-4" />
                      {enrollment.status === "completed"
                        ? "Review Course"
                        : "Continue Learning"}
                    </Button>
                  )}

                  {enrollment.status === "active" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isDropping}
                      onClick={() => handleDropCourse(enrollment)}
                      className="w-full border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      {isDropping ? "Dropping..." : "Drop Course"}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
