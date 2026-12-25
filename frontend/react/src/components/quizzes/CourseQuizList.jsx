
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ClipboardList,
  Clock,
  PlayCircle,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function formatDuration(minutes) {
  if (!minutes) return "No time limit";
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
}

export default function CourseQuizList({ courseId }) {
  const navigate = useNavigate();

  const [quizzes, setQuizzes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadQuizzes = useCallback(async () => {
    if (!courseId) {
      setError("Course ID is missing.");
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/courses/${courseId}/quizzes`,
        {
          method: "GET",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to load course quizzes.");
      }

      setQuizzes(Array.isArray(data.quizzes) ? data.quizzes : []);
    } catch (err) {
      setError(err.message || "Something went wrong while loading quizzes.");
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  function handleStartQuiz(quizId) {
    navigate(`/student/quizzes/${quizId}`);
  }

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardList className="h-5 w-5" />
            Course Quizzes
          </CardTitle>
          <CardDescription>Loading available quizzes...</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-20 animate-pulse rounded-md bg-muted"
            />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-emerald-600" />
              Course Quizzes
            </CardTitle>
            <CardDescription>
              Test your knowledge and evaluate your understanding.
            </CardDescription>
          </div>

          <Badge variant="secondary">
            {quizzes.length} {quizzes.length === 1 ? "Quiz" : "Quizzes"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        {error ? (
          <div className="space-y-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={loadQuizzes}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="py-8 text-center">
            <ClipboardList className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <h3 className="font-semibold">No quizzes available</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Your instructor has not added any quizzes to this course yet.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {quizzes.map((quiz) => (
              <div
                key={quiz.QuizID}
                className="flex flex-col gap-4 rounded-lg border p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-2">
                  <h3 className="font-semibold">
                    {quiz.Title || "Untitled Quiz"}
                  </h3>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <ClipboardList className="h-3.5 w-3.5" />
                      {quiz.QuestionCount ?? 0} Questions
                    </span>

                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(quiz.TimeLimitMinutes)}
                    </span>

                    <span>
                      Pass mark: {quiz.PassMark ?? 50}%
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => handleStartQuiz(quiz.QuizID)}
                  >
                    <PlayCircle className="mr-2 h-4 w-4" />
                    Start Quiz
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
