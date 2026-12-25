
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Edit,
  FileQuestion,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  X,
  ListChecks,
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

const INITIAL_FORM = {
  Title: "",
  PassMark: "50",
  TimeLimitMinutes: "",
};

function getAuthHeaders() {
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
      ...getAuthHeaders(),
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

export default function ManageQuizzes() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);

  const [form, setForm] = useState(INITIAL_FORM);
  const [editingQuizId, setEditingQuizId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingQuizId, setDeletingQuizId] = useState(null);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError("");

    try {
      const [courseData, quizData] = await Promise.all([
        apiRequest(`/courses/${courseId}`),
        apiRequest(`/courses/${courseId}/quizzes`),
      ]);

      setCourse(courseData.course);
      setQuizzes(quizData.quizzes || []);
    } catch (err) {
      setError(err.message || "Failed to load quizzes.");
    } finally {
      setIsLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function openCreateForm() {
    setEditingQuizId(null);
    setForm(INITIAL_FORM);
    setError("");
    setMessage("");
    setShowForm(true);
  }

  function openEditForm(quiz) {
    setEditingQuizId(quiz.QuizID);

    setForm({
      Title: quiz.Title || "",
      PassMark: String(quiz.PassMark ?? 50),
      TimeLimitMinutes:
        quiz.TimeLimitMinutes === null ||
        quiz.TimeLimitMinutes === undefined
          ? ""
          : String(quiz.TimeLimitMinutes),
    });

    setError("");
    setMessage("");
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingQuizId(null);
    setForm(INITIAL_FORM);
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    const title = form.Title.trim();
    const passMark = Number(form.PassMark);

    if (!title) {
      setError("Quiz title is required.");
      return;
    }

    if (
      !Number.isInteger(passMark) ||
      passMark < 0 ||
      passMark > 100
    ) {
      setError("Pass mark must be a whole number between 0 and 100.");
      return;
    }

    let timeLimit = null;

    if (form.TimeLimitMinutes.trim() !== "") {
      timeLimit = Number(form.TimeLimitMinutes);

      if (!Number.isInteger(timeLimit) || timeLimit <= 0) {
        setError("Time limit must be a positive whole number.");
        return;
      }
    }

    const payload = {
      Title: title,
      PassMark: passMark,
      TimeLimitMinutes: timeLimit,
    };

    setIsSaving(true);

    try {
      if (editingQuizId) {
        await apiRequest(`/quizzes/${editingQuizId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });

        setMessage("Quiz updated successfully.");
      } else {
        await apiRequest(`/courses/${courseId}/quizzes`, {
          method: "POST",
          body: JSON.stringify(payload),
        });

        setMessage("Quiz created successfully.");
      }

      closeForm();
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to save quiz.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(quiz) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${quiz.Title}"?`
    );

    if (!confirmed) return;

    setError("");
    setMessage("");
    setDeletingQuizId(quiz.QuizID);

    try {
      await apiRequest(`/quizzes/${quiz.QuizID}`, {
        method: "DELETE",
      });

      setMessage("Quiz deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Failed to delete quiz.");
    } finally {
      setDeletingQuizId(null);
    }
  }

  function openQuestionManagement(quizId) {
    navigate(`/instructor/quizzes/${quizId}/questions`);
  }

  const totalQuestions = quizzes.reduce(
    (total, quiz) => total + Number(quiz.QuestionCount || 0),
    0
  );

  const timedQuizzes = quizzes.filter(
    (quiz) => Number(quiz.TimeLimitMinutes) > 0
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/instructor/my-courses"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to My Courses
          </Link>

          <h1 className="text-2xl font-bold tracking-tight">
            Quiz Management
          </h1>

          <p className="text-sm text-muted-foreground">
            Create and manage assessments for your course.
          </p>

          {course && (
            <Badge variant="outline">
              <BookOpen className="mr-1 h-3 w-3" />
              {course.Title}
            </Badge>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={loadData}
            disabled={isLoading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                isLoading ? "animate-spin" : ""
              }`}
            />
            Refresh
          </Button>

          <Button onClick={openCreateForm}>
            <Plus className="mr-2 h-4 w-4" />
            Create Quiz
          </Button>
        </div>
      </div>

      {/* Feedback */}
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

      {/* Quiz Form */}
      {showForm && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>
                {editingQuizId ? "Edit Quiz" : "Create New Quiz"}
              </CardTitle>

              <CardDescription>
                Enter the quiz information below.
              </CardDescription>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={closeForm}
              disabled={isSaving}
            >
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Quiz Title
                </label>

                <Input
                  name="Title"
                  value={form.Title}
                  onChange={handleChange}
                  placeholder="Example: JavaScript Fundamentals Quiz"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Pass Mark (%)
                  </label>

                  <Input
                    name="PassMark"
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={form.PassMark}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">
                    Time Limit (Minutes)
                  </label>

                  <Input
                    name="TimeLimitMinutes"
                    type="number"
                    min="1"
                    step="1"
                    value={form.TimeLimitMinutes}
                    onChange={handleChange}
                    placeholder="Leave empty for no time limit"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isSaving}>
                  <Save className="mr-2 h-4 w-4" />
                  {isSaving
                    ? "Saving..."
                    : editingQuizId
                      ? "Update Quiz"
                      : "Create Quiz"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                  disabled={isSaving}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Statistics */}
      {!isLoading && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <FileQuestion className="h-8 w-8 text-emerald-600" />
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Quizzes
                </p>
                <p className="text-2xl font-bold">{quizzes.length}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <BookOpen className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Questions
                </p>
                <p className="text-2xl font-bold">{totalQuestions}</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3 pt-6">
              <Clock className="h-8 w-8 text-amber-600" />
              <div>
                <p className="text-sm text-muted-foreground">
                  Timed Quizzes
                </p>
                <p className="text-2xl font-bold">{timedQuizzes}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Quiz List */}
      {isLoading ? (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            Loading quizzes...
          </CardContent>
        </Card>
      ) : quizzes.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileQuestion className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />

            <h3 className="font-semibold">
              No quizzes created yet
            </h3>

            <p className="mt-1 text-sm text-muted-foreground">
              Create your first quiz for this course.
            </p>

            <Button className="mt-4" onClick={openCreateForm}>
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Quiz
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quizzes.map((quiz) => (
            <Card key={quiz.QuizID}>
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-lg">
                      {quiz.Title}
                    </CardTitle>

                    <CardDescription className="mt-1">
                      Quiz #{quiz.QuizID}
                    </CardDescription>
                  </div>

                  <Badge variant="outline">
                    {quiz.PassMark}% Pass Mark
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      Questions
                    </p>
                    <p className="text-lg font-semibold">
                      {quiz.QuestionCount}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Total Points
                    </p>
                    <p className="text-lg font-semibold">
                      {quiz.TotalPoints}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground">
                      Time Limit
                    </p>
                    <p className="text-lg font-semibold">
                      {quiz.TimeLimitMinutes
                        ? `${quiz.TimeLimitMinutes} min`
                        : "None"}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 border-t pt-4">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEditForm(quiz)}
                  >
                    <Edit className="mr-1 h-3.5 w-3.5" />
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    onClick={() =>
                      openQuestionManagement(quiz.QuizID)
                    }
                  >
                    <ListChecks className="mr-1 h-3.5 w-3.5" />
                    Manage Questions
                  </Button>

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDelete(quiz)}
                    disabled={deletingQuizId === quiz.QuizID}
                  >
                    <Trash2 className="mr-1 h-3.5 w-3.5" />
                    {deletingQuizId === quiz.QuizID
                      ? "Deleting..."
                      : "Delete"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
