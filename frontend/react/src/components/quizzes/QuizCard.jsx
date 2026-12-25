
import { Clock3, FileQuestion, Trophy, Play } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";

export default function QuizCard({
  quiz = {},
  onStart,
  isStarting = false,
}) {
  const quizId = quiz.QuizID;
  const title = quiz.Title || "Untitled Quiz";

  const questionCount = Number(quiz.QuestionCount) || 0;
  const totalPoints = Number(quiz.TotalPoints) || 0;
  const passMark = Number(quiz.PassMark) || 0;

  const timeLimit =
    quiz.TimeLimitMinutes === null ||
    quiz.TimeLimitMinutes === undefined
      ? null
      : Number(quiz.TimeLimitMinutes);

  return (
    <Card className="flex h-full flex-col transition-shadow hover:shadow-md">
      <CardHeader>
        <div className="mb-2 flex items-center justify-between">
          <div className="rounded-lg bg-primary/10 p-3">
            <FileQuestion className="h-6 w-6 text-primary" />
          </div>

          <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {questionCount}{" "}
            {questionCount === 1 ? "Question" : "Questions"}
          </span>
        </div>

        <CardTitle className="line-clamp-2">
          {title}
        </CardTitle>

        <CardDescription>
          Test your understanding of this course.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <Trophy className="h-4 w-4" />
            Total points
          </span>

          <span className="font-semibold">
            {totalPoints}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Passing mark
          </span>

          <span className="font-semibold">
            {passMark}%
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 text-muted-foreground">
            <Clock3 className="h-4 w-4" />
            Time limit
          </span>

          <span className="font-semibold">
            {timeLimit === null || !Number.isFinite(timeLimit)
              ? "No time limit"
              : `${timeLimit} minutes`}
          </span>
        </div>
      </CardContent>

      <CardFooter>
        <Button
          type="button"
          className="w-full"
          onClick={() => onStart?.(quiz)}
          disabled={!quizId || isStarting}
        >
          <Play className="mr-2 h-4 w-4" />

          {isStarting ? "Starting..." : "Start Quiz"}
        </Button>
      </CardFooter>
    </Card>
  );
}
