
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Code,
  Loader2,
  Send,
  RefreshCw,
} from "lucide-react";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function apiRequest(url, options = {}) {
  const response = await fetch(`${API_BASE}${url}`, {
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
}

function formatDate(date) {
  if (!date) return "Date unavailable";

  return new Date(date).toLocaleString();
}

export default function SolveExercise() {
  const { exerciseId } = useParams();

  const [exercise, setExercise] = useState(null);
  const [code, setCode] = useState("");
  const [submissions, setSubmissions] = useState([]);
  const [latestResult, setLatestResult] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadExercise = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(`/exercises/${exerciseId}`);

      if (!data.exercise) {
        throw new Error("Exercise information was not found.");
      }

      setExercise(data.exercise);
      setCode(data.exercise.StarterCode || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  const loadSubmissions = useCallback(async () => {
    try {
      const data = await apiRequest(
        `/exercises/${exerciseId}/submissions`
      );

      setSubmissions(data.submissions || []);
    } catch (err) {
      console.error("Failed to load submissions:", err.message);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadExercise();
    loadSubmissions();
  }, [loadExercise, loadSubmissions]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!code.trim()) {
      setError("Please write some code before submitting.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");
      setLatestResult(null);

      const data = await apiRequest(
        `/exercises/${exerciseId}/submissions`,
        {
          method: "POST",
          body: JSON.stringify({
            SubmittedCode: code,
          }),
        }
      );

      setLatestResult({
        submission: data.submission,
        testResults: data.testResults || [],
      });

      setSuccess(data.message || "Submission recorded successfully.");

      await loadSubmissions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setCode(exercise?.StarterCode || "");
    setError("");
    setSuccess("");
    setLatestResult(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-purple-600" />
        <span className="ml-2 text-sm text-gray-600">
          Loading exercise...
        </span>
      </div>
    );
  }

  if (error && !exercise) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-700">
          Unable to load exercise
        </h2>
        <p className="mt-2 text-sm text-red-600">{error}</p>

        <button
          onClick={loadExercise}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <Link
        to="/student/my-courses"
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-purple-700"
      >
        <ArrowLeft size={17} />
        Back to My Courses
      </Link>

      {/* Exercise information */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-purple-600">
              <Code size={17} />
              {exercise.ExerciseType || "Coding Exercise"}
            </div>

            <h1 className="text-2xl font-bold text-gray-900">
              {exercise.Title || exercise.ExerciseTitle}
            </h1>
          </div>

          <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
            Practice Exercise
          </span>
        </div>

        <div className="mt-4 whitespace-pre-wrap text-sm leading-7 text-gray-600">
          {exercise.Instructions}
        </div>
      </div>

      {/* Error and success messages */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <XCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* Code editor */}
      <form onSubmit={handleSubmit}>
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b bg-gray-50 px-4 py-3">
            <div className="flex items-center gap-2 font-semibold text-gray-800">
              <Code size={18} />
              Your Code
            </div>

            <span className="text-xs text-gray-500">
              {exercise.ExerciseType || "Code"}
            </span>
          </div>

          <textarea
            value={code}
            onChange={(event) => setCode(event.target.value)}
            spellCheck={false}
            placeholder="Write your code here..."
            className="min-h-[400px] w-full resize-y bg-gray-950 p-5 font-mono text-sm leading-7 text-green-300 outline-none"
          />

          <div className="flex flex-wrap justify-between gap-3 border-t bg-gray-50 p-4">
            <button
              type="button"
              onClick={handleReset}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg border bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
            >
              <RefreshCw size={16} />
              Reset Code
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 px-5 py-2 text-sm font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Submit Exercise
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Latest evaluation */}
      {latestResult && (
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            Submission Results
          </h2>

          <div className="mt-3 flex items-center gap-2">
            {latestResult.submission?.IsCorrect ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-700">
                <CheckCircle size={16} />
                All Tests Passed
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-700">
                <Clock size={16} />
                Needs Improvement or Review
              </span>
            )}
          </div>

          <p className="mt-3 text-sm text-gray-600">
            {latestResult.submission?.Feedback}
          </p>

          {latestResult.testResults.length > 0 && (
            <div className="mt-5 space-y-3">
              <h3 className="font-semibold text-gray-800">
                Test Case Results
              </h3>

              {latestResult.testResults.map((test, index) => (
                <div
                  key={test.TestCaseID || index}
                  className="flex items-start gap-3 rounded-lg border p-3"
                >
                  {test.Passed ? (
                    <CheckCircle
                      size={19}
                      className="mt-0.5 text-green-600"
                    />
                  ) : (
                    <XCircle
                      size={19}
                      className="mt-0.5 text-red-600"
                    />
                  )}

                  <div>
                    <p className="text-sm font-medium text-gray-800">
                      Test Case {index + 1}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {test.Message}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {latestResult.testResults.length === 0 && (
            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
              No automatic test cases are configured. Your instructor
              can review this submission.
            </p>
          )}
        </div>
      )}

      {/* Submission history */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-gray-900">
            Submission History
          </h2>

          <button
            onClick={loadSubmissions}
            type="button"
            className="inline-flex items-center gap-2 text-sm text-purple-600 hover:text-purple-800"
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        {submissions.length === 0 ? (
          <p className="mt-4 text-sm text-gray-500">
            You have not submitted this exercise yet.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {submissions.map((submission) => (
              <div
                key={submission.SubmissionID}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
              >
                <div>
                  <p className="font-semibold text-gray-800">
                    Submission #{submission.SubmissionID}
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    {formatDate(submission.SubmittedAt)}
                  </p>

                  {submission.Feedback && (
                    <p className="mt-2 text-sm text-gray-600">
                      {submission.Feedback}
                    </p>
                  )}
                </div>

                {submission.IsCorrect ? (
                  <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                    Passed
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                    Not Passed
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
