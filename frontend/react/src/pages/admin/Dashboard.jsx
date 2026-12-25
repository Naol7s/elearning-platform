
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FolderKanban,
  Layers,
  Plus,
  RefreshCw,
  Settings,
  Shield,
  UserCheck,
  Users,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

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
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

function normalizeApplication(application) {
  let categories = application.Categories || [];

  if (typeof categories === "string") {
    try {
      categories = JSON.parse(categories);
    } catch {
      categories = categories.split(",").map((item) => item.trim());
    }
  }

  return {
    id: application.ApplicationID,
    fullName: application.FullName || "Unknown applicant",
    email: application.Email || "",
    proposedCourse: application.ProposedCourse || "Not specified",
    categories: Array.isArray(categories)
      ? categories.join(", ")
      : String(categories || "General"),
    experienceYears: application.ExperienceYears ?? null,
  };
}

function normalizeCourse(course) {
  return {
    id: course.CourseID,
    title: course.Title || "Untitled course",
    category: course.CategoryName || "Uncategorized",
    instructorName: course.InstructorName || "Unknown instructor",
    isPublished: Boolean(course.IsPublished),
  };
}

function SummaryCard({ title, value, description, icon: Icon }) {
  return (
    <Card className="shadow-xs">
      <CardContent className="flex items-center justify-between pt-6">
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-[11px] text-muted-foreground">
            {description}
          </p>
        </div>

        <Icon className="h-5 w-5 text-emerald-600" />
      </CardContent>
    </Card>
  );
}

export default function Dashboard({ currentUser = null }) {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);
  const [courses, setCourses] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [approvingId, setApprovingId] = useState(null);

  const [error, setError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");

  const loadDashboard = useCallback(async (showLoader = true) => {
    if (showLoader) setIsLoading(true);

    setError("");

    try {
      const [usersData, applicationsData, coursesData] =
        await Promise.all([
          apiRequest("/admin/users"),
          apiRequest("/admin/instructor-applications?status=Pending"),
          apiRequest("/courses"),
        ]);

      setUsers(
        Array.isArray(usersData.users) ? usersData.users : []
      );

      setApplications(
        Array.isArray(applicationsData.applications)
          ? applicationsData.applications.map(normalizeApplication)
          : []
      );

      setCourses(
        Array.isArray(coursesData.courses)
          ? coursesData.courses.map(normalizeCourse)
          : []
      );
    } catch (err) {
      setError(err.message || "Unable to load the admin dashboard.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setStatusMessage("");
    loadDashboard(false);
  };

  const handleQuickApprove = async (application) => {
    if (!application?.id || approvingId !== null) return;

    setApprovingId(application.id);
    setError("");
    setStatusMessage("");

    try {
      const data = await apiRequest(
        `/admin/instructor-applications/${application.id}/approve`,
        { method: "PATCH" }
      );

      setStatusMessage(
        data.message ||
          `${application.fullName} has been approved successfully.`
      );

      await loadDashboard(false);
    } catch (err) {
      setError(err.message || "Unable to approve this application.");
    } finally {
      setApprovingId(null);
    }
  };

  const totalUsers = users.length;

  const totalStudents = users.filter(
    (user) => user.RoleName?.toLowerCase() === "student"
  ).length;

  const totalInstructors = users.filter(
    (user) => user.RoleName?.toLowerCase() === "instructor"
  ).length;

  const totalAdmins = users.filter((user) =>
    ["admin", "administrator"].includes(user.RoleName?.toLowerCase())
  ).length;

  const publishedCourses = courses.filter(
    (course) => course.isPublished
  ).length;

  const totalCategories = new Set(
    courses
      .map((course) => course.category)
      .filter((category) => category !== "Uncategorized")
  ).size;

  const recentCourses = [...courses].slice(0, 5);

  const adminName =
    currentUser?.FullName || currentUser?.name || "Admin";

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-9 w-72 animate-pulse rounded bg-muted" />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((number) => (
            <Card key={number}>
              <CardContent className="space-y-3 pt-6">
                <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                <div className="h-7 w-16 animate-pulse rounded bg-muted" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">
              Admin Control Center, {adminName}
            </h1>

            <Badge className="bg-emerald-700 text-white">
              <Shield className="mr-1 h-3 w-3" />
              Administrator
            </Badge>
          </div>

          <p className="text-sm text-muted-foreground">
            Manage users, instructor applications, courses, and platform activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/users">
              <Users className="mr-1.5 h-4 w-4" />
              Users
            </Link>
          </Button>

          <Button asChild variant="outline" size="sm">
            <Link to="/admin/courses">
              <BookOpen className="mr-1.5 h-4 w-4" />
              Courses
            </Link>
          </Button>

          <Button asChild variant="outline" size="sm">
            <Link to="/admin/reports">
              <BarChart3 className="mr-1.5 h-4 w-4" />
              Reports
            </Link>
          </Button>

          <Button asChild variant="outline" size="sm">
            <Link to="/admin/settings">
              <Settings className="mr-1.5 h-4 w-4" />
              Settings
            </Link>
          </Button>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-emerald-600/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="h-4 w-4" />
          {statusMessage}
        </div>
      )}

      {/* Main Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Total Users"
          value={totalUsers}
          description="All registered accounts"
          icon={Users}
        />

        <SummaryCard
          title="Pending Approvals"
          value={applications.length}
          description="Instructor applications"
          icon={UserCheck}
        />

        <SummaryCard
          title="Published Courses"
          value={publishedCourses}
          description={`${courses.length} courses total`}
          icon={BookOpen}
        />

        <SummaryCard
          title="Categories"
          value={totalCategories}
          description="Categories represented in courses"
          icon={FolderKanban}
        />
      </div>

      {/* User Statistics */}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard
          title="Students"
          value={totalStudents}
          description="Registered student accounts"
          icon={Users}
        />

        <SummaryCard
          title="Instructors"
          value={totalInstructors}
          description="Registered instructor accounts"
          icon={UserCheck}
        />

        <SummaryCard
          title="Administrators"
          value={totalAdmins}
          description="Platform administrator accounts"
          icon={Shield}
        />
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Quick Actions</h2>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="h-4 w-4 text-emerald-600" />
                Users & Roles
              </CardTitle>
              <CardDescription>
                Manage accounts and instructor applications.
              </CardDescription>
            </CardHeader>

            <CardFooter>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => navigate("/admin/users")}
              >
                Manage Users
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <BookOpen className="h-4 w-4 text-emerald-600" />
                Course Catalog
              </CardTitle>
              <CardDescription>
                Inspect and manage platform courses.
              </CardDescription>
            </CardHeader>

            <CardFooter>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => navigate("/admin/courses")}
              >
                Manage Courses
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Layers className="h-4 w-4 text-emerald-600" />
                Categories
              </CardTitle>
              <CardDescription>
                Organize course categories and learning tracks.
              </CardDescription>
            </CardHeader>

            <CardFooter>
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => navigate("/admin/categories")}
              >
                Manage Categories
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Award className="h-4 w-4 text-amber-600" />
                Reports
              </CardTitle>
              <CardDescription>
                View platform statistics and reports.
              </CardDescription>
            </CardHeader>

            <CardFooter>
              <Button
                size="sm"
                className="w-full"
                onClick={() => navigate("/admin/reports")}
              >
                View Reports
              </Button>
            </CardFooter>
          </Card>

        </div>
      </div>

      {/* Applications and Courses */}
      <div className="grid gap-6 lg:grid-cols-3">

        {/* Instructor Applications */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold">
                Pending Instructor Approvals
              </h2>

              <p className="text-xs text-muted-foreground">
                Review instructor registration applications.
              </p>
            </div>

            <Link
              to="/admin/instructors"
              className="text-xs font-medium text-emerald-600 hover:underline"
            >
              View applications
            </Link>
          </div>

          {applications.length === 0 ? (
            <Card>
              <CardHeader className="text-center">
                <CardTitle className="text-base">
                  No pending applications
                </CardTitle>

                <CardDescription>
                  There are currently no instructor applications awaiting review.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-3">
              {applications.map((application) => (
                <Card key={application.id}>
                  <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">
                          {application.fullName}
                        </p>

                        <Badge variant="outline">Pending</Badge>
                      </div>

                      <p className="text-xs text-muted-foreground">
                        {application.email}
                      </p>

                      <p className="text-xs">
                        Proposed Course: {application.proposedCourse}
                      </p>

                      <p className="text-xs text-muted-foreground">
                        Categories: {application.categories}
                        {application.experienceYears !== null &&
                          ` • ${application.experienceYears} years experience`}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate("/admin/instructors")}
                      >
                        Review
                      </Button>

                      <Button
                        size="sm"
                        disabled={approvingId !== null}
                        onClick={() => handleQuickApprove(application)}
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                      >
                        <CheckCircle2 className="mr-1 h-3.5 w-3.5" />

                        {approvingId === application.id
                          ? "Approving..."
                          : "Approve"}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Recent Courses */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Recent Courses</h2>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/admin/courses")}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              All Courses
            </Button>
          </div>

          {recentCourses.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center text-sm text-muted-foreground">
                No courses found.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {recentCourses.map((course) => (
                <Card key={course.id}>
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        {course.category}
                      </span>

                      <Badge
                        className={
                          course.isPublished
                            ? "bg-emerald-600 text-white"
                            : ""
                        }
                      >
                        {course.isPublished ? "Published" : "Draft"}
                      </Badge>
                    </div>

                    <CardTitle className="text-sm leading-snug">
                      {course.title}
                    </CardTitle>
                  </CardHeader>

                  <CardContent className="text-xs text-muted-foreground">
                    {course.instructorName}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Refresh */}
      <div className="flex justify-end">
        <Button
          variant="outline"
          onClick={handleRefresh}
          disabled={isRefreshing}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
          {isRefreshing ? "Refreshing..." : "Refresh Dashboard"}
        </Button>
      </div>
    </div>
  );
}
