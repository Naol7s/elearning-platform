
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Award,
  Loader2,
  AlertCircle,
  RefreshCw,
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
    throw new Error(data.message || "Unable to load information.");
  }

  return data;
}

function formatDate(date) {
  if (!date) return "Not submitted";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleString();
}

function isPassed(value) {
  return value === true || value === 1 || value === "1";
}

export default function QuizAttemptDetails() {
  const { attemptId } = useParams();

  const [attempt, setAttempt] = useState(null);
  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAttempt = useCallback(async () => {
    const token = localStorage.getItem("syntaxcraft_token");

    setLoading(true);
    setError("");

    if (!token) {
      setError("Please log in to view your quiz result.");
      setLoading(false);
      return;
    }

    try {
      const attemptData = await fetchAPI(
        `/quizzes/attempts/${attemptId}`,
        token
      );

      const attemptDetails = attemptData.attempt;

      if (!attemptDetails) {
        throw new Error("Quiz attempt was not found.");
      }

      setAttempt(attemptDetails);

      // Load quiz information separately.
      // Failure here should not prevent displaying the attempt result.
      try {
        const quizData = await fetchAPI(
          `/quizzes/${attemptDetails.QuizID}`,
          token
        );

        setQuiz(quizData.quiz || null);
      } catch {
        setQuiz(null);
      }
    } catch (err) {
      setError(err.message || "Unable to load quiz attempt.");
    } finally {
      setLoading(false);
    }
  }, [attemptId]);

  useEffect(() => {
    loadAttempt();
  }, [loadAttempt]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-3 text-muted-foreground">
          Loading attempt...
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Unable to Load Result
          </CardTitle>

          <CardDescription>{error}</CardDescription>
        </CardHeader>

        <CardContent className="flex flex-wrap gap-2">
          <Button onClick={loadAttempt}>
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

  if (!attempt) return null;

  const score = Number(attempt.Score);
  const isSubmitted = Boolean(attempt.SubmittedAt);
  const passed = isPassed(attempt.IsPassed);

  const passMark =
    attempt.PassMark ?? quiz?.PassMark ?? 50;

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 py-8 md:p-6">
      <Link
        to={`/student/quizzes/${attempt.QuizID}/history`}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Attempt History
      </Link>

      <div>
        <h1 className="text-2xl font-bold">
          Quiz Attempt Details
        </h1>

        <p className="mt-1 text-muted-foreground">
          {quiz?.Title || `Quiz #${attempt.QuizID}`}
        </p>
      </div>

      <Card>
        <CardContent className="flex flex-col items-center p-8 text-center">
          {isSubmitted ? (
            passed ? (
              <CheckCircle className="h-16 w-16 text-green-600" />
            ) : (
              <XCircle className="h-16 w-16 text-red-600" />
            )
          ) : (
            <Clock className="h-16 w-16 text-amber-500" />
          )}

          <h2 className="mt-4 text-xl font-bold">
            {!isSubmitted
              ? "Attempt In Progress"
              : passed
              ? "Congratulations! You Passed"
              : "Quiz Not Passed"}
          </h2>

          <p className="mt-2 text-sm text-muted-foreground">
            {isSubmitted
              ? "Your quiz attempt has been submitted."
              : "This attempt has not been submitted yet."}
          </p>

          {isSubmitted && (
            <div className="mt-5">
              <p className="text-5xl font-bold text-primary">
                {Number.isFinite(score)
                  ? `${score.toFixed(1)}%`
                  : "N/A"}
              </p>

              <p className="mt-1 text-sm text-muted-foreground">
                Your Score
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <Award className="h-6 w-6 text-blue-600" />

            <div>
              <p className="text-sm text-muted-foreground">
                Required Pass Mark
              </p>

              <p className="text-xl font-bold">
                {passMark}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center gap-3 p-5">
            <Clock className="h-6 w-6 text-blue-600" />

            <div>
              <p className="text-sm text-muted-foreground">
                Time Limit
              </p>

              <p className="text-xl font-bold">
                {quiz?.TimeLimitMinutes
                  ? `${quiz.TimeLimitMinutes} minutes`
                  : "No time limit"}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">
              Started At
            </p>

            <p className="mt-2 font-semibold">
              {formatDate(attempt.StartedAt)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-sm text-muted-foreground">
              Submitted At
            </p>

            <p className="mt-2 font-semibold">
              {formatDate(attempt.SubmittedAt)}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button variant="outline" asChild>
          <Link
            to={`/student/quizzes/${attempt.QuizID}/history`}
          >
            View All Attempts
          </Link>
        </Button>

        <Button asChild>
          <Link to={`/student/quizzes/${attempt.QuizID}`}>
            Take Quiz Again
          </Link>
        </Button>

        <Button variant="ghost" asChild>
          <Link to="/student">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
