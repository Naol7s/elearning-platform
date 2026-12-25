
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Trophy,
  Clock,
  CheckCircle,
  XCircle,
  History,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

async function fetchAPI(url, token) {
  const response = await fetch(`${API_BASE_URL}${url}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Unable to load quiz history.");
  }

  return data;
}

function formatDate(date) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString();
}

function isPassed(value) {
  return value === true || value === 1 || value === "1";
}

export default function QuizAttemptHistory() {
  const { quizId } = useParams();

  const [attempts, setAttempts] = useState([]);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async () => {
    const token = localStorage.getItem("syntaxcraft_token");

    setLoading(true);
    setError("");

    if (!token) {
      setError("Please log in to view your quiz history.");
      setLoading(false);
      return;
    }

    try {
      const [quizData, attemptsData] = await Promise.all([
        fetchAPI(`/quizzes/${quizId}`, token),
        fetchAPI(`/quizzes/${quizId}/attempts`, token),
      ]);

      setQuiz(quizData.quiz || null);
      setAttempts(
        Array.isArray(attemptsData.attempts)
          ? attemptsData.attempts
          : []
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const completedAttempts = attempts.filter(
    (attempt) => Boolean(attempt.SubmittedAt)
  );

  const passedAttempts = completedAttempts.filter(
    (attempt) => isPassed(attempt.IsPassed)
  );

  const bestScore = completedAttempts.length
    ? Math.max(
        ...completedAttempts.map((attempt) =>
          Number(attempt.Score ?? 0)
        )
      )
    : null;

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 p-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />

        <Card>
          <CardContent className="space-y-4 p-6">
            <div className="h-16 animate-pulse rounded bg-muted" />
            <div className="h-16 animate-pulse rounded bg-muted" />
            <div className="h-16 animate-pulse rounded bg-muted" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Unable to Load History
          </CardTitle>

          <CardDescription>{error}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-wrap gap-2">
          <Button onClick={loadHistory}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Try Again
          </Button>

          <Button variant="outline" asChild>
            <Link to="/student">Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 py-8 md:p-8">
      <Link
        to="/student"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Student Dashboard
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-blue-600">
            <History className="h-5 w-5" />
            <span className="text-sm font-medium">
              Quiz History
            </span>
          </div>

          <h1 className="text-2xl font-bold">
            {quiz?.Title || "Quiz Attempts"}
          </h1>

          <p className="mt-1 text-sm text-muted-foreground">
            Review your previous quiz attempts and scores.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={loadHistory}
          disabled={loading}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <History className="h-6 w-6" />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Total Attempts
              </p>
              <p className="text-2xl font-bold">
                {attempts.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-lg bg-green-100 p-3 text-green-700">
              <CheckCircle className="h-6 w-6" />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Passed Attempts
              </p>
              <p className="text-2xl font-bold">
                {passedAttempts.length}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-4 p-5">
            <div className="rounded-lg bg-yellow-100 p-3 text-yellow-700">
              <Trophy className="h-6 w-6" />
            </div>

            <div>
              <p className="text-sm text-muted-foreground">
                Best Score
              </p>
              <p className="text-2xl font-bold">
                {bestScore !== null ? `${bestScore}%` : "—"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Previous Attempts</CardTitle>
          <CardDescription>
            Your quiz submission history.
          </CardDescription>
        </CardHeader>

        <CardContent>
          {attempts.length === 0 ? (
            <div className="py-12 text-center">
              <History className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />

              <h3 className="font-semibold">
                No attempts yet
              </h3>

              <p className="mt-1 text-sm text-muted-foreground">
                You have not attempted this quiz.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {attempts.map((attempt, index) => {
                const submitted = Boolean(attempt.SubmittedAt);
                const passed = isPassed(attempt.IsPassed);

                return (
                  <div
                    key={attempt.AttemptID}
                    className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold">
                          Attempt #{attempts.length - index}
                        </span>

                        {submitted ? (
                          passed ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">
                              <CheckCircle className="h-3 w-3" />
                              Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-medium text-red-700">
                              <XCircle className="h-3 w-3" />
                              Failed
                            </span>
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-medium text-yellow-700">
                            <Clock className="h-3 w-3" />
                            In Progress
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-muted-foreground">
                        Started: {formatDate(attempt.StartedAt)}
                      </p>

                      {submitted && (
                        <p className="text-sm text-muted-foreground">
                          Submitted: {formatDate(attempt.SubmittedAt)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          Score
                        </p>

                        <p className="text-xl font-bold">
                          {submitted
                            ? `${Number(attempt.Score ?? 0)}%`
                            : "—"}
                        </p>
                      </div>

                      {submitted && (
                        <Button variant="outline" asChild>
                          <Link
                            to={`/student/quiz-attempts/${attempt.AttemptID}`}
                          >
                            View Result
                          </Link>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-3">
        <Button asChild>
          <Link to={`/student/quizzes/${quizId}`}>
            Take Quiz Again
          </Link>
        </Button>

        <Button variant="outline" asChild>
          <Link to="/student">
            Back to Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
