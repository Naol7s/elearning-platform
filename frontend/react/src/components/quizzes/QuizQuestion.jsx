
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function QuizQuestion({
  question = {},
  questionNumber = 1,
  selectedAnswer = null,
  onAnswerChange = () => {},
  disabled = false,
}) {
  const questionType = question.QuestionType;

  const options = Array.isArray(question.options)
    ? question.options
    : [];

  const isMultipleChoice = questionType === "MultipleChoice";
  const isTrueFalse = questionType === "TrueFalse";
  const isShortAnswer = questionType === "ShortAnswer";

  const handleOptionChange = (value) => {
    if (isTrueFalse) {
      onAnswerChange({
        QuestionID: question.QuestionID,
        SelectedOptionID: null,
        AnswerText: value,
      });
      return;
    }

    onAnswerChange({
      QuestionID: question.QuestionID,
      SelectedOptionID: Number(value),
      AnswerText: null,
    });
  };

  const selectedValue = isTrueFalse
    ? selectedAnswer?.AnswerText || ""
    : selectedAnswer?.SelectedOptionID != null
      ? String(selectedAnswer.SelectedOptionID)
      : "";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-lg">
            Question {questionNumber}
          </CardTitle>

          <span className="rounded-full bg-muted px-3 py-1 text-sm">
            {question.Points ?? 0} points
          </span>
        </div>

        <p className="text-base leading-relaxed text-foreground">
          {question.QuestionText || "Question text unavailable"}
        </p>
      </CardHeader>

      <CardContent>
        {(isMultipleChoice || isTrueFalse) && (
          <RadioGroup
            value={selectedValue}
            onValueChange={handleOptionChange}
            disabled={disabled}
            className="space-y-3"
          >
            {(isMultipleChoice
              ? options
              : [
                  { value: "true", label: "True" },
                  { value: "false", label: "False" },
                ]
            ).map((option) => {
              const value = isTrueFalse
                ? option.value
                : String(option.OptionID);

              const label = isTrueFalse
                ? option.label
                : option.OptionText;

              return (
                <div
                  key={value}
                  className="flex items-center gap-3 rounded-lg border p-3"
                >
                  <RadioGroupItem
                    value={value}
                    id={`question-${question.QuestionID}-option-${value}`}
                  />

                  <Label
                    htmlFor={`question-${question.QuestionID}-option-${value}`}
                    className="flex-1 cursor-pointer font-normal"
                  >
                    {label}
                  </Label>
                </div>
              );
            })}
          </RadioGroup>
        )}

        {isShortAnswer && (
          <Textarea
            value={selectedAnswer?.AnswerText || ""}
            onChange={(event) =>
              onAnswerChange({
                QuestionID: question.QuestionID,
                SelectedOptionID: null,
                AnswerText: event.target.value,
              })
            }
            placeholder="Type your answer here..."
            rows={4}
            disabled={disabled}
          />
        )}

        {!isMultipleChoice && !isTrueFalse && !isShortAnswer && (
          <p className="text-sm text-destructive">
            Unsupported question type: {questionType}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
