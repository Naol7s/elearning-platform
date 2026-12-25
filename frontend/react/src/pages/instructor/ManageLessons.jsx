
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Code,
  Edit,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const EMPTY_FORM = {
  Title: "",
  Content: "",
  CodeExample: "",
  OrderNo: "",
};

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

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
    throw new Error(
      data.message || `Request failed (${response.status}).`
    );
  }

  return data;
}

export default function ManageLessons() {
  const { courseId, moduleId } = useParams();

  const [module, setModule] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);

  const [editingLessonId, setEditingLessonId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingLessonId, setDeletingLessonId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load module and lessons
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [moduleData, lessonData] = await Promise.all([
        apiRequest(`/modules/${moduleId}`),
        apiRequest(`/modules/${moduleId}/lessons`),
      ]);

      setModule(moduleData.module);

      setLessons(
        Array.isArray(lessonData.lessons)
          ? lessonData.lessons
          : []
      );
    } catch (err) {
      setError(err.message || "Unable to load lessons.");
    } finally {
      setLoading(false);
    }
  }, [moduleId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Handle form changes
  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Reset form
  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingLessonId(null);
  };

  // Edit lesson
  const handleEdit = (lesson) => {
    setEditingLessonId(lesson.LessonID);

    setForm({
      Title: lesson.Title || "",
      Content: lesson.Content || "",
      CodeExample: lesson.CodeExample || "",
      OrderNo: String(lesson.OrderNo || ""),
    });

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Create or update lesson
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.Title.trim()) {
      setError("Please enter a lesson title.");
      return;
    }

    const orderNumber = Number(form.OrderNo);

    if (
      form.OrderNo &&
      (!Number.isInteger(orderNumber) || orderNumber < 1)
    ) {
      setError("Order number must be a positive integer.");
      return;
    }

    const payload = {
      Title: form.Title.trim(),
      Content: form.Content,
      CodeExample: form.CodeExample,
      ...(form.OrderNo ? { OrderNo: orderNumber } : {}),
    };

    const isEditing = Boolean(editingLessonId);

    try {
      setSaving(true);
      setError("");
      setMessage("");

      if (isEditing) {
        await apiRequest(`/lessons/${editingLessonId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest(`/modules/${moduleId}/lessons`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      resetForm();
      await loadData();

      setMessage(
        isEditing
          ? "Lesson updated successfully."
          : "Lesson created successfully."
      );
    } catch (err) {
      setError(err.message || "Unable to save lesson.");
    } finally {
      setSaving(false);
    }
  };

  // Delete lesson
  const handleDelete = async (lesson) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${lesson.Title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingLessonId(lesson.LessonID);
      setError("");
      setMessage("");

      await apiRequest(`/lessons/${lesson.LessonID}`, {
        method: "DELETE",
      });

      if (
        String(editingLessonId) === String(lesson.LessonID)
      ) {
        resetForm();
      }

      setLessons((previous) =>
        previous.filter(
          (item) =>
            String(item.LessonID) !== String(lesson.LessonID)
        )
      );

      setMessage("Lesson deleted successfully.");
    } catch (err) {
      setError(err.message || "Unable to delete lesson.");
    } finally {
      setDeletingLessonId(null);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-b-2 border-blue-600" />
          <p className="mt-3 text-gray-500">
            Loading lessons...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to={`/instructor/courses/${courseId}/modules`}
            className="mb-3 inline-flex items-center gap-2 text-sm text-blue-600 hover:underline"
          >
            <ArrowLeft size={16} />
            Back to Modules
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">
            Manage Lessons
          </h1>

          <p className="mt-1 text-gray-600">
            Module: {module?.Title || `#${moduleId}`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setMessage("");
            loadData();
          }}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </div>
      )}

      {/* Success message */}
      {message && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle size={18} className="shrink-0" />
          {message}
        </div>
      )}

      {/* Lesson form */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          {editingLessonId ? <Edit size={20} /> : <Plus size={20} />}

          <h2 className="text-lg font-semibold">
            {editingLessonId ? "Edit Lesson" : "Create New Lesson"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Lesson Title *
              </label>

              <input
                type="text"
                name="Title"
                value={form.Title}
                onChange={handleChange}
                required
                placeholder="Enter lesson title"
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Order Number
              </label>

              <input
                type="number"
                name="OrderNo"
                min="1"
                value={form.OrderNo}
                onChange={handleChange}
                placeholder="Automatic order if empty"
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              Lesson Content
            </label>

            <textarea
              name="Content"
              value={form.Content}
              onChange={handleChange}
              rows={7}
              placeholder="Write the lesson content..."
              className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-1 flex items-center gap-2 text-sm font-medium">
              <Code size={16} />
              Code Example
            </label>

            <textarea
              name="CodeExample"
              value={form.CodeExample}
              onChange={handleChange}
              rows={7}
              placeholder="Enter a code example..."
              className="w-full rounded-lg border px-3 py-2 font-mono text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <Save size={16} />
              {saving
                ? "Saving..."
                : editingLessonId
                  ? "Update Lesson"
                  : "Create Lesson"}
            </button>

            {editingLessonId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg border px-5 py-2 hover:bg-gray-50"
              >
                <X size={16} />
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Lesson list */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Module Lessons ({lessons.length})
        </h2>

        {lessons.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <BookOpen
              className="mx-auto mb-3 text-gray-400"
              size={36}
            />

            <h3 className="font-semibold">No lessons yet</h3>

            <p className="mt-1 text-sm text-gray-500">
              Create the first lesson using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {lessons.map((lesson) => (
              <article
                key={lesson.LessonID}
                className="rounded-xl border bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-700">
                        Lesson {lesson.OrderNo}
                      </span>

                      <h3 className="font-semibold text-gray-900">
                        {lesson.Title}
                      </h3>
                    </div>

                    <p className="line-clamp-3 whitespace-pre-wrap text-sm text-gray-600">
                      {lesson.Content || "No lesson content added."}
                    </p>

                    {lesson.CodeExample && (
                      <p className="mt-2 text-xs text-gray-500">
                        Code example included
                      </p>
                    )}
                  </div>

                  {/* Lesson actions */}
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/instructor/lessons/${lesson.LessonID}/exercises`}
                      className="inline-flex items-center gap-1 rounded-lg border border-purple-200 px-3 py-2 text-sm text-purple-700 hover:bg-purple-50"
                    >
                      <Code size={15} />
                      Exercises
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleEdit(lesson)}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <Edit size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(lesson)}
                      disabled={
                        deletingLessonId === lesson.LessonID
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      {deletingLessonId === lesson.LessonID
                        ? "Deleting..."
                        : "Delete"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
