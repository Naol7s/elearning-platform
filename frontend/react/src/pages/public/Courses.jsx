
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Sparkles } from "lucide-react";

import CourseFilter from "../../components/courses/CourseFilter";
import CourseGrid from "../../components/courses/CourseGrid";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const DEFAULT_CATEGORIES = [
  { id: "all", label: "All" },
];

export default function Courses({
  courses: suppliedCourses,
  categories: suppliedCategories,
  searchQuery = "",
  onSearchChange = null,
  selectedSubject = "All",
  onSelectSubject = null,
  isLoading: suppliedLoading = false,
  onSelectCourse = null,
}) {
  const navigate = useNavigate();

  const [courses, setCourses] = useState([]);
  const [localQuery, setLocalQuery] = useState("");
  const [localSubject, setLocalSubject] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [isFetching, setIsFetching] = useState(
    suppliedCourses == null
  );
  const [error, setError] = useState("");

  const isExternallyControlled = Array.isArray(suppliedCourses);

  // Fetch courses from the backend when no courses are supplied.
  const loadCourses = useCallback(async () => {
    if (isExternallyControlled) return;

    setIsFetching(true);
    setError("");

    try {
      const token = localStorage.getItem("syntaxcraft_token");

      const response = await fetch(`${API_BASE_URL}/courses`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Failed to load courses.");
      }

      setCourses(
        Array.isArray(data.courses) ? data.courses : []
      );
    } catch (err) {
      setCourses([]);
      setError(err.message || "Unable to load courses.");
    } finally {
      setIsFetching(false);
    }
  }, [isExternallyControlled]);

  useEffect(() => {
    if (!isExternallyControlled) {
      loadCourses();
    }
  }, [isExternallyControlled, loadCourses]);

  // Use supplied courses when the parent provides them.
  const availableCourses = useMemo(() => {
    return isExternallyControlled ? suppliedCourses : courses;
  }, [isExternallyControlled, suppliedCourses, courses]);

  // Build categories from actual backend course data.
  const categories = useMemo(() => {
    if (Array.isArray(suppliedCategories)) {
      return suppliedCategories;
    }

    const categoryMap = new Map();

    availableCourses.forEach((course) => {
      if (course.CategoryID == null || !course.CategoryName) return;

      categoryMap.set(String(course.CategoryID), {
        id: String(course.CategoryID),
        label: course.CategoryName,
      });
    });

    return [
      ...DEFAULT_CATEGORIES,
      ...Array.from(categoryMap.values()),
    ];
  }, [suppliedCategories, availableCourses]);

  const activeQuery =
    onSearchChange !== null ? searchQuery : localQuery;

  const handleSearchChange =
    onSearchChange !== null ? onSearchChange : setLocalQuery;

  const activeSubject =
    onSelectSubject !== null ? selectedSubject : localSubject;

  const handleSubjectChange =
    onSelectSubject !== null ? onSelectSubject : setLocalSubject;

  const selectedCategoryId = useMemo(() => {
    if (!activeSubject || activeSubject === "All") return "all";

    const match = categories.find(
      (category) =>
        category.label.toLowerCase() ===
        String(activeSubject).toLowerCase()
    );

    return match ? String(match.id) : "all";
  }, [categories, activeSubject]);

  // Handle category selection.
  const handleSelectCategory = (categoryId) => {
    if (String(categoryId) === "all") {
      handleSubjectChange("All");
      return;
    }

    const category = categories.find(
      (item) => String(item.id) === String(categoryId)
    );

    handleSubjectChange(category ? category.label : "All");
  };

  // Search and filter courses.
  const filteredCourses = useMemo(() => {
    const query = activeQuery.trim().toLowerCase();

    return availableCourses
      .filter((course) => {
        // Only display published courses to students.
        if (
          course.IsPublished !== undefined &&
          ![true, 1, "1"].includes(course.IsPublished)
        ) {
          return false;
        }

        const categoryName = course.CategoryName || "General";

        const matchesCategory =
          activeSubject === "All" ||
          categoryName.toLowerCase() ===
            String(activeSubject).toLowerCase();

        const matchesDifficulty =
          selectedDifficulty === "All" ||
          String(course.Difficulty || "").toLowerCase() ===
            selectedDifficulty.toLowerCase();

        const matchesSearch =
          !query ||
          String(course.Title || "").toLowerCase().includes(query) ||
          String(course.Description || "").toLowerCase().includes(query) ||
          String(course.Objectives || "").toLowerCase().includes(query) ||
          categoryName.toLowerCase().includes(query) ||
          String(course.InstructorName || "").toLowerCase().includes(query);

        return (
          matchesCategory &&
          matchesDifficulty &&
          matchesSearch
        );
      })
      .map((course) => ({
        ...course,
        Subject: course.CategoryName || "General",
      }));
  }, [
    availableCourses,
    activeQuery,
    activeSubject,
    selectedDifficulty,
  ]);

  // Reset all filters.
  const handleResetFilters = () => {
    handleSearchChange("");
    handleSubjectChange("All");
    setSelectedDifficulty("All");
  };

  // Open course details.
  const handleCourseAction = (course) => {
    if (onSelectCourse) {
      onSelectCourse(course);
      return;
    }

    const courseId = course.CourseID ?? course.id;

    if (courseId) {
      navigate(`/courses/${courseId}`);
    }
  };

  const hasActiveFilters =
    activeSubject !== "All" ||
    selectedDifficulty !== "All" ||
    activeQuery.trim() !== "";

  const loading = isExternallyControlled
    ? suppliedLoading
    : isFetching;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b pb-6 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge
              variant="secondary"
              className="border-emerald-200 bg-emerald-50 text-emerald-700"
            >
              <Sparkles className="mr-1 h-3 w-3" />
              Course Catalog
            </Badge>

            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <BookOpen className="h-3.5 w-3.5" />
              {filteredCourses.length}{" "}
              {filteredCourses.length === 1 ? "course" : "courses"}
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {activeSubject === "All"
              ? "All Courses"
              : `${activeSubject} Courses`}
          </h1>

          <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Browse courses by topic, difficulty level, or learning
            objectives. Select a course to explore its content and
            start learning.
          </p>
        </div>

        {hasActiveFilters && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
            className="self-start sm:self-auto"
          >
            Reset Filters
          </Button>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300"
        >
          <span>{error}</span>

          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={loadCourses}
            disabled={isFetching}
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Course Filters */}
      <CourseFilter
        searchQuery={activeQuery}
        onSearchChange={handleSearchChange}
        selectedCategory={selectedCategoryId}
        onSelectCategory={handleSelectCategory}
        selectedDifficulty={selectedDifficulty}
        onSelectDifficulty={setSelectedDifficulty}
        categories={categories}
        totalResults={filteredCourses.length}
      />

      {/* Course Grid */}
      <CourseGrid
        courses={filteredCourses}
        isLoading={loading}
        onResetFilters={handleResetFilters}
        onSelectCourse={handleCourseAction}
      />
    </div>
  );
}
