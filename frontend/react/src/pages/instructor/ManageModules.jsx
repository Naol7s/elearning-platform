
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Edit,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const emptyForm = {
  Title: "",
  OrderNo: "",
};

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

export default function ManageModules() {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [modules, setModules] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const [editingModuleId, setEditingModuleId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [courseData, moduleData] = await Promise.all([
        apiRequest(`/courses/${courseId}`),
        apiRequest(`/courses/${courseId}/modules`),
      ]);

      setCourse(courseData.course);
      setModules(moduleData.modules || []);
    } catch (err) {
      setError(err.message || "Failed to load modules.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const orderedModules = useMemo(
    () =>
      [...modules].sort(
        (a, b) =>
          Number(a.OrderNo) - Number(b.OrderNo) ||
          Number(a.ModuleID) - Number(b.ModuleID)
      ),
    [modules]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingModuleId(null);
  };

  const handleEdit = (module) => {
    setEditingModuleId(module.ModuleID);

    setForm({
      Title: module.Title || "",
      OrderNo: String(module.OrderNo || ""),
    });

    setError("");
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const title = form.Title.trim();
    const orderNo = Number(form.OrderNo);

    if (!title) {
      setError("Module title is required.");
      return;
    }

    if (
      form.OrderNo &&
      (!Number.isInteger(orderNo) || orderNo < 1)
    ) {
      setError("Order number must be a positive integer.");
      return;
    }

    const payload = {
      Title: title,
      ...(form.OrderNo ? { OrderNo: orderNo } : {}),
    };

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const wasEditing = Boolean(editingModuleId);

      if (wasEditing) {
        await apiRequest(`/modules/${editingModuleId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest(`/courses/${courseId}/modules`, {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      resetForm();
      await loadData();

      setMessage(
        wasEditing
          ? "Module updated successfully."
          : "Module created successfully."
      );
    } catch (err) {
      setError(err.message || "Failed to save module.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (module) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${module.Title}"?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(module.ModuleID);
      setError("");
      setMessage("");

      await apiRequest(`/modules/${module.ModuleID}`, {
        method: "DELETE",
      });

      if (editingModuleId === module.ModuleID) {
        resetForm();
      }

      setModules((previous) =>
        previous.filter(
          (item) => item.ModuleID !== module.ModuleID
        )
      );

      setMessage("Module deleted successfully.");
    } catch (err) {
      setError(err.message || "Failed to delete module.");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-600">
        Loading modules...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            to="/instructor/courses"
            className="mb-3 inline-flex items-center gap-2 text-sm text-blue-600 hover:underline"
          >
            <ArrowLeft size={16} />
            Back to My Courses
          </Link>

          <h1 className="text-2xl font-bold text-gray-900">
            Manage Modules
          </h1>

          <p className="mt-1 text-gray-600">
            Course: {course?.Title || `#${courseId}`}
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 hover:bg-gray-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Feedback */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {/* Create / Edit Form */}
      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-2">
          {editingModuleId ? <Edit size={20} /> : <Plus size={20} />}

          <h2 className="text-lg font-semibold">
            {editingModuleId ? "Edit Module" : "Create New Module"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Module Title *
              </label>

              <input
                type="text"
                name="Title"
                value={form.Title}
                onChange={handleChange}
                required
                placeholder="Enter module title"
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
                placeholder="Automatic if empty"
                className="w-full rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
              />
            </div>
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
                : editingModuleId
                ? "Update Module"
                : "Create Module"}
            </button>

            {editingModuleId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-2 rounded-lg border px-5 py-2 hover:bg-gray-50"
              >
                <X size={16} />
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Module List */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">
          Course Modules ({modules.length})
        </h2>

        {orderedModules.length === 0 ? (
          <div className="rounded-xl border bg-white p-10 text-center">
            <BookOpen
              size={40}
              className="mx-auto mb-3 text-gray-400"
            />

            <h3 className="font-semibold text-gray-800">
              No modules yet
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              Create your first module using the form above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {orderedModules.map((module) => (
              <article
                key={module.ModuleID}
                className="rounded-xl border bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="rounded-lg bg-blue-50 p-3 text-blue-600">
                      <BookOpen size={22} />
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-gray-900">
                          {module.Title}
                        </h3>

                        <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
                          Module {module.OrderNo}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-gray-500">
                        Module ID: {module.ModuleID}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/instructor/courses/${courseId}/modules/${module.ModuleID}/lessons`}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm text-white hover:bg-blue-700"
                    >
                      <BookOpen size={15} />
                      Lessons
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleEdit(module)}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-gray-50"
                    >
                      <Edit size={15} />
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={processingId === module.ModuleID}
                      onClick={() => handleDelete(module)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={15} />
                      Delete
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
