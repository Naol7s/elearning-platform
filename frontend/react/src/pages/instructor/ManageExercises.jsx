
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Code,
  Save,
  X,
  RefreshCw,
  FlaskConical,
  AlertCircle,
  CheckCircle,
  Eye,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const emptyExercise = {
  Title: "",
  Instructions: "",
  ExerciseType: "JavaScript",
  StarterCode: "",
};

const emptyTestCase = {
  RuleType: "contains",
  ExpectedValue: "",
  ErrorMessage: "",
};

const purpleButtonStyle = {
  backgroundColor: "#6D28D9",
  color: "#FFFFFF",
  padding: "12px 24px",
  borderRadius: "8px",
  fontWeight: "bold",
  border: "2px solid #5B21B6",
  cursor: "pointer",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
};

const getAuthHeaders = () => {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

const apiRequest = async (endpoint, options = {}) => {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

export default function ManageExercises() {
  const { lessonId } = useParams();

  const [exercises, setExercises] = useState([]);
  const [selectedExercise, setSelectedExercise] = useState(null);
  const [testCases, setTestCases] = useState([]);

  const [exerciseForm, setExerciseForm] = useState(emptyExercise);
  const [testCaseForm, setTestCaseForm] = useState(emptyTestCase);

  const [editingExerciseId, setEditingExerciseId] = useState(null);
  const [editingTestCaseId, setEditingTestCaseId] = useState(null);

  const [showExerciseForm, setShowExerciseForm] = useState(false);
  const [showTestCaseForm, setShowTestCaseForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testCasesLoading, setTestCasesLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const showMessage = (message, type = "success") => {
    if (type === "error") {
      setError(message);
      setSuccess("");
    } else {
      setSuccess(message);
      setError("");
    }
  };

  // Load exercises
  const loadExercises = useCallback(async () => {
    if (!lessonId) {
      showMessage("Lesson ID is missing.", "error");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `/lessons/${lessonId}/exercises`
      );

      setExercises(data.exercises || []);
    } catch (err) {
      showMessage(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  // Load test cases
  const loadTestCases = useCallback(async (exerciseId) => {
    try {
      setTestCasesLoading(true);

      const data = await apiRequest(
        `/exercises/${exerciseId}/test-cases`
      );

      setTestCases(data.testCases || []);
    } catch (err) {
      showMessage(err.message, "error");
      setTestCases([]);
    } finally {
      setTestCasesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  // Reset exercise form
  const resetExerciseForm = () => {
    setExerciseForm({ ...emptyExercise });
    setEditingExerciseId(null);
    setShowExerciseForm(false);
  };

  // Reset test case form
  const resetTestCaseForm = () => {
    setTestCaseForm({ ...emptyTestCase });
    setEditingTestCaseId(null);
    setShowTestCaseForm(false);
  };

  // Handle exercise inputs
  const handleExerciseChange = (e) => {
    const { name, value } = e.target;

    setExerciseForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Handle test case inputs
  const handleTestCaseChange = (e) => {
    const { name, value } = e.target;

    setTestCaseForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Open create exercise form
  const handleCreateExercise = () => {
    setExerciseForm({ ...emptyExercise });
    setEditingExerciseId(null);
    setShowExerciseForm(true);
    setError("");
    setSuccess("");
  };

  // Open edit exercise form
  const handleEditExercise = async (exercise) => {
    try {
      setError("");
      setSuccess("");

      const data = await apiRequest(
        `/exercises/${exercise.ExerciseID}`
      );

      const item = data.exercise;

      setExerciseForm({
        Title: item.Title || "",
        Instructions: item.Instructions || "",
        ExerciseType: item.ExerciseType || "JavaScript",
        StarterCode: item.StarterCode || "",
      });

      setEditingExerciseId(exercise.ExerciseID);
      setShowExerciseForm(true);
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  // Create or update exercise
  const handleSaveExercise = async (e) => {
    e.preventDefault();

    if (!exerciseForm.Title.trim()) {
      showMessage("Exercise title is required.", "error");
      return;
    }

    if (!exerciseForm.Instructions.trim()) {
      showMessage("Exercise instructions are required.", "error");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const isEditing = Boolean(editingExerciseId);

      const endpoint = isEditing
        ? `/exercises/${editingExerciseId}`
        : `/lessons/${lessonId}/exercises`;

      const data = await apiRequest(endpoint, {
        method: isEditing ? "PUT" : "POST",
        body: JSON.stringify(exerciseForm),
      });

      showMessage(
        data.message ||
          (isEditing
            ? "Exercise updated successfully."
            : "Exercise created successfully.")
      );

      resetExerciseForm();
      await loadExercises();
    } catch (err) {
      showMessage(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Delete exercise
  const handleDeleteExercise = async (exerciseId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this exercise?"
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      const data = await apiRequest(
        `/exercises/${exerciseId}`,
        { method: "DELETE" }
      );

      if (selectedExercise?.ExerciseID === exerciseId) {
        setSelectedExercise(null);
        setTestCases([]);
      }

      showMessage(data.message || "Exercise deleted successfully.");

      await loadExercises();
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  // Select exercise
  const handleSelectExercise = async (exercise) => {
    setSelectedExercise(exercise);
    resetTestCaseForm();
    setError("");
    setSuccess("");

    await loadTestCases(exercise.ExerciseID);
  };

  // Open create test case form
  const handleCreateTestCase = () => {
    setTestCaseForm({ ...emptyTestCase });
    setEditingTestCaseId(null);
    setShowTestCaseForm(true);
    setError("");
    setSuccess("");
  };

  // Open edit test case form
  const handleEditTestCase = (testCase) => {
    setTestCaseForm({
      RuleType: testCase.RuleType || "contains",
      ExpectedValue: testCase.ExpectedValue || "",
      ErrorMessage: testCase.ErrorMessage || "",
    });

    setEditingTestCaseId(testCase.TestCaseID);
    setShowTestCaseForm(true);
    setError("");
    setSuccess("");
  };

  // Create or update test case
  const handleSaveTestCase = async (e) => {
    e.preventDefault();

    if (!selectedExercise) return;

    if (!testCaseForm.RuleType.trim()) {
      showMessage("Rule type is required.", "error");
      return;
    }

    if (!testCaseForm.ExpectedValue.trim()) {
      showMessage("Expected value is required.", "error");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const isEditing = Boolean(editingTestCaseId);

      const endpoint = isEditing
        ? `/exercises/${selectedExercise.ExerciseID}/test-cases/${editingTestCaseId}`
        : `/exercises/${selectedExercise.ExerciseID}/test-cases`;

      const data = await apiRequest(endpoint, {
        method: isEditing ? "PUT" : "POST",
        body: JSON.stringify(testCaseForm),
      });

      showMessage(
        data.message ||
          (isEditing
            ? "Test case updated successfully."
            : "Test case created successfully.")
      );

      resetTestCaseForm();

      await loadTestCases(selectedExercise.ExerciseID);
      await loadExercises();
    } catch (err) {
      showMessage(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Delete test case
  const handleDeleteTestCase = async (testCaseId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this test case?"
    );

    if (!confirmed || !selectedExercise) return;

    try {
      setError("");
      setSuccess("");

      const data = await apiRequest(
        `/exercises/${selectedExercise.ExerciseID}/test-cases/${testCaseId}`,
        { method: "DELETE" }
      );

      showMessage(data.message || "Test case deleted successfully.");

      await loadTestCases(selectedExercise.ExerciseID);
      await loadExercises();
    } catch (err) {
      showMessage(err.message, "error");
    }
  };

  return (
    <div className="min-h-screen space-y-6 bg-gray-50 p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/instructor/lessons"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-purple-700"
          >
            <ArrowLeft size={16} />
            Back to Lessons
          </Link>

          <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-900">
            <Code size={27} className="text-purple-600" />
            Manage Exercises
          </h1>

          <p className="mt-1 text-sm text-gray-600">
            Create coding exercises and manage their test cases.
          </p>

          <p className="mt-1 text-xs text-gray-500">
            Lesson ID: {lessonId}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={loadExercises}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-3 font-medium text-gray-800 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <button
            type="button"
            onClick={handleCreateExercise}
            style={purpleButtonStyle}
          >
            <Plus size={17} />
            Add Exercise
          </button>
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Success message */}
      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Exercise form */}
      {showExerciseForm && (
        <section className="rounded-xl border border-purple-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">
              {editingExerciseId
                ? "Edit Exercise"
                : "Create New Exercise"}
            </h2>

            <button
              type="button"
              onClick={resetExerciseForm}
              className="rounded-lg p-2 text-gray-600 hover:bg-gray-100"
              aria-label="Close exercise form"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSaveExercise} className="space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Exercise Title *
              </label>

              <input
                type="text"
                name="Title"
                value={exerciseForm.Title}
                onChange={handleExerciseChange}
                placeholder="Example: Create a Navigation Bar"
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Instructions *
              </label>

              <textarea
                name="Instructions"
                value={exerciseForm.Instructions}
                onChange={handleExerciseChange}
                rows={4}
                placeholder="Explain what the student needs to build..."
                required
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Exercise Type *
              </label>

              <select
                name="ExerciseType"
                value={exerciseForm.ExerciseType}
                onChange={handleExerciseChange}
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 outline-none focus:border-purple-500"
              >
                <option value="HTML">HTML</option>
                <option value="CSS">CSS</option>
                <option value="JavaScript">JavaScript</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Starter Code
              </label>

              <textarea
                name="StarterCode"
                value={exerciseForm.StarterCode}
                onChange={handleExerciseChange}
                rows={8}
                placeholder="Enter starter code for students..."
                spellCheck={false}
                className="w-full rounded-lg border border-gray-300 bg-gray-950 px-3 py-3 font-mono text-sm text-green-300 outline-none focus:border-purple-500"
              />
            </div>

            <div className="flex flex-wrap gap-3 border-t border-gray-200 pt-4">
              <button
                type="submit"
                disabled={saving}
                style={{
                  ...purpleButtonStyle,
                  backgroundColor: saving ? "#9CA3AF" : "#6D28D9",
                  borderColor: saving ? "#9CA3AF" : "#5B21B6",
                  cursor: saving ? "not-allowed" : "pointer",
                }}
              >
                <Save size={17} />
                {saving
                  ? "Saving..."
                  : editingExerciseId
                    ? "Update Exercise"
                    : "Create Exercise"}
              </button>

              <button
                type="button"
                onClick={resetExerciseForm}
                className="rounded-lg border border-gray-300 bg-white px-6 py-3 font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Main content */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Exercise list */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-4">
            <h2 className="font-semibold text-gray-900">
              Lesson Exercises
            </h2>

            <p className="mt-1 text-xs text-gray-600">
              {exercises.length} exercise(s)
            </p>
          </div>

          <div className="divide-y divide-gray-200">
            {loading ? (
              <div className="p-8 text-center text-sm text-gray-600">
                Loading exercises...
              </div>
            ) : exercises.length === 0 ? (
              <div className="p-8 text-center">
                <Code
                  size={35}
                  className="mx-auto mb-3 text-gray-400"
                />

                <p className="font-medium text-gray-800">
                  No exercises yet
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  Click Add Exercise to create the first exercise.
                </p>
              </div>
            ) : (
              exercises.map((exercise) => (
                <div
                  key={exercise.ExerciseID}
                  className={`p-4 transition ${
                    selectedExercise?.ExerciseID === exercise.ExerciseID
                      ? "bg-purple-50"
                      : "hover:bg-gray-50"
                  }`}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <button
                      type="button"
                      onClick={() => handleSelectExercise(exercise)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <h3 className="font-semibold text-gray-900">
                        {exercise.Title}
                      </h3>

                      <div className="mt-2 flex flex-wrap gap-2">
                        <span className="rounded-full bg-purple-100 px-2 py-1 text-xs text-purple-800">
                          {exercise.ExerciseType}
                        </span>

                        <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700">
                          {exercise.TestCaseCount ?? 0} test case(s)
                        </span>
                      </div>
                    </button>

                    {/* Exercise actions */}
                    <div className="flex flex-wrap shrink-0 gap-2">
                      <Link
                        to={`/instructor/exercises/${exercise.ExerciseID}/submissions`}
                        title="Review student submissions"
                        className="inline-flex items-center gap-2 rounded-lg border border-purple-300 bg-purple-50 px-3 py-2 text-sm font-medium text-purple-700 hover:bg-purple-100"
                      >
                        <Eye size={16} />
                        Review Submissions
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleEditExercise(exercise)}
                        title="Edit exercise"
                        className="rounded-lg border border-gray-300 bg-white p-2 text-blue-700 hover:bg-blue-50"
                      >
                        <Edit size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleDeleteExercise(exercise.ExerciseID)
                        }
                        title="Delete exercise"
                        className="rounded-lg border border-gray-300 bg-white p-2 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Test case manager */}
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 p-4">
            <div>
              <h2 className="flex items-center gap-2 font-semibold text-gray-900">
                <FlaskConical size={19} className="text-purple-600" />
                Test Cases
              </h2>

              <p className="mt-1 text-xs text-gray-600">
                {selectedExercise
                  ? `For: ${selectedExercise.Title}`
                  : "Select an exercise to manage its test cases."}
              </p>
            </div>

            {selectedExercise && (
              <button
                type="button"
                onClick={handleCreateTestCase}
                style={{
                  ...purpleButtonStyle,
                  padding: "8px 14px",
                  fontSize: "14px",
                }}
              >
                <Plus size={15} />
                Add Test
              </button>
            )}
          </div>

          {!selectedExercise ? (
            <div className="p-8 text-center text-sm text-gray-600">
              Select an exercise from the list to manage its test cases.
            </div>
          ) : (
            <div className="p-4">
              {/* Test case form */}
              {showTestCaseForm && (
                <form
                  onSubmit={handleSaveTestCase}
                  className="mb-5 space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-gray-900">
                      {editingTestCaseId
                        ? "Edit Test Case"
                        : "Create Test Case"}
                    </h3>

                    <button
                      type="button"
                      onClick={resetTestCaseForm}
                      className="rounded p-1 text-gray-600 hover:bg-gray-200"
                    >
                      <X size={18} />
                    </button>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Rule Type *
                    </label>

                    <select
                      name="RuleType"
                      value={testCaseForm.RuleType}
                      onChange={handleTestCaseChange}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                    >
                      <option value="contains">Contains</option>
                      <option value="includes">Includes</option>
                      <option value="exact_match">Exact Match</option>
                      <option value="output_equals">Output Equals</option>
                      <option value="contains_tag">Contains HTML Tag</option>
                      <option value="regex">Regular Expression</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Expected Value *
                    </label>

                    <textarea
                      name="ExpectedValue"
                      value={testCaseForm.ExpectedValue}
                      onChange={handleTestCaseChange}
                      rows={3}
                      required
                      placeholder="Enter the expected text or pattern..."
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-mono text-sm text-gray-900"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Error Message
                    </label>

                    <input
                      type="text"
                      name="ErrorMessage"
                      value={testCaseForm.ErrorMessage}
                      onChange={handleTestCaseChange}
                      placeholder="Example: Your code must include a heading."
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={saving}
                      style={{
                        ...purpleButtonStyle,
                        padding: "9px 16px",
                        fontSize: "14px",
                        backgroundColor: saving ? "#9CA3AF" : "#6D28D9",
                        cursor: saving ? "not-allowed" : "pointer",
                      }}
                    >
                      <Save size={15} />
                      {saving ? "Saving..." : "Save Test Case"}
                    </button>

                    <button
                      type="button"
                      onClick={resetTestCaseForm}
                      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Test case list */}
              {testCasesLoading ? (
                <p className="py-6 text-center text-sm text-gray-600">
                  Loading test cases...
                </p>
              ) : testCases.length === 0 ? (
                <div className="py-8 text-center">
                  <FlaskConical
                    size={32}
                    className="mx-auto mb-2 text-gray-400"
                  />

                  <p className="text-sm font-medium text-gray-800">
                    No test cases yet
                  </p>

                  <p className="mt-1 text-xs text-gray-600">
                    Add test cases to check student submissions.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {testCases.map((testCase, index) => (
                    <div
                      key={testCase.TestCaseID}
                      className="rounded-lg border border-gray-200 p-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-800">
                            Test Case {index + 1}
                          </p>

                          <span className="mt-1 inline-block rounded bg-blue-50 px-2 py-1 text-xs text-blue-800">
                            {testCase.RuleType}
                          </span>

                          <p className="mt-2 break-words font-mono text-sm text-gray-700">
                            {testCase.ExpectedValue}
                          </p>

                          {testCase.ErrorMessage && (
                            <p className="mt-2 text-xs text-red-700">
                              {testCase.ErrorMessage}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditTestCase(testCase)}
                            title="Edit test case"
                            className="rounded-lg border border-gray-300 bg-white p-2 text-blue-700 hover:bg-blue-50"
                          >
                            <Edit size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteTestCase(testCase.TestCaseID)
                            }
                            title="Delete test case"
                            className="rounded-lg border border-gray-300 bg-white p-2 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-900">
                Note: Your current backend checks submitted code using text
                matching and regular expressions. These rules do not execute
                JavaScript or render HTML/CSS.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
