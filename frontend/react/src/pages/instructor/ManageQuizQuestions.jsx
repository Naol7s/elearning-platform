
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Plus,
  Edit,
  Trash2,
  Save,
  X,
  RefreshCw,
  FileQuestion,
  CheckCircle,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const EMPTY_QUESTION = {
  QuestionText: "",
  QuestionType: "MultipleChoice",
  Points: "1",
  CorrectAnswer: "",
};

function authHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || data.error || `Request failed (${response.status})`
    );
  }

  return data;
}

export default function ManageQuizQuestions() {
  const { quizId } = useParams();

  const [quiz, setQuiz] = useState(null);
  const [questions, setQuestions] = useState([]);

  const [form, setForm] = useState(EMPTY_QUESTION);
  const [options, setOptions] = useState([
    { OptionText: "", IsCorrect: true },
    { OptionText: "", IsCorrect: false },
  ]);

  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(`/quizzes/${quizId}`);

      setQuiz(data.quiz);
      setQuestions(data.quiz.questions || []);
    } catch (err) {
      setError(err.message || "Failed to load quiz questions.");
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function resetForm() {
    setForm(EMPTY_QUESTION);
    setOptions([
      { OptionText: "", IsCorrect: true },
      { OptionText: "", IsCorrect: false },
    ]);
    setEditingId(null);
    setShowForm(false);
  }

  function openCreateForm() {
    resetForm();
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(question) {
    setEditingId(question.QuestionID);

    setForm({
      QuestionText: question.QuestionText || "",
      QuestionType: question.QuestionType || "MultipleChoice",
      Points: String(question.Points || 1),
      CorrectAnswer: question.CorrectAnswer || "",
    });

    setOptions(
      question.options?.length
        ? question.options.map((option) => ({
            OptionText: option.OptionText || "",
            IsCorrect: Boolean(option.IsCorrect),
            OptionID: option.OptionID,
          }))
        : [
            { OptionText: "", IsCorrect: true },
            { OptionText: "", IsCorrect: false },
          ]
    );

    setError("");
    setMessage("");
    setShowForm(true);
  }

  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function handleOptionChange(index, field, value) {
    setOptions((previous) =>
      previous.map((option, i) => {
        if (i !== index) return option;

        return {
          ...option,
          [field]: value,
        };
      })
    );
  }

  function addOption() {
    setOptions((previous) => [
      ...previous,
      { OptionText: "", IsCorrect: false },
    ]);
  }

  function removeOption(index) {
    setOptions((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  function selectCorrectOption(index) {
    setOptions((previous) =>
      previous.map((option, i) => ({
        ...option,
        IsCorrect: i === index,
      }))
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    const questionText = form.QuestionText.trim();
    const points = Number(form.Points);

    if (!questionText) {
      setError("Question text is required.");
      return;
    }

    if (!Number.isInteger(points) || points <= 0) {
      setError("Points must be a positive whole number.");
      return;
    }

    if (
      form.QuestionType === "TrueFalse" &&
      !["true", "false"].includes(
        form.CorrectAnswer.trim().toLowerCase()
      )
    ) {
      setError("Select True or False as the correct answer.");
      return;
    }

    if (
      form.QuestionType === "ShortAnswer" &&
      !form.CorrectAnswer.trim()
    ) {
      setError("Enter the correct short answer.");
      return;
    }

    let payload = {
      QuestionText: questionText,
      QuestionType: form.QuestionType,
      Points: points,
      CorrectAnswer:
        form.QuestionType === "MultipleChoice"
          ? null
          : form.CorrectAnswer.trim(),
    };

    if (form.QuestionType === "MultipleChoice") {
      const validOptions = options.filter(
        (option) => option.OptionText.trim()
      );

      if (validOptions.length < 2) {
        setError("Multiple choice questions need at least two options.");
        return;
      }

      if (validOptions.filter((option) => option.IsCorrect).length !== 1) {
        setError("Select exactly one correct option.");
        return;
      }

      payload.options = validOptions.map((option) => ({
        OptionText: option.OptionText.trim(),
        IsCorrect: option.IsCorrect,
      }));
    }

    setSaving(true);

    try {
      if (editingId) {
        // Update the question itself.
        await apiRequest(`/quizzes/questions/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({
            QuestionText: payload.QuestionText,
            QuestionType: payload.QuestionType,
            Points: payload.Points,
            CorrectAnswer: payload.CorrectAnswer,
          }),
        });

        // Options are managed separately by the backend.
        if (form.QuestionType === "MultipleChoice") {
          const existingOptions = options.filter(
            (option) => option.OptionID
          );
          const newOptions = options.filter(
            (option) => !option.OptionID && option.OptionText.trim()
          );

          for (const option of existingOptions) {
            if (!option.OptionText.trim()) {
              await apiRequest(
                `/quizzes/options/${option.OptionID}`,
                { method: "DELETE" }
              );
            } else {
              await apiRequest(
                `/quizzes/options/${option.OptionID}`,
                {
                  method: "PUT",
                  body: JSON.stringify({
                    OptionText: option.OptionText.trim(),
                    IsCorrect: option.IsCorrect,
                  }),
                }
              );
            }
          }

          for (const option of newOptions) {
            await apiRequest(
              `/quizzes/questions/${editingId}/options`,
              {
                method: "POST",
                body: JSON.stringify({
                  OptionText: option.OptionText.trim(),
                  IsCorrect: option.IsCorrect,
                }),
              }
            );
          }
        }

        setMessage("Question updated successfully.");
      } else {
        await apiRequest(`/quizzes/${quizId}/questions`, {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setMessage("Question created successfully.");
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to save question.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(question) {
    if (
      !window.confirm(
        `Delete this question: "${question.QuestionText}"?`
      )
    ) {
      return;
    }

    setError("");
    setMessage("");
    setDeletingId(question.QuestionID);

    try {
      await apiRequest(
        `/quizzes/questions/${question.QuestionID}`,
        { method: "DELETE" }
      );

      setMessage("Question deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete question.");
    } finally {
      setDeletingId(null);
    }
  }

  const questionTypeLabel = (type) => {
    if (type === "MultipleChoice") return "Multiple Choice";
    if (type === "TrueFalse") return "True / False";
    if (type === "ShortAnswer") return "Short Answer";
    return type;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            to={`/instructor/courses/${quiz?.CourseID || ""}/quizzes`}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Quiz Management
          </Link>

          <h1 className="text-2xl font-bold tracking-tight">
            Manage Quiz Questions
          </h1>

          <p className="text-sm text-muted-foreground">
            {quiz?.Title || `Quiz #${quizId}`}
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>

          <Button onClick={openCreateForm}>
            <Plus className="mr-2 h-4 w-4" />
            Add Question
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-md border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {showForm && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>
                {editingId ? "Edit Question" : "Create Question"}
              </CardTitle>
              <CardDescription>
                Configure the question and its answer.
              </CardDescription>
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={resetForm}
              disabled={saving}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Question
                </label>
                <textarea
                  name="QuestionText"
                  value={form.QuestionText}
                  onChange={handleFormChange}
                  rows={3}
                  required
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                  placeholder="Enter your question..."
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Question Type
                  </label>
                  <select
                    name="QuestionType"
                    value={form.QuestionType}
                    onChange={handleFormChange}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                    disabled={Boolean(editingId)}
                  >
                    <option value="MultipleChoice">Multiple Choice</option>
                    <option value="TrueFalse">True / False</option>
                    <option value="ShortAnswer">Short Answer</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Points
                  </label>
                  <Input
                    type="number"
                    name="Points"
                    min="1"
                    step="1"
                    value={form.Points}
                    onChange={handleFormChange}
                    required
                  />
                </div>
              </div>

              {form.QuestionType === "MultipleChoice" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-sm font-medium">
                      Answer Options
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addOption}
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Add Option
                    </Button>
                  </div>

                  {options.map((option, index) => (
                    <div
                      key={option.OptionID || `new-${index}`}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <Input
                        value={option.OptionText}
                        onChange={(event) =>
                          handleOptionChange(
                            index,
                            "OptionText",
                            event.target.value
                          )
                        }
                        placeholder={`Option ${index + 1}`}
                        className="min-w-[180px] flex-1"
                      />

                      <Button
                        type="button"
                        size="sm"
                        variant={option.IsCorrect ? "default" : "outline"}
                        onClick={() => selectCorrectOption(index)}
                      >
                        <CheckCircle className="mr-1 h-4 w-4" />
                        {option.IsCorrect ? "Correct" : "Mark Correct"}
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => removeOption(index)}
                        disabled={options.length <= 2}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {form.QuestionType === "TrueFalse" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Correct Answer
                  </label>
                  <select
                    name="CorrectAnswer"
                    value={form.CorrectAnswer}
                    onChange={handleFormChange}
                    className="w-full rounded-md border bg-background px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Select the correct answer</option>
                    <option value="true">True</option>
                    <option value="false">False</option>
                  </select>
                </div>
              )}

              {form.QuestionType === "ShortAnswer" && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Correct Answer
                  </label>
                  <Input
                    name="CorrectAnswer"
                    value={form.CorrectAnswer}
                    onChange={handleFormChange}
                    placeholder="Enter the expected answer"
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Answers are checked using trimmed, case-insensitive exact matching.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving}>
                  <Save className="mr-2 h-4 w-4" />
                  {saving ? "Saving..." : editingId ? "Update Question" : "Create Question"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            Loading questions...
          </CardContent>
        </Card>
      ) : questions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileQuestion className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
            <h3 className="font-semibold">No questions yet</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Add questions to make this quiz ready for students.
            </p>
            <Button className="mt-4" onClick={openCreateForm}>
              <Plus className="mr-2 h-4 w-4" />
              Add First Question
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {questions.map((question, index) => (
            <Card key={question.QuestionID}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-2">
                    <Badge variant="outline">
                      Question {index + 1}
                    </Badge>
                    <CardTitle className="text-base">
                      {question.QuestionText}
                    </CardTitle>
                    <CardDescription>
                      {questionTypeLabel(question.QuestionType)} ·{" "}
                      {question.Points} point(s)
                    </CardDescription>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openEditForm(question)}
                    >
                      <Edit className="mr-1 h-4 w-4" />
                      Edit
                    </Button>

                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleDelete(question)}
                      disabled={deletingId === question.QuestionID}
                    >
                      <Trash2 className="mr-1 h-4 w-4" />
                      {deletingId === question.QuestionID
                        ? "Deleting..."
                        : "Delete"}
                    </Button>
                  </div>
                </div>
              </CardHeader>

              <CardContent>
                {question.QuestionType === "MultipleChoice" && (
                  <div className="space-y-2">
                    {(question.options || []).map((option) => (
                      <div
                        key={option.OptionID}
                        className="flex items-center gap-2 rounded-md border p-3 text-sm"
                      >
                        {option.IsCorrect ? (
                          <CheckCircle className="h-4 w-4 text-green-600" />
                        ) : (
                          <span className="h-4 w-4 rounded-full border" />
                        )}
                        <span>{option.OptionText}</span>
                        {option.IsCorrect && (
                          <Badge className="ml-auto">Correct</Badge>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {question.QuestionType !== "MultipleChoice" && (
                  <p className="text-sm text-muted-foreground">
                    Correct answer:{" "}
                    <strong>
                      {question.CorrectAnswer || "Not available"}
                    </strong>
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
