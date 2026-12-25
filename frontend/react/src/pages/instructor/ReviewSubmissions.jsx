
import { useCallback, useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  FileCode2,
  RefreshCw,
  Send,
  User,
  AlertCircle,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Textarea } from "../../components/ui/textarea";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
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

function normalizeBoolean(value) {
  if (value === true || value === 1 || value === "1" || value === "true") {
    return true;
  }

  if (value === false || value === 0 || value === "0" || value === "false") {
    return false;
  }

  return null;
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString();
}

function getReviewStatus(submission) {
  const result = normalizeBoolean(submission?.IsCorrect);

  if (result === true) {
    return {
      label: "Correct",
      variant: "default",
      icon: CheckCircle2,
    };
  }

  if (result === false) {
    return {
      label: "Needs revision",
      variant: "destructive",
      icon: XCircle,
    };
  }

  return {
    label: "Not reviewed",
    variant: "secondary",
    icon: Clock,
  };
}

export default function ReviewSubmissions() {
  const { exerciseId } = useParams();

  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [feedback, setFeedback] = useState("");

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [reviewing, setReviewing] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSubmissions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest(
        `/exercises/${exerciseId}/submissions`
      );

      const items = Array.isArray(data.submissions)
        ? data.submissions
        : [];

      setSubmissions(items);

      if (items.length === 0) {
        setSelectedSubmission(null);
      } else {
        setSelectedSubmission((previous) => {
          if (!previous) return null;

          return (
            items.find(
              (item) =>
                String(item.SubmissionID) ===
                String(previous.SubmissionID)
            ) || null
          );
        });
      }
    } catch (err) {
      setError(err.message || "Unable to load submissions.");
    } finally {
      setLoading(false);
    }
  }, [exerciseId]);

  useEffect(() => {
    loadSubmissions();
  }, [loadSubmissions]);

  const selectSubmission = async (submission) => {
    try {
      setDetailLoading(true);
      setError("");
      setSuccess("");

      setSelectedSubmission(submission);
      setFeedback(submission.Feedback || "");

      const data = await apiRequest(
        `/submissions/${submission.SubmissionID}`
      );

      const details = data.submission || submission;

      setSelectedSubmission(details);
      setFeedback(details.Feedback || "");
    } catch (err) {
      setError(err.message || "Unable to load submission details.");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleReview = async (isCorrect) => {
    if (!selectedSubmission) return;

    try {
      setReviewing(true);
      setError("");
      setSuccess("");

      const data = await apiRequest(
        `/submissions/${selectedSubmission.SubmissionID}/review`,
        {
          method: "PUT",
          body: JSON.stringify({
            IsCorrect: isCorrect,
            Feedback: feedback.trim(),
          }),
        }
      );

      const updatedSubmission =
        data.submission || {
          ...selectedSubmission,
          IsCorrect: isCorrect,
          Feedback: feedback.trim(),
        };

      setSelectedSubmission(updatedSubmission);

      setSubmissions((previous) =>
        previous.map((item) =>
          String(item.SubmissionID) ===
          String(updatedSubmission.SubmissionID)
            ? { ...item, ...updatedSubmission }
            : item
        )
      );

      setSuccess(
        isCorrect
          ? "Submission marked as correct."
          : "Submission marked as needing revision."
      );
    } catch (err) {
      setError(err.message || "Unable to save your review.");
    } finally {
      setReviewing(false);
    }
  };

  const selectedStatus = getReviewStatus(selectedSubmission);
  const StatusIcon = selectedStatus.icon;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="mb-2">
            <Link to="/instructor">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Link>
          </Button>

          <h1 className="text-2xl font-bold tracking-tight">
            Coding Exercise Submissions
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Review student solutions and provide feedback.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={loadSubmissions}
          disabled={loading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {success}
        </div>
      )}

      {/* Submission Workspace */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Submission List */}
        <div className="rounded-xl border bg-card lg:col-span-1">
          <div className="border-b p-4">
            <h2 className="font-semibold">Student Submissions</h2>
            <p className="text-sm text-muted-foreground">
              {submissions.length} submission(s)
            </p>
          </div>

          <div className="max-h-[650px] space-y-2 overflow-y-auto p-3">
            {loading ? (
              <p className="p-4 text-sm text-muted-foreground">
                Loading submissions...
              </p>
            ) : submissions.length === 0 ? (
              <div className="p-6 text-center">
                <FileCode2 className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
                <p className="font-medium">No submissions yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Student submissions will appear here.
                </p>
              </div>
            ) : (
              submissions.map((submission) => {
                const status = getReviewStatus(submission);
                const isSelected =
                  String(selectedSubmission?.SubmissionID) ===
                  String(submission.SubmissionID);

                return (
                  <button
                    key={submission.SubmissionID}
                    type="button"
                    onClick={() => selectSubmission(submission)}
                    className={`w-full rounded-lg border p-3 text-left transition-colors ${
                      isSelected
                        ? "border-primary bg-primary/5"
                        : "hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {submission.StudentName ||
                            `Student #${submission.UserID}`}
                        </p>

                        <p className="mt-1 text-xs text-muted-foreground">
                          Submission #{submission.SubmissionID}
                        </p>
                      </div>

                      <Badge variant={status.variant}>
                        {status.label}
                      </Badge>
                    </div>

                    <p className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {formatDate(submission.SubmittedAt)}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Submission Details */}
        <div className="min-w-0 space-y-5 rounded-xl border bg-card p-4 lg:col-span-2 sm:p-6">
          {!selectedSubmission ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center text-center">
              <FileCode2 className="mb-3 h-12 w-12 text-muted-foreground" />

              <h2 className="font-semibold">
                Select a submission
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Choose a student submission from the list to review it.
              </p>
            </div>
          ) : detailLoading ? (
            <div className="flex min-h-[300px] items-center justify-center">
              <p className="text-sm text-muted-foreground">
                Loading submission details...
              </p>
            </div>
          ) : (
            <>
              {/* Student Information */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
                <div>
                  <h2 className="text-lg font-semibold">
                    Submission #{selectedSubmission.SubmissionID}
                  </h2>

                  <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-4 w-4" />
                    {selectedSubmission.StudentName ||
                      `Student #${selectedSubmission.UserID}`}
                  </p>

                  <p className="mt-1 text-xs text-muted-foreground">
                    Submitted: {formatDate(selectedSubmission.SubmittedAt)}
                  </p>
                </div>

                <Badge variant={selectedStatus.variant}>
                  <StatusIcon className="mr-1 h-3 w-3" />
                  {selectedStatus.label}
                </Badge>
              </div>

              {/* Submitted Code */}
              <div className="space-y-2">
                <h3 className="font-semibold">Submitted Code</h3>

                <pre className="max-h-[450px] overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-4 text-sm leading-6 text-slate-100">
                  {selectedSubmission.SubmittedCode ||
                    "No submitted code available."}
                </pre>
              </div>

              {/* Automatic Evaluation Feedback */}
              <div className="space-y-2">
                <h3 className="font-semibold">
                  Automatic Evaluation Feedback
                </h3>

                <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                  {selectedSubmission.Feedback ||
                    "No automatic or instructor feedback is available."}
                </div>

                <p className="text-xs text-muted-foreground">
                  Automatic evaluation checks submitted source text against
                  configured rules. It does not execute the submitted code.
                </p>
              </div>

              {/* Instructor Review */}
              <div className="space-y-3 border-t pt-5">
                <div>
                  <h3 className="font-semibold">Instructor Review</h3>
                  <p className="text-sm text-muted-foreground">
                    Add feedback before saving your review.
                  </p>
                </div>

                <Textarea
                  value={feedback}
                  onChange={(event) => setFeedback(event.target.value)}
                  placeholder="Write feedback for the student..."
                  rows={5}
                />

                <div className="flex flex-wrap gap-2">
                  <Button
                    onClick={() => handleReview(true)}
                    disabled={reviewing}
                  >
                    <CheckCircle2 className="mr-2 h-4 w-4" />
                    {reviewing ? "Saving..." : "Mark Correct"}
                  </Button>

                  <Button
                    variant="destructive"
                    onClick={() => handleReview(false)}
                    disabled={reviewing}
                  >
                    <XCircle className="mr-2 h-4 w-4" />
                    Needs Revision
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
