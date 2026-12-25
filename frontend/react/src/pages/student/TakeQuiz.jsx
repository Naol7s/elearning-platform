
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, Clock } from "lucide-react";

import QuizPlayer from "../../components/quizzes/QuizPlayer";
import QuizResult from "../../components/quizzes/QuizResult";

import { Button } from "../../components/ui/button";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

async function fetchAPI(url, token, options = {}) {
  const response = await fetch(`${API_BASE_URL}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    const error = new Error(
      data.message || "Something went wrong."
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

function calculateSecondsLeft(startedAt, timeLimitMinutes) {
  if (
    timeLimitMinutes === null ||
    timeLimitMinutes === undefined
  ) {
    return null;
  }

  const startTime = new Date(startedAt).getTime();
  const duration = Number(timeLimitMinutes) * 60;

  if (
    !Number.isFinite(startTime) ||
    !Number.isFinite(duration) ||
    duration <= 0
  ) {
    return null;
  }

  const elapsed = Math.floor(
    (Date.now() - startTime) / 1000
  );

  return Math.max(0, duration - elapsed);
}

function getDraftKey(attemptId) {
  return `syntaxcraft_quiz_answers_${attemptId}`;
}

function readSavedAnswers(attemptId) {
  try {
    const saved = localStorage.getItem(getDraftKey(attemptId));

    if (!saved) return {};

    const parsed = JSON.parse(saved);

    return parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function formatAnswers(answers) {
  return Object.values(answers).map((answer) => ({
    QuestionID: Number(answer.QuestionID),
    ...(answer.SelectedOptionID !== null &&
    answer.SelectedOptionID !== undefined
      ? {
          SelectedOptionID: Number(answer.SelectedOptionID),
        }
      : {
          AnswerText: answer.AnswerText ?? "",
        }),
  }));
}

export default function TakeQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();

  const [quiz, setQuiz] = useState(null);
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [secondsLeft, setSecondsLeft] = useState(null);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const [submissionResult, setSubmissionResult] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");

  const submissionLock = useRef(false);
  const answersRef = useRef({});

  const updateAnswers = useCallback((nextAnswers) => {
    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);
  }, []);

  const loadQuiz = useCallback(async () => {
    const token = localStorage.getItem("syntaxcraft_token");

    setIsLoading(true);
    setLoadError("");
    setSubmitError("");

    setQuiz(null);
    setAttempt(null);
    updateAnswers({});
    setSecondsLeft(null);

    setIsSubmitted(false);
    setSubmissionResult(null);
    submissionLock.current = false;

    if (!token) {
      setLoadError("Please log in to take this quiz.");
      setIsLoading(false);
      return;
    }

    try {
      const quizData = await fetchAPI(
        `/quizzes/${quizId}`,
        token
      );

      const fetchedQuiz = quizData.quiz;

      if (
        !fetchedQuiz ||
        !Array.isArray(fetchedQuiz.questions) ||
        fetchedQuiz.questions.length === 0
      ) {
        throw new Error(
          "This quiz does not have any questions yet."
        );
      }

      const attemptData = await fetchAPI(
        `/quizzes/${quizId}/attempts/start`,
        token,
        { method: "POST" }
      );

      const currentAttempt = attemptData.attempt;

      if (!currentAttempt?.AttemptID) {
        throw new Error("Unable to start your quiz attempt.");
      }

      const remaining = calculateSecondsLeft(
        currentAttempt.StartedAt,
        currentAttempt.TimeLimitMinutes ??
          fetchedQuiz.TimeLimitMinutes
      );

      setQuiz(fetchedQuiz);
      setAttempt(currentAttempt);
      setSecondsLeft(remaining);

      const restoredAnswers = readSavedAnswers(
        currentAttempt.AttemptID
      );

      updateAnswers(restoredAnswers);

      if (remaining === 0) {
        setSubmitError(
          "This attempt has expired. The server does not accept submissions after the deadline. Please check your attempt history."
        );
      }
    } catch (error) {
      setLoadError(
        error.message || "Unable to load the quiz."
      );
    } finally {
      setIsLoading(false);
    }
  }, [quizId, updateAnswers]);

  useEffect(() => {
    loadQuiz();
  }, [loadQuiz]);

  const handleAnswerChange = useCallback(
    (answer) => {
      if (
        isSubmitted ||
        isSubmitting ||
        !attempt ||
        !answer?.QuestionID
      ) {
        return;
      }

      const updatedAnswers = {
        ...answersRef.current,
        [answer.QuestionID]: answer,
      };

      updateAnswers(updatedAnswers);

      try {
        localStorage.setItem(
          getDraftKey(attempt.AttemptID),
          JSON.stringify(updatedAnswers)
        );
      } catch {
        setSubmitError(
          "Your browser could not save your answers. Avoid refreshing this page."
        );
      }
    },
    [attempt, isSubmitted, isSubmitting, updateAnswers]
  );

  const handleSubmitQuiz = useCallback(
    async () => {
      if (
        !quiz ||
        !attempt ||
        isSubmitted ||
        submissionLock.current
      ) {
        return;
      }

      if (secondsLeft === 0) {
        setSubmitError(
          "Your time has expired. The backend does not accept late submissions."
        );
        return;
      }

      const token = localStorage.getItem("syntaxcraft_token");

      if (!token) {
        setSubmitError("Your session has expired. Please log in again.");
        return;
      }

      submissionLock.current = true;
      setIsSubmitting(true);
      setSubmitError("");

      try {
        const result = await fetchAPI(
          `/quizzes/${quizId}/attempts`,
          token,
          {
            method: "POST",
            body: JSON.stringify({
              AttemptID: attempt.AttemptID,
              answers: formatAnswers(answersRef.current),
            }),
          }
        );

        if (!result.attempt) {
          throw new Error(
            "The backend did not return the quiz result."
          );
        }

        setSubmissionResult(result.attempt);
        setIsSubmitted(true);
        setSecondsLeft(null);

        localStorage.removeItem(
          getDraftKey(attempt.AttemptID)
        );
      } catch (error) {
        setSubmitError(
          error.message || "Unable to submit your quiz."
        );

        submissionLock.current = false;
      } finally {
        setIsSubmitting(false);
      }
    },
    [quiz, attempt, quizId, isSubmitted, secondsLeft]
  );

  useEffect(() => {
    if (
      isLoading ||
      isSubmitted ||
      isSubmitting ||
      secondsLeft === null
    ) {
      return;
    }

    if (secondsLeft <= 0) {
      setSubmitError(
        "Time is up. Your backend does not accept submissions after the deadline. Check your attempt history for the attempt status."
      );
      return;
    }

    const timerId = window.setInterval(() => {
      setSecondsLeft((previous) =>
        previous === null
          ? null
          : Math.max(0, previous - 1)
      );
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [
    secondsLeft,
    isLoading,
    isSubmitted,
    isSubmitting,
  ]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-8">
        <div className="h-8 w-56 animate-pulse rounded bg-muted" />

        <Card>
          <CardHeader>
            <div className="h-6 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
          </CardHeader>

          <div className="space-y-3 p-6">
            <div className="h-12 animate-pulse rounded bg-muted" />
            <div className="h-12 animate-pulse rounded bg-muted" />
            <div className="h-12 animate-pulse rounded bg-muted" />
          </div>
        </Card>
      </div>
    );
  }

  if (loadError || !quiz || !attempt) {
    return (
      <Card className="mx-auto max-w-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="h-5 w-5" />
            Quiz Unavailable
          </CardTitle>

          <CardDescription>
            {loadError || "Unable to load this quiz."}
          </CardDescription>
        </CardHeader>

        <CardFooter className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => navigate("/student")}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Student Dashboard
          </Button>

          <Button onClick={loadQuiz}>
            Try Again
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (isSubmitted && submissionResult) {
    return (
      <QuizResult
        quizTitle={quiz.Title}
        attempt={submissionResult}
        passMark={quiz.PassMark}
        onRetake={loadQuiz}
        onDashboard={() => navigate("/student")}
      />
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5 py-6">
      <Link
        to="/student"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Student Dashboard
      </Link>

      {submitError && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          {submitError}
        </div>
      )}

      {secondsLeft !== null && (
        <div className="flex items-center justify-between rounded-lg border p-3">
          <span className="flex items-center gap-2 text-sm font-medium">
            <Clock className="h-4 w-4" />
            Time remaining
          </span>

          <span
            className={`font-mono font-semibold ${
              secondsLeft <= 60
                ? "text-destructive"
                : "text-foreground"
            }`}
          >
            {Math.floor(secondsLeft / 60)
              .toString()
              .padStart(2, "0")}
            :
            {(secondsLeft % 60).toString().padStart(2, "0")}
          </span>
        </div>
      )}

      <QuizPlayer
        questions={quiz.questions}
        answers={answers}
        onAnswerChange={handleAnswerChange}
        onSubmit={handleSubmitQuiz}
        secondsLeft={secondsLeft}
        isSubmitting={isSubmitting}
        quizTitle={quiz.Title}
      />
    </div>
  );
}
