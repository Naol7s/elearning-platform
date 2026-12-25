
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  Upload,
  EyeOff,
  RefreshCw,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

export default function MyCourse({ currentUser }) {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionId, setActionId] = useState(null);

  const instructor =
    currentUser ||
    JSON.parse(localStorage.getItem("syntaxcraft_user") || "null");

  const instructorId = instructor?.UserID || instructor?.id;

  const getHeaders = () => {
    const token = localStorage.getItem("syntaxcraft_token");

    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };
  };

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE_URL}/courses`, {
        headers: getHeaders(),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Failed to load courses.");
      }

      const allCourses = Array.isArray(data.courses)
        ? data.courses
        : [];

      const ownCourses = allCourses.filter(
        (course) =>
          String(course.InstructorID) === String(instructorId)
      );

      setCourses(ownCourses);
    } catch (err) {
      setError(err.message || "Unable to load your courses.");
    } finally {
      setLoading(false);
    }
  }, [instructorId]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  async function togglePublish(course) {
    const nextStatus = !Boolean(course.IsPublished);

    setActionId(course.CourseID);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/courses/${course.CourseID}`,
        {
          method: "PUT",
          headers: getHeaders(),
          body: JSON.stringify({
            IsPublished: nextStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to update course.");
      }

      setMessage(
        nextStatus
          ? "Course published successfully."
          : "Course unpublished successfully."
      );

      await loadCourses();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  }

  async function deleteCourse(course) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${course.Title}"?`
    );

    if (!confirmed) return;

    setActionId(course.CourseID);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/courses/${course.CourseID}`,
        {
          method: "DELETE",
          headers: getHeaders(),
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to delete course.");
      }

      setCourses((previous) =>
        previous.filter(
          (item) => item.CourseID !== course.CourseID
        )
      );

      setMessage("Course deleted successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setActionId(null);
    }
  }

  if (!instructorId) {
    return (
      <div className="p-6 text-center">
        Please log in again to manage your courses.
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">My Courses</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage the courses you have created.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadCourses}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg border px-4 py-2"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link
            to="/instructor/create-course"
            className="flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-white hover:bg-emerald-700"
          >
            <Plus size={16} />
            Create Course
          </Link>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="My Courses" value={courses.length} />

        <StatCard
          title="Published"
          value={courses.filter((c) => Boolean(c.IsPublished)).length}
        />

        <StatCard
          title="Drafts"
          value={courses.filter((c) => !Boolean(c.IsPublished)).length}
        />
      </div>

      {loading ? (
        <div className="rounded-xl border p-8 text-center">
          Loading your courses...
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-xl border p-10 text-center">
          <BookOpen
            size={42}
            className="mx-auto mb-3 text-gray-400"
          />
          <h2 className="font-semibold">You haven't created any courses yet.</h2>
          <p className="mt-2 text-sm text-gray-500">
            Create your first course to get started.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => {
            const published = Boolean(course.IsPublished);
            const busy = actionId === course.CourseID;

            return (
              <div
                key={course.CourseID}
                className="overflow-hidden rounded-xl border bg-white shadow-sm"
              >
                {course.Thumbnail ? (
                  <img
                    src={course.Thumbnail}
                    alt={course.Title}
                    className="h-44 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-44 items-center justify-center bg-gray-100">
                    <BookOpen size={40} className="text-gray-400" />
                  </div>
                )}

                <div className="space-y-4 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-semibold">{course.Title}</h2>

                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        published
                          ? "bg-green-100 text-green-700"
                          : "bg-yellow-100 text-yellow-700"
                      }`}
                    >
                      {published ? "Published" : "Draft"}
                    </span>
                  </div>

                  <p className="line-clamp-3 text-sm text-gray-500">
                    {course.Description || "No description available."}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                    <span>{course.CategoryName || "Uncategorized"}</span>
                    <span>•</span>
                    <span>{course.Difficulty || "Not specified"}</span>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t pt-3">
                    <Link
                      to={`/instructor/courses/${course.CourseID}/lessons`}
                      className="rounded-lg border px-3 py-2 text-xs"
                    >
                      <BookOpen size={14} className="mr-1 inline" />
                      Lessons
                    </Link>

                    <Link
                      to={`/instructor/courses/${course.CourseID}/edit`}
                      className="rounded-lg border px-3 py-2 text-xs"
                    >
                      <Pencil size={14} className="mr-1 inline" />
                      Edit
                    </Link>

                    <button
                      onClick={() => togglePublish(course)}
                      disabled={busy}
                      className="rounded-lg border px-3 py-2 text-xs disabled:opacity-50"
                    >
                      {published ? (
                        <>
                          <EyeOff size={14} className="mr-1 inline" />
                          Unpublish
                        </>
                      ) : (
                        <>
                          <Upload size={14} className="mr-1 inline" />
                          Publish
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => deleteCourse(course)}
                      disabled={busy}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs text-red-600 disabled:opacity-50"
                    >
                      <Trash2 size={14} className="mr-1 inline" />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <p className="text-sm text-gray-500">{title}</p>
      <h2 className="mt-2 text-2xl font-bold">{value}</h2>
    </div>
  );
}
