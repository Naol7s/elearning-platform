
import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  HelpCircle,
  Send,
} from "lucide-react";

import QuizQuestion from "./QuizQuestion";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function formatSeconds(totalSeconds) {
  const safe = Math.max(0, Number(totalSeconds) || 0);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function QuizPlayer({
  questions = [],
  answers = {},
  onAnswerChange = () => {},
  onSubmit = () => {},
  secondsLeft = null,
  isSubmitting = false,
  quizTitle = "Quiz",
}) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const validQuestions = Array.isArray(questions)
    ? questions
    : [];

  const activeQuestion = validQuestions[currentIndex];

  const answeredCount = useMemo(() => {
    return validQuestions.filter((question) => {
      const answer = answers[question.QuestionID];

      if (!answer) return false;

      if (answer.SelectedOptionID !== null &&
          answer.SelectedOptionID !== undefined) {
        return true;
      }

      return Boolean(answer.AnswerText?.trim());
    }).length;
  }, [validQuestions, answers]);

  const handleAnswerChange = (answer) => {
    onAnswerChange(answer);
  };

  const goToPrevious = () => {
    setCurrentIndex((previous) => Math.max(0, previous - 1));
  };

  const goToNext = () => {
    setCurrentIndex((previous) =>
      Math.min(validQuestions.length - 1, previous + 1)
    );
  };

  if (validQuestions.length === 0) {
    return (
      <div className="rounded-lg border p-8 text-center">
        <HelpCircle className="mx-auto mb-3 h-8 w-8 text-muted-foreground" />
        <p className="font-medium">No questions available.</p>
      </div>
    );
  }

  const selectedAnswer = answers[activeQuestion.QuestionID] || null;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Quiz Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {quizTitle}
          </h1>

          <p className="text-sm text-muted-foreground">
            Answer each question carefully.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary">
            {answeredCount}/{validQuestions.length} Answered
          </Badge>

          {secondsLeft !== null && (
            <Badge
              variant={secondsLeft <= 60 ? "destructive" : "outline"}
              className="gap-1 font-mono"
            >
              <Clock className="h-3.5 w-3.5" />
              {formatSeconds(secondsLeft)}
            </Badge>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="flex justify-between text-xs text-muted-foreground">
          <span>Quiz progress</span>
          <span>
            {Math.round(
              (answeredCount / validQuestions.length) * 100
            )}%
          </span>
        </div>

        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{
              width: `${(answeredCount / validQuestions.length) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* Question Palette */}
      <div className="space-y-2">
        <p className="text-sm font-medium">Questions</p>

        <div className="flex flex-wrap gap-2">
          {validQuestions.map((question, index) => {
            const answer = answers[question.QuestionID];

            const hasAnswer = Boolean(
              answer &&
              (
                answer.SelectedOptionID !== null &&
                answer.SelectedOptionID !== undefined ||
                answer.AnswerText?.trim()
              )
            );

            const isCurrent = index === currentIndex;

            return (
              <button
                key={question.QuestionID}
                type="button"
                onClick={() => setCurrentIndex(index)}
                aria-label={`Go to question ${index + 1}`}
                aria-current={isCurrent ? "step" : undefined}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border text-sm font-medium transition ${
                  isCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : hasAnswer
                      ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                      : "border-border hover:bg-muted"
                }`}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* Current Question */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Badge variant="outline">
            Question {currentIndex + 1} of {validQuestions.length}
          </Badge>

          <span className="text-xs text-muted-foreground">
            {activeQuestion.QuestionType}
          </span>
        </div>

        <QuizQuestion
          question={activeQuestion}
          questionNumber={currentIndex + 1}
          selectedAnswer={selectedAnswer}
          onAnswerChange={handleAnswerChange}
          disabled={isSubmitting}
        />
      </div>

      {/* Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={goToPrevious}
          disabled={currentIndex === 0 || isSubmitting}
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Previous
        </Button>

        <div className="flex gap-2">
          {currentIndex < validQuestions.length - 1 ? (
            <Button
              type="button"
              onClick={goToNext}
              disabled={isSubmitting}
            >
              Next
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={onSubmit}
              disabled={isSubmitting}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Send className="mr-2 h-4 w-4" />
              {isSubmitting ? "Submitting..." : "Submit Quiz"}
            </Button>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        You have answered {answeredCount} of {validQuestions.length} questions.
      </p>
    </div>
  );
}
