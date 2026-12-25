
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Code2,
} from "lucide-react";

import CourseFilter from "../../components/courses/CourseFilter";
import CourseGrid from "../../components/courses/CourseGrid";

import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";

// Fallback category names when a course has no Subject field.
const CATEGORY_MAP = {
  "1": "HTML",
  "2": "CSS",
  "3": "JavaScript",
  "4": "React",
  "5": "Node.js",
  "6": "MySQL",
  "7": "Python",
  "8": "Git/GitHub",
};

const DEFAULT_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "1", label: "FRONTEND" },
  { id: "2", label: "BACKEND" },
  { id: "3", label: "DATABASE" },
  { id: "4", label: "PROGRAMMING" },
];

export default function Home({
  courses = [],
  categories = DEFAULT_CATEGORIES,
  searchQuery = "",
  onSearchChange,
  selectedSubject = "All",
  onSelectSubject,
  isLoading = false,
  onSelectCourse,
}) {
  const navigate = useNavigate();

  // Local state is used when the parent does not control search or category.
  const [localQuery, setLocalQuery] = useState("");
  const [localSubject, setLocalSubject] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");

  const isSearchControlled = typeof onSearchChange === "function";
  const isSubjectControlled = typeof onSelectSubject === "function";

  const activeQuery = isSearchControlled ? searchQuery : localQuery;
  const activeSubject = isSubjectControlled
    ? selectedSubject
    : localSubject;

  const handleSearchChange = isSearchControlled
    ? onSearchChange
    : setLocalQuery;

  const handleSubjectChange = isSubjectControlled
    ? onSelectSubject
    : setLocalSubject;

  // Find the category ID corresponding to the selected subject.
  const selectedCategoryId = useMemo(() => {
    if (activeSubject === "All") return "all";

    const category = categories.find(
      (item) =>
        String(item.label).toLowerCase() ===
        String(activeSubject).toLowerCase()
    );

    return category ? String(category.id) : "all";
  }, [activeSubject, categories]);

  // Handle category selection.
  const handleSelectCategory = (categoryId) => {
    if (String(categoryId) === "all") {
      handleSubjectChange("All");
      return;
    }

    const category = categories.find(
      (item) => String(item.id) === String(categoryId)
    );

    handleSubjectChange(category?.label || "All");
  };

  // Filter courses by publication status, category, difficulty and search.
  const filteredCourses = useMemo(() => {
    const query = String(activeQuery || "").trim().toLowerCase();

    return courses.filter((course) => {
      // Hide unpublished courses.
      if (
        course.IsPublished !== undefined &&
        course.IsPublished !== null &&
        Number(course.IsPublished) === 0
      ) {
        return false;
      }

      const courseSubject =
        course.Subject ||
        CATEGORY_MAP[String(course.CategoryID)] ||
        "";

      const matchesSubject =
        activeSubject === "All" ||
        courseSubject.toLowerCase() ===
          String(activeSubject).toLowerCase() ||
        String(course.CategoryID) === selectedCategoryId;

      const matchesDifficulty =
        selectedDifficulty === "All" ||
        String(course.Difficulty || "").toLowerCase() ===
          selectedDifficulty.toLowerCase();

      const searchableText = [
        course.Title,
        course.Description,
        course.Objectives,
        courseSubject,
        course.Difficulty,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch =
        !query || searchableText.includes(query);

      return (
        matchesSubject &&
        matchesDifficulty &&
        matchesSearch
      );
    });
  }, [
    courses,
    activeQuery,
    activeSubject,
    selectedCategoryId,
    selectedDifficulty,
  ]);

  // Reset all filters.
  const handleResetFilters = () => {
    handleSearchChange("");
    handleSubjectChange("All");
    setSelectedDifficulty("All");
  };

  // Navigate to course details.
  const handleCourseAction = (course) => {
    if (typeof onSelectCourse === "function") {
      onSelectCourse(course);
      return;
    }

    const courseId = course.CourseID ?? course.id;

    if (courseId) {
      navigate(`/courses/${courseId}`);
    }
  };

  // Navigate to authentication pages.
  const handleGoToAuth = (mode) => {
    navigate(mode === "register" ? "/register" : "/login");
  };

  const hasActiveFilters =
    activeSubject !== "All" ||
    selectedDifficulty !== "All" ||
    String(activeQuery || "").trim() !== "";

  return (
    <main id="top" className="bg-background text-foreground">

      {/* Hero Section */}
      <section className="border-b bg-gradient-to-b from-muted/50 to-background py-16 lg:py-24">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">

          <div className="space-y-6 lg:col-span-7">
            <Badge
              variant="secondary"
              className="border-emerald-200 bg-emerald-50 text-emerald-700"
            >
              Structured Coding Courses &amp; Assessments
            </Badge>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
             LEARN MODERN THECNOLOGY SKILL THROUGH DIGITAL WAY
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Follow guided lessons, practice in interactive coding
              labs, pass topic quizzes, and track your progress
              toward verifiable certificates.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#courses"
                className="inline-flex h-11 items-center justify-center rounded-md bg-emerald-600 px-6 text-sm font-medium text-white transition hover:bg-emerald-700"
              >
                Explore Courses
                <ArrowRight className="ml-2 h-4 w-4" />
              </a>

              {/* <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => handleGoToAuth("login")}
              >
                Login
              </Button>

              <Button
                type="button"
                size="lg"
                variant="secondary"
                onClick={() => handleGoToAuth("register")}
              >
                Register
              </Button> */}
            </div>
          </div>

          {/* Feature Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-5 lg:grid-cols-1">

            <Card>
              <CardContent className="flex items-start gap-4 p-5">
                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                  <Code2 className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-sm font-semibold">
                    Hands-On Labs
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Practice HTML, CSS and JavaScript
                    with interactive coding exercises.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-start gap-4 p-5">
                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-sm font-semibold">
                    Quizzes &amp; Progress
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Track completed lessons, quiz scores and
                    course milestones.
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex items-start gap-4 p-5">
                <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                  <Award className="h-5 w-5" />
                </div>

                <div>
                  <h2 className="text-sm font-semibold">
                    Verified Certificates
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Earn completion certificates with unique
                    verification IDs.
                  </p>
                </div>
              </CardContent>
            </Card>

          </div>
        </div>
      </section>

      {/* Course Catalog Section */}
      <section
        id="courses"
        className="space-y-8 py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl space-y-8 px-4 sm:px-6 lg:px-8">

          {/* Catalog Heading */}
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Badge variant="outline" className="mb-2">
                Curriculum
              </Badge>

              <h2 className="text-3xl font-bold tracking-tight">
                {activeSubject === "All"
                  ? "Popular Courses"
                  : `${activeSubject} Courses`}
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Showing {filteredCourses.length}{" "}
                {filteredCourses.length === 1 ? "course" : "courses"}
                {String(activeQuery || "").trim()
                  ? ` for "${String(activeQuery).trim()}"`
                  : ""}
                .
              </p>
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetFilters}
              >
                Reset Filters
              </Button>
            )}
          </div>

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
            isLoading={isLoading}
            onResetFilters={handleResetFilters}
            onSelectCourse={handleCourseAction}
          />

        </div>
      </section>
    </main>
  );
}

