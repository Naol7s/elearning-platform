
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  ClipboardList,
  Edit,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getToken() {
  return localStorage.getItem("syntaxcraft_token");
}

async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function getCurrentUser() {
  try {
    return JSON.parse(
      localStorage.getItem("syntaxcraft_user") || "null"
    );
  } catch {
    return null;
  }
}

export default function ManageCourses({ currentUser }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [processingId, setProcessingId] = useState(null);

  const user = currentUser || getCurrentUser();

  const instructorId = Number(
    user?.UserID ?? user?.userId ?? user?.id
  );

  const loadCourses = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/courses");

      const allCourses = data.courses || [];

      const ownCourses = allCourses.filter(
        (course) =>
          Number(course.InstructorID) === instructorId
      );

      setCourses(ownCourses);
    } catch (err) {
      setError(err.message || "Failed to load your courses.");
    } finally {
      setLoading(false);
    }
  }, [instructorId]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const searchTerm = search.toLowerCase();

      const matchesSearch =
        course.Title?.toLowerCase().includes(searchTerm) ||
        course.CategoryName?.toLowerCase().includes(searchTerm);

      const matchesFilter =
        filter === "all" ||
        (filter === "published" &&
          Boolean(course.IsPublished)) ||
        (filter === "draft" &&
          !Boolean(course.IsPublished)) ||
        (filter === "featured" &&
          Boolean(course.IsFeatured));

      return matchesSearch && matchesFilter;
    });
  }, [courses, search, filter]);

  const handlePublishToggle = async (course) => {
    const nextStatus = !Boolean(course.IsPublished);

    try {
      setProcessingId(course.CourseID);
      setError("");
      setMessage("");

      await apiRequest(`/courses/${course.CourseID}`, {
        method: "PUT",
        body: JSON.stringify({
          IsPublished: nextStatus,
        }),
      });

      setCourses((previous) =>
        previous.map((item) =>
          item.CourseID === course.CourseID
            ? { ...item, IsPublished: nextStatus }
            : item
        )
      );

      setMessage(
        nextStatus
          ? "Course published successfully."
          : "Course unpublished successfully."
      );
    } catch (err) {
      setError(
        err.message || "Failed to update course status."
      );
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${course.Title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    try {
      setProcessingId(course.CourseID);
      setError("");
      setMessage("");

      await apiRequest(`/courses/${course.CourseID}`, {
        method: "DELETE",
      });

      setCourses((previous) =>
        previous.filter(
          (item) => item.CourseID !== course.CourseID
        )
      );

      setMessage("Course deleted successfully.");
    } catch (err) {
      setError(err.message || "Failed to delete course.");
    } finally {
      setProcessingId(null);
    }
  };

  const totalPublished = courses.filter(
    (course) => Boolean(course.IsPublished)
  ).length;

  const totalDrafts = courses.length - totalPublished;

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600">
        Loading your courses...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Manage Courses
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            Create, organize, edit, and manage your courses.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadCourses}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 hover:bg-gray-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link
            to="/instructor/create-course"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Create Course
          </Link>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <XCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total Courses</p>
          <h2 className="mt-2 text-3xl font-bold">
            {courses.length}
          </h2>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Published</p>
          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {totalPublished}
          </h2>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Drafts</p>
          <h2 className="mt-2 text-3xl font-bold text-orange-600">
            {totalDrafts}
          </h2>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col gap-3 md:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your courses..."
            className="w-full rounded-lg border py-2 pl-10 pr-3 outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-lg border px-4 py-2 outline-none focus:border-blue-500"
        >
          <option value="all">All Courses</option>
          <option value="published">Published</option>
          <option value="draft">Drafts</option>
          <option value="featured">Featured</option>
        </select>
      </div>

      {/* Course List */}
      {filteredCourses.length === 0 ? (
        <div className="rounded-xl border bg-white p-10 text-center">
          <BookOpen
            size={42}
            className="mx-auto mb-3 text-gray-400"
          />

          <h3 className="font-semibold text-gray-800">
            No courses found
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            Create a course or change your search and filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredCourses.map((course) => (
            <article
              key={course.CourseID}
              className="overflow-hidden rounded-xl border bg-white shadow-sm"
            >
              {/* Thumbnail */}
              {course.Thumbnail ? (
                <img
                  src={course.Thumbnail}
                  alt={course.Title}
                  className="h-44 w-full object-cover"
                />
              ) : (
                <div className="flex h-44 items-center justify-center bg-gray-100">
                  <BookOpen
                    size={42}
                    className="text-gray-400"
                  />
                </div>
              )}

              <div className="space-y-3 p-4">

                {/* Course Title and Status */}
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-gray-900">
                    {course.Title}
                  </h2>

                  <span
                    className={`shrink-0 rounded-full px-2 py-1 text-xs font-medium ${
                      course.IsPublished
                        ? "bg-green-100 text-green-700"
                        : "bg-orange-100 text-orange-700"
                    }`}
                  >
                    {course.IsPublished
                      ? "Published"
                      : "Draft"}
                  </span>
                </div>

                {/* Description */}
                <p className="line-clamp-2 text-sm text-gray-600">
                  {course.Description ||
                    "No description provided."}
                </p>

                {/* Course Information */}
                <div className="space-y-1 text-xs text-gray-500">
                  <p>
                    Category: {course.CategoryName || "Not assigned"}
                  </p>

                  <p>
                    Difficulty: {course.Difficulty || "Not specified"}
                  </p>

                  <p>
                    Duration:{" "}
                    {course.EstimatedDuration ?? "Not specified"}
                  </p>
                </div>

                {/* Management Actions */}
                <div className="grid grid-cols-2 gap-2 border-t pt-3">

                  <Link
                    to={`/instructor/courses/${course.CourseID}/edit`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <Edit size={15} />
                    Edit
                  </Link>

                  <Link
                    to={`/instructor/courses/${course.CourseID}/modules`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <BookOpen size={15} />
                    Modules
                  </Link>

                  {/* Manage Quizzes */}
                  <Link
                    to={`/instructor/courses/${course.CourseID}/quizzes`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-sm text-blue-700 hover:bg-blue-50"
                  >
                    <ClipboardList size={15} />
                    Quizzes
                  </Link>

                  <Link
                    to={`/instructor/courses/${course.CourseID}/lessons`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <BookOpen size={15} />
                    Lessons
                  </Link>

                  <Link
                    to={`/instructor/courses/${course.CourseID}`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                  >
                    <Eye size={15} />
                    View
                  </Link>

                  <button
                    type="button"
                    disabled={processingId === course.CourseID}
                    onClick={() => handlePublishToggle(course)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50 disabled:opacity-50"
                  >
                    <Upload size={15} />
                    {course.IsPublished
                      ? "Unpublish"
                      : "Publish"}
                  </button>

                  <button
                    type="button"
                    disabled={processingId === course.CourseID}
                    onClick={() => handleDelete(course)}
                    className="col-span-2 inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                    Delete Course
                  </button>

                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
