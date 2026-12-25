
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Save,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem("syntaxcraft_token");

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

export default function EditCourse() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [course, setCourse] = useState({
    Title: "",
    Description: "",
    CategoryID: "",
    Difficulty: "Beginner",
    EstimatedDuration: "",
    Thumbnail: "",
    Objectives: "",
    IsPublished: false,
    IsFeatured: false,
  });

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [courseData, categoryData] = await Promise.all([
        apiRequest(`/courses/${courseId}`),
        apiRequest("/categories"),
      ]);

      if (!courseData.course) {
        throw new Error("Course information was not returned.");
      }

      const existingCourse = courseData.course;

      setCourse({
        Title: existingCourse.Title || "",
        Description: existingCourse.Description || "",
        CategoryID: existingCourse.CategoryID
          ? String(existingCourse.CategoryID)
          : "",
        Difficulty: existingCourse.Difficulty || "Beginner",
        EstimatedDuration: existingCourse.EstimatedDuration ?? "",
        Thumbnail: existingCourse.Thumbnail || "",
        Objectives: existingCourse.Objectives || "",
        IsPublished: Boolean(existingCourse.IsPublished),
        IsFeatured: Boolean(existingCourse.IsFeatured),
      });

      setCategories(
        Array.isArray(categoryData.categories)
          ? categoryData.categories
          : []
      );
    } catch (err) {
      setError(err.message || "Unable to load course.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setCourse((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setMessage("");

    if (!course.Title.trim() || !course.Description.trim()) {
      setError("Course title and description are required.");
      return;
    }

    if (!course.CategoryID) {
      setError("Please select a course category.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        Title: course.Title.trim(),
        Description: course.Description.trim(),
        CategoryID: Number(course.CategoryID),
        Difficulty: course.Difficulty,
        EstimatedDuration: course.EstimatedDuration,
        Thumbnail: course.Thumbnail.trim() || null,
        Objectives: course.Objectives.trim(),
        IsPublished: course.IsPublished,
        IsFeatured: course.IsFeatured,
      };

      const data = await apiRequest(`/courses/${courseId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      setMessage(data.message || "Course updated successfully.");

      setTimeout(() => {
        navigate("/instructor/courses");
      }, 800);
    } catch (err) {
      setError(err.message || "Unable to update course.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Loading course information...
      </div>
    );
  }

  if (error && !course.Title) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 p-6">
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>

        <Button variant="outline" onClick={loadCourse}>
          Try Again
        </Button>

        <Link
          to="/instructor/courses"
          className="ml-3 text-sm text-emerald-600"
        >
          Back to Courses
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="space-y-2">
        <Link
          to="/instructor/courses"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft size={16} />
          Back to My Courses
        </Link>

        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <BookOpen className="text-emerald-600" />
          Edit Course
        </h1>

        <p className="text-sm text-muted-foreground">
          Update your course information and publishing settings.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Course Information</CardTitle>
            <CardDescription>
              Edit the information displayed to learners.
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium" htmlFor="Title">
                Course Title
              </label>
              <Input
                id="Title"
                name="Title"
                value={course.Title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="CategoryID">
                Category
              </label>

              <select
                id="CategoryID"
                name="CategoryID"
                value={course.CategoryID}
                onChange={handleChange}
                required
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option
                    key={category.CategoryID}
                    value={category.CategoryID}
                  >
                    {category.Name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium" htmlFor="Difficulty">
                Difficulty Level
              </label>

              <select
                id="Difficulty"
                name="Difficulty"
                value={course.Difficulty}
                onChange={handleChange}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label
                className="text-sm font-medium"
                htmlFor="EstimatedDuration"
              >
                Estimated Duration
              </label>

              <Input
                id="EstimatedDuration"
                name="EstimatedDuration"
                value={course.EstimatedDuration}
                onChange={handleChange}
                placeholder="e.g. 6 weeks"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium" htmlFor="Thumbnail">
                Thumbnail Image URL
              </label>

              <Input
                id="Thumbnail"
                name="Thumbnail"
                type="url"
                value={course.Thumbnail}
                onChange={handleChange}
                placeholder="https://example.com/course-image.png"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium" htmlFor="Description">
                Course Description
              </label>

              <textarea
                id="Description"
                name="Description"
                rows={5}
                value={course.Description}
                onChange={handleChange}
                required
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-2 sm:col-span-2">
              <label className="text-sm font-medium" htmlFor="Objectives">
                Learning Objectives
              </label>

              <textarea
                id="Objectives"
                name="Objectives"
                rows={4}
                value={course.Objectives}
                onChange={handleChange}
                placeholder="Describe what students should learn..."
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-4 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Publish Course</p>
                <p className="text-xs text-muted-foreground">
                  Make this course available to students.
                </p>
              </div>

              <input
                type="checkbox"
                name="IsPublished"
                checked={course.IsPublished}
                onChange={handleChange}
                className="h-4 w-4 accent-emerald-600"
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border p-4 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Featured Course</p>
                <p className="text-xs text-muted-foreground">
                  Mark this course as featured.
                </p>
              </div>

              <input
                type="checkbox"
                name="IsFeatured"
                checked={course.IsFeatured}
                onChange={handleChange}
                className="h-4 w-4 accent-emerald-600"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardFooter className="flex justify-between gap-3 pt-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/instructor/courses")}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Save className="mr-2 h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </CardFooter>
        </Card>
      </form>
    </div>
  );
}
