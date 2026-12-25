
import {
  Award,
  CheckCircle2,
  XCircle,
  RotateCcw,
  LayoutDashboard,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function QuizResult({
  quizTitle = "Quiz Results",
  attempt = {},
  passMark = 50,
  onRetake,
  onDashboard,
}) {
  const score = Number(attempt.Score) || 0;
  const earnedPoints = Number(attempt.EarnedPoints) || 0;
  const totalPoints = Number(attempt.TotalPoints) || 0;

  const passed =
    attempt.IsPassed === true ||
    attempt.IsPassed === 1 ||
    attempt.IsPassed === "1";

  const requiredMark = Number(passMark) || 0;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card className="overflow-hidden">
        <div
          className={`h-2 ${
            passed ? "bg-emerald-500" : "bg-amber-500"
          }`}
        />

        <CardHeader className="items-center text-center">
          <div
            className={`mb-3 rounded-full p-4 ${
              passed
                ? "bg-emerald-500/10"
                : "bg-amber-500/10"
            }`}
          >
            {passed ? (
              <Award className="h-12 w-12 text-emerald-600" />
            ) : (
              <XCircle className="h-12 w-12 text-amber-600" />
            )}
          </div>

          <Badge
            variant={passed ? "default" : "secondary"}
            className={
              passed
                ? "bg-emerald-600 text-white"
                : "bg-amber-600 text-white"
            }
          >
            {passed ? "Quiz Passed" : "Quiz Not Passed"}
          </Badge>

          <CardTitle className="mt-3 text-2xl">
            {passed ? "Congratulations!" : "Keep Practicing!"}
          </CardTitle>

          <CardDescription>
            {quizTitle}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Your Score
            </p>

            <p
              className={`text-5xl font-bold ${
                passed ? "text-emerald-600" : "text-amber-600"
              }`}
            >
              {score.toFixed(1)}%
            </p>

            <p className="mt-2 text-sm text-muted-foreground">
              Required passing mark: {requiredMark}%
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border p-4 text-center">
              <CheckCircle2 className="mx-auto mb-2 h-5 w-5 text-emerald-600" />

              <p className="text-xl font-bold">
                {earnedPoints}
              </p>

              <p className="text-xs text-muted-foreground">
                Points Earned
              </p>
            </div>

            <div className="rounded-lg border p-4 text-center">
              <Award className="mx-auto mb-2 h-5 w-5 text-primary" />

              <p className="text-xl font-bold">
                {totalPoints}
              </p>

              <p className="text-xs text-muted-foreground">
                Total Points
              </p>
            </div>
          </div>

          {attempt.SubmittedAt && (
            <div className="text-center text-sm text-muted-foreground">
              Submitted:{" "}
              {new Date(attempt.SubmittedAt).toLocaleString()}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex flex-col gap-3 sm:flex-row">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={onRetake}
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Retake Quiz
          </Button>

          <Button
            type="button"
            className="w-full"
            onClick={onDashboard}
          >
            <LayoutDashboard className="mr-2 h-4 w-4" />
            Student Dashboard
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
