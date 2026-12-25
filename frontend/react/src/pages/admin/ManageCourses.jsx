
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  Trash2,
  BookOpen,
  Star,
  Globe,
  GlobeLock,
  X,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const getToken = () => localStorage.getItem("syntaxcraft_token");

const ManageCourses = () => {
  const [courses, setCourses] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      const response = await fetch(`${API_BASE_URL}/courses`, {
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load courses.");
      }

      setCourses(Array.isArray(data.courses) ? data.courses : []);
    } catch (err) {
      setError(err.message || "Unable to load courses.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCourses();
  }, [fetchCourses]);

  const filteredCourses = useMemo(() => {
    return courses.filter((course) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        course.Title?.toLowerCase().includes(query) ||
        course.InstructorName?.toLowerCase().includes(query) ||
        course.CategoryName?.toLowerCase().includes(query);

      const matchesFilter =
        filter === "all" ||
        (filter === "published" && course.IsPublished) ||
        (filter === "unpublished" && !course.IsPublished) ||
        (filter === "featured" && course.IsFeatured);

      return matchesSearch && matchesFilter;
    });
  }, [courses, search, filter]);

  const updateCourse = async (courseId, changes, successMessage) => {
    setProcessingId(courseId);
    setError("");
    setMessage("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your login session is missing. Please log in again.");
      }

      const response = await fetch(
        `${API_BASE_URL}/courses/${courseId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(changes),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to update course.");
      }

      setCourses((previous) =>
        previous.map((course) =>
          course.CourseID === courseId
            ? { ...course, ...data.course }
            : course
        )
      );

      if (selectedCourse?.CourseID === courseId) {
        setSelectedCourse(data.course);
      }

      setMessage(successMessage);
    } catch (err) {
      setError(err.message || "Course update failed.");
    } finally {
      setProcessingId(null);
    }
  };

  const togglePublish = (course) => {
    updateCourse(
      course.CourseID,
      { IsPublished: !course.IsPublished },
      course.IsPublished
        ? "Course unpublished successfully."
        : "Course published successfully."
    );
  };

  const toggleFeatured = (course) => {
    updateCourse(
      course.CourseID,
      { IsFeatured: !course.IsFeatured },
      course.IsFeatured
        ? "Course removed from featured courses."
        : "Course marked as featured."
    );
  };

  const deleteCourse = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${course.Title}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setProcessingId(course.CourseID);
    setError("");
    setMessage("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error("Your login session is missing. Please log in again.");
      }

      const response = await fetch(
        `${API_BASE_URL}/courses/${course.CourseID}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to delete course.");
      }

      setCourses((previous) =>
        previous.filter((item) => item.CourseID !== course.CourseID)
      );

      if (selectedCourse?.CourseID === course.CourseID) {
        setSelectedCourse(null);
      }

      setMessage("Course deleted successfully.");
    } catch (err) {
      setError(err.message || "Course deletion failed.");
    } finally {
      setProcessingId(null);
    }
  };

  const publishedCount = courses.filter(
    (course) => course.IsPublished
  ).length;

  const unpublishedCount = courses.filter(
    (course) => !course.IsPublished
  ).length;

  const featuredCount = courses.filter(
    (course) => course.IsFeatured
  ).length;

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Manage Courses
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            View, publish, feature, and manage platform courses.
          </p>
        </div>

        <button
          onClick={fetchCourses}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Total Courses"
          value={courses.length}
          icon={<BookOpen size={22} />}
        />
        <SummaryCard
          title="Published"
          value={publishedCount}
          icon={<Globe size={22} />}
        />
        <SummaryCard
          title="Unpublished"
          value={unpublishedCount}
          icon={<GlobeLock size={22} />}
        />
      </div>

      <div className="rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-md">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search courses, instructors, categories..."
              className="w-full rounded-lg border py-2 pl-10 pr-4 text-sm outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-800"
            />
          </div>

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-lg border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800"
          >
            <option value="all">All Courses</option>
            <option value="published">Published</option>
            <option value="unpublished">Unpublished</option>
            <option value="featured">Featured</option>
          </select>
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950 dark:text-red-300">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950 dark:text-green-300">
            {message}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-gray-500">
            Loading courses...
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            No courses found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead>
                <tr className="border-b text-xs uppercase text-gray-500 dark:border-gray-700">
                  <th className="px-3 py-3">Course</th>
                  <th className="px-3 py-3">Instructor</th>
                  <th className="px-3 py-3">Category</th>
                  <th className="px-3 py-3">Difficulty</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredCourses.map((course) => (
                  <tr
                    key={course.CourseID}
                    className="border-b last:border-0 dark:border-gray-800"
                  >
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-3">
                        {course.Thumbnail ? (
                          <img
                            src={course.Thumbnail}
                            alt={course.Title}
                            className="h-12 w-16 rounded-md object-cover"
                          />
                        ) : (
                          <div className="flex h-12 w-16 items-center justify-center rounded-md bg-gray-100 dark:bg-gray-800">
                            <BookOpen size={20} />
                          </div>
                        )}

                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {course.Title}
                          </p>
                          <p className="text-xs text-gray-500">
                            ID: {course.CourseID}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-4">
                      {course.InstructorName || "Not assigned"}
                    </td>

                    <td className="px-3 py-4">
                      {course.CategoryName || "Uncategorized"}
                    </td>

                    <td className="px-3 py-4">
                      {course.Difficulty || "Not specified"}
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={`rounded-full px-2 py-1 text-xs font-medium ${
                            course.IsPublished
                              ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                              : "bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300"
                          }`}
                        >
                          {course.IsPublished ? "Published" : "Unpublished"}
                        </span>

                        {course.IsFeatured && (
                          <span className="text-xs text-amber-600">
                            <Star size={12} className="mr-1 inline" />
                            Featured
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <ActionButton
                          title="View details"
                          onClick={() => setSelectedCourse(course)}
                        >
                          <Eye size={16} />
                        </ActionButton>

                        <ActionButton
                          title={
                            course.IsPublished ? "Unpublish" : "Publish"
                          }
                          disabled={processingId === course.CourseID}
                          onClick={() => togglePublish(course)}
                        >
                          {course.IsPublished ? (
                            <GlobeLock size={16} />
                          ) : (
                            <Globe size={16} />
                          )}
                        </ActionButton>

                        <ActionButton
                          title={
                            course.IsFeatured
                              ? "Remove from featured"
                              : "Mark as featured"
                          }
                          disabled={processingId === course.CourseID}
                          onClick={() => toggleFeatured(course)}
                        >
                          <Star
                            size={16}
                            className={
                              course.IsFeatured ? "fill-amber-400 text-amber-500" : ""
                            }
                          />
                        </ActionButton>

                        <ActionButton
                          title="Delete course"
                          disabled={processingId === course.CourseID}
                          onClick={() => deleteCourse(course)}
                          danger
                        >
                          <Trash2 size={16} />
                        </ActionButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-4 text-xs text-gray-500">
          Showing {filteredCourses.length} of {courses.length} courses.
          Featured courses: {featuredCount}.
        </p>
      </div>

      {/* Course details modal */}
      {selectedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-bold">
                Course Details
              </h2>

              <button
                onClick={() => setSelectedCourse(null)}
                className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={20} />
              </button>
            </div>

            {selectedCourse.Thumbnail && (
              <img
                src={selectedCourse.Thumbnail}
                alt={selectedCourse.Title}
                className="mb-4 h-48 w-full rounded-lg object-cover"
              />
            )}

            <h3 className="text-lg font-semibold">
              {selectedCourse.Title}
            </h3>

            <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
              {selectedCourse.Description || "No description provided."}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Detail label="Course ID" value={selectedCourse.CourseID} />
              <Detail label="Instructor" value={selectedCourse.InstructorName} />
              <Detail label="Category" value={selectedCourse.CategoryName} />
              <Detail label="Difficulty" value={selectedCourse.Difficulty} />
              <Detail
                label="Estimated Duration"
                value={
                  selectedCourse.EstimatedDuration
                    ? `${selectedCourse.EstimatedDuration} minutes`
                    : "Not specified"
                }
              />
              <Detail
                label="Status"
                value={selectedCourse.IsPublished ? "Published" : "Unpublished"}
              />
              <Detail
                label="Featured"
                value={selectedCourse.IsFeatured ? "Yes" : "No"}
              />
              <Detail
                label="Created"
                value={
                  selectedCourse.CreatedAt
                    ? new Date(selectedCourse.CreatedAt).toLocaleDateString()
                    : "Not available"
                }
              />
            </div>

            <div className="mt-5">
              <h4 className="mb-2 font-semibold">Learning Objectives</h4>
              <p className="whitespace-pre-wrap text-sm text-gray-600 dark:text-gray-300">
                {selectedCourse.Objectives || "No objectives provided."}
              </p>
            </div>

            <button
              onClick={() => setSelectedCourse(null)}
              className="mt-6 rounded-lg bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-700 dark:bg-gray-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const SummaryCard = ({ title, value, icon }) => (
  <div className="flex items-center gap-4 rounded-xl border bg-white p-5 dark:border-gray-800 dark:bg-gray-900">
    <div className="rounded-lg bg-blue-50 p-3 text-blue-600 dark:bg-blue-950 dark:text-blue-300">
      {icon}
    </div>
    <div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  </div>
);

const ActionButton = ({ children, title, onClick, disabled, danger }) => (
  <button
    type="button"
    title={title}
    aria-label={title}
    onClick={onClick}
    disabled={disabled}
    className={`rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
      danger
        ? "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900"
        : "border-gray-200 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
    }`}
  >
    {children}
  </button>
);

const Detail = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-500">{label}</p>
    <p className="mt-1 text-sm font-medium">
      {value || "Not available"}
    </p>
  </div>
);

export default ManageCourses;
