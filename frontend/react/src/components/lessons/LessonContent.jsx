import { useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Check,
  Lightbulb,
} from "lucide-react";

import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";

export default function LessonContent({
  lesson = null,
  isCompleted = false,
  onToggleComplete = () => {},
  onPrevious = null,
  onNext = null,
  onOpenSandbox = null,
}) {
  const [copiedCode, setCopiedCode] = useState(false);

  if (!lesson) {
    return (
      <Card className="shadow-xs">
        <CardContent className="flex min-h-[240px] flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium text-muted-foreground">
            Select a lesson from the syllabus to view its content.
          </p>
        </CardContent>
      </Card>
    );
  }

  const title = lesson.Title ?? lesson.title ?? "Untitled Lesson";
  const summary = lesson.Summary ?? lesson.summary ?? "";
  const duration = lesson.Duration ?? lesson.duration ?? "";
  const lessonType = lesson.Type ?? lesson.type ?? "Lesson";
  const body = lesson.Content ?? lesson.content ?? "";
  const keyTakeaway = lesson.KeyTakeaway ?? lesson.keyTakeaway ?? "";
  const codeSnippet = lesson.CodeSnippet ?? lesson.codeSnippet ?? "";
  const codeLanguage = lesson.Language ?? lesson.language ?? "javascript";

  const paragraphs = Array.isArray(body)
    ? body
    : String(body)
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter(Boolean);

  const handleCopyCode = async () => {
    if (!codeSnippet) return;
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <Card className="overflow-hidden shadow-xs">
      <CardHeader className="border-b bg-muted/20 pb-5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="secondary"
              className="border-emerald-200 bg-emerald-50 text-xs text-emerald-700"
            >
              {lessonType}
            </Badge>
            {isCompleted && (
              <Badge className="bg-emerald-600 text-xs text-white hover:bg-emerald-600">
                <CheckCircle2 className="mr-1 h-3 w-3" />
                Completed
              </Badge>
            )}
          </div>

          {duration && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              {typeof duration === "number" ? `${duration} min` : duration}
            </span>
          )}
        </div>

        <CardTitle className="text-xl font-bold tracking-tight sm:text-2xl">
          {title}
        </CardTitle>

        {summary && (
          <CardDescription className="text-xs leading-relaxed sm:text-sm">
            {summary}
          </CardDescription>
        )}
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {/* Lesson Body Paragraphs */}
        {paragraphs.length > 0 && (
          <div className="space-y-4 text-sm leading-7 text-foreground/90">
            {paragraphs.map((text, index) => (
              <p key={index} className="whitespace-pre-line">
                {text}
              </p>
            ))}
          </div>
        )}

        {/* Key Takeaway / Tip Box */}
        {keyTakeaway && (
          <div className="flex items-start gap-3 rounded-lg border border-amber-200/80 bg-amber-50/70 p-4 text-amber-950">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Key Takeaway
              </p>
              <p className="text-xs leading-relaxed sm:text-sm">
                {keyTakeaway}
              </p>
            </div>
          </div>
        )}

        {/* Reference Code Snippet */}
        {codeSnippet && (
          <div className="overflow-hidden rounded-lg border bg-slate-950 text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                <Code2 className="h-3.5 w-3.5 text-emerald-400" />
                <span className="uppercase">{codeLanguage}</span>
              </div>

              <div className="flex items-center gap-2">
                {onOpenSandbox && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => onOpenSandbox(codeSnippet)}
                    className="h-7 bg-emerald-600 px-2.5 text-xs text-white hover:bg-emerald-700"
                  >
                    Try in Sandbox
                  </Button>
                )}

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleCopyCode}
                  className="h-7 px-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                >
                  {copiedCode ? (
                    <>
                      <Check className="mr-1 h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="mr-1 h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </Button>
              </div>
            </div>

            <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-slate-100 sm:text-[13px]">
              <code>{codeSnippet}</code>
            </pre>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t bg-muted/20 py-4">
        <div className="flex items-center gap-2">
          {onPrevious && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onPrevious}
            >
              <ChevronLeft className="mr-1 h-4 w-4" />
              Previous
            </Button>
          )}

          {onNext && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onNext}
            >
              Next
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          )}
        </div>

        <Button
          type="button"
          size="sm"
          onClick={onToggleComplete}
          variant={isCompleted ? "outline" : "default"}
          className={
            isCompleted
              ? "border-emerald-600 text-emerald-700 hover:bg-emerald-50"
              : "bg-emerald-600 text-white hover:bg-emerald-700"
          }
        >
          <CheckCircle2 className="mr-1.5 h-4 w-4" />
          {isCompleted ? "Completed" : "Mark as Complete"}
        </Button>
      </CardFooter>
    </Card>
  );
}