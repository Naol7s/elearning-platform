
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Users,
  Layers,
  FileText,
  CheckCircle,
  Clock,
  Plus,
  RefreshCw,
  Eye,
  Edit,
  Star,
  AlertCircle,
  BarChart3,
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

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }

  return data;
}

const EMPTY_SUMMARY = {
  TotalCourses: 0,
  PublishedCourses: 0,
  DraftCourses: 0,
  TotalModules: 0,
  TotalLessons: 0,
  TotalEnrollments: 0,
  ActiveEnrollments: 0,
  CompletedEnrollments: 0,
};

const formatDate = (value) => {
  if (!value) return "Not available";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Not available"
    : date.toLocaleDateString();
};

const StatCard = ({ title, value, icon: Icon, description }) => (
  <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <h3 className="text-2xl font-bold text-gray-900 mt-2">
          {value ?? 0}
        </h3>
      </div>

      <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
        <Icon size={23} />
      </div>
    </div>

    {description && (
      <p className="text-xs text-gray-500 mt-3">{description}</p>
    )}
  </div>
);

const InstructorDashboard = () => {
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [actionLoading, setActionLoading] = useState(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const data = await apiRequest("/instructor/dashboard");

      const dashboardSummary = data.summary || {};

      setSummary({
        TotalCourses: Number(dashboardSummary.TotalCourses || 0),
        PublishedCourses: Number(dashboardSummary.PublishedCourses || 0),
        DraftCourses: Number(dashboardSummary.DraftCourses || 0),
        TotalModules: Number(dashboardSummary.TotalModules || 0),
        TotalLessons: Number(dashboardSummary.TotalLessons || 0),
        TotalEnrollments: Number(dashboardSummary.TotalEnrollments || 0),
        ActiveEnrollments: Number(dashboardSummary.ActiveEnrollments || 0),
        CompletedEnrollments: Number(
          dashboardSummary.CompletedEnrollments || 0
        ),
      });

      const courseList = Array.isArray(data.courses) ? data.courses : [];

      setCourses(
        courseList.map((course) => ({
          ...course,
          CourseID: Number(course.CourseID),
          IsPublished: Boolean(course.IsPublished),
          IsFeatured: Boolean(course.IsFeatured),
          ModuleCount: Number(course.ModuleCount || 0),
          LessonCount: Number(course.LessonCount || 0),
          EnrolledCount: Number(course.EnrolledCount || 0),
          ActiveStudentCount: Number(course.ActiveStudentCount || 0),
          CompletedStudentCount: Number(
            course.CompletedStudentCount || 0
          ),
        }))
      );
    } catch (err) {
      setError(err.message || "Unable to load instructor dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleTogglePublish = async (course) => {
    const courseId = course.CourseID;
    const newStatus = !course.IsPublished;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        newStatus ? "publish" : "unpublish"
      } "${course.Title}"?`
    );

    if (!confirmed) return;

    setActionLoading(courseId);
    setError("");
    setMessage("");

    try {
      const data = await apiRequest(`/courses/${courseId}`, {
        method: "PUT",
        body: JSON.stringify({
          IsPublished: newStatus,
        }),
      });

      setCourses((previous) =>
        previous.map((item) =>
          item.CourseID === courseId
            ? { ...item, IsPublished: newStatus }
            : item
        )
      );

      setSummary((previous) => ({
        ...previous,
        PublishedCourses: Math.max(
          0,
          previous.PublishedCourses + (newStatus ? 1 : -1)
        ),
        DraftCourses: Math.max(
          0,
          previous.DraftCourses + (newStatus ? -1 : 1)
        ),
      }));

      setMessage(
        data.message ||
          `Course ${newStatus ? "published" : "unpublished"} successfully.`
      );
    } catch (err) {
      setError(err.message || "Unable to update course status.");
    } finally {
      setActionLoading(null);
    }
  };

  const publishedPercentage = useMemo(() => {
    if (!summary.TotalCourses) return 0;

    return Math.min(
      100,
      Math.round(
        (summary.PublishedCourses / summary.TotalCourses) * 100
      )
    );
  }, [summary.TotalCourses, summary.PublishedCourses]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto" />
          <p className="text-gray-500 mt-4">
            Loading instructor dashboard...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-10">
      {/* Dashboard header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Instructor Dashboard
          </h1>
          <p className="text-gray-500 mt-1">
            Manage your courses and monitor student enrollment.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw
              size={17}
              className={refreshing ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <Link
            to="/instructor/create-course"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
          >
            <Plus size={18} />
            Create Course
          </Link>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-lg bg-red-50 border border-red-200 text-red-700">
          <AlertCircle size={20} className="shrink-0 mt-0.5" />
          <p>{error}</p>
        </div>
      )}

      {message && (
        <div className="flex items-start gap-3 p-4 rounded-lg bg-green-50 border border-green-200 text-green-700">
          <CheckCircle size={20} className="shrink-0 mt-0.5" />
          <p>{message}</p>
        </div>
      )}

      {/* Statistics */}
      <section>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Overview
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <StatCard
            title="Total Courses"
            value={summary.TotalCourses}
            icon={BookOpen}
            description="Courses you manage"
          />

          <StatCard
            title="Published Courses"
            value={summary.PublishedCourses}
            icon={CheckCircle}
            description="Currently published"
          />

          <StatCard
            title="Draft Courses"
            value={summary.DraftCourses}
            icon={Clock}
            description="Not yet published"
          />

          <StatCard
            title="Total Enrollments"
            value={summary.TotalEnrollments}
            icon={Users}
            description={`${summary.ActiveEnrollments} active enrollments`}
          />

          <StatCard
            title="Total Modules"
            value={summary.TotalModules}
            icon={Layers}
            description="Across your courses"
          />

          <StatCard
            title="Total Lessons"
            value={summary.TotalLessons}
            icon={FileText}
            description="Across your modules"
          />

          <StatCard
            title="Active Enrollments"
            value={summary.ActiveEnrollments}
            icon={Users}
            description="Students currently enrolled"
          />

          <StatCard
            title="Completed Enrollments"
            value={summary.CompletedEnrollments}
            icon={BarChart3}
            description="Completed course enrollments"
          />
        </div>
      </section>

      {/* Publishing progress */}
      <section className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <div className="flex justify-between items-center mb-3 gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">
              Course Publishing Progress
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Published courses compared with all your courses.
            </p>
          </div>

          <span className="text-lg font-bold text-indigo-600">
            {publishedPercentage}%
          </span>
        </div>

        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
          <div
            className="bg-indigo-600 h-3 rounded-full transition-all"
            style={{ width: `${publishedPercentage}%` }}
          />
        </div>
      </section>

      {/* My courses */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              My Courses
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              View and manage your courses.
            </p>
          </div>

          <span className="text-sm text-gray-500">
            {courses.length} courses
          </span>
        </div>

        {courses.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
            <BookOpen size={42} className="mx-auto text-gray-300 mb-3" />

            <h3 className="text-lg font-semibold text-gray-800">
              No courses yet
            </h3>

            <p className="text-gray-500 mt-2 mb-5">
              Create your first course to get started.
            </p>

            <Link
              to="/instructor/create-course"
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <Plus size={17} />
              Create Course
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {courses.map((course) => (
              <div
                key={course.CourseID}
                className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {course.Title}
                      </h3>

                      <p className="text-sm text-gray-500 mt-1">
                        {course.CategoryName || "Uncategorized"}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium ${
                          course.IsPublished
                            ? "bg-green-100 text-green-700"
                            : "bg-yellow-100 text-yellow-700"
                        }`}
                      >
                        {course.IsPublished ? "Published" : "Draft"}
                      </span>

                      {course.IsFeatured && (
                        <span className="flex items-center gap-1 text-xs text-amber-600">
                          <Star size={13} />
                          Featured
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                    <div>
                      <p className="text-xs text-gray-500">Difficulty</p>
                      <p className="text-sm font-medium text-gray-800 mt-1">
                        {course.Difficulty || "N/A"}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Modules</p>
                      <p className="text-sm font-medium text-gray-800 mt-1">
                        {course.ModuleCount}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Lessons</p>
                      <p className="text-sm font-medium text-gray-800 mt-1">
                        {course.LessonCount}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-500">Enrollments</p>
                      <p className="text-sm font-medium text-gray-800 mt-1">
                        {course.EnrolledCount}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-gray-400">
                      Created: {formatDate(course.CreatedAt)}
                    </p>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/instructor/courses/${course.CourseID}`}
                        className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        <Eye size={15} />
                        View
                      </Link>

                      <Link
                        to={`/instructor/courses/${course.CourseID}/edit`}
                        className="inline-flex items-center gap-1 px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
                      >
                        <Edit size={15} />
                        Edit
                      </Link>

                      <button
                        onClick={() => handleTogglePublish(course)}
                        disabled={actionLoading === course.CourseID}
                        className={`px-3 py-2 text-sm rounded-lg text-white disabled:opacity-50 ${
                          course.IsPublished
                            ? "bg-amber-600 hover:bg-amber-700"
                            : "bg-green-600 hover:bg-green-700"
                        }`}
                      >
                        {actionLoading === course.CourseID
                          ? "Updating..."
                          : course.IsPublished
                          ? "Unpublish"
                          : "Publish"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default InstructorDashboard;
