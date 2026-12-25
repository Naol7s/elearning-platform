
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  Users,
  BookOpen,
  FolderOpen,
  Star,
  Search,
  RefreshCw,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function fetchData(endpoint) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: getAuthHeaders(),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || `Failed to fetch ${endpoint}`);
  }

  return data;
}

function downloadCsv(filename, rows) {
  if (!rows.length) return;

  const headers = Object.keys(rows[0]);

  const csv = [
    headers.join(","),
    ...rows.map((row) =>
      headers
        .map((header) =>
          `"${String(row[header] ?? "").replace(/"/g, '""')}"`
        )
        .join(",")
    ),
  ].join("\n");

  const blob = new Blob([csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
}

function StatCard({ title, value, description, icon: Icon }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between p-6">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <h3 className="mt-2 text-2xl font-bold">{value}</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            {description}
          </p>
        </div>

        <div className="rounded-lg bg-primary/10 p-3">
          <Icon className="h-6 w-6 text-primary" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function Reports() {
  const [users, setUsers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("courses");

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [usersData, coursesData, categoriesData] =
        await Promise.all([
          fetchData("/admin/users"),
          fetchData("/courses"),
          fetchData("/categories"),
        ]);

      setUsers(usersData.users || []);
      setCourses(coursesData.courses || []);
      setCategories(categoriesData.categories || []);
    } catch (err) {
      setError(err.message || "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const userStats = useMemo(() => {
    const countRole = (role) =>
      users.filter(
        (user) =>
          String(user.RoleName || "").toLowerCase() === role
      ).length;

    return {
      total: users.length,
      students: countRole("student"),
      instructors: countRole("instructor"),
      administrators: users.filter((user) =>
        ["admin", "administrator"].includes(
          String(user.RoleName || "").toLowerCase()
        )
      ).length,
    };
  }, [users]);

  const courseStats = useMemo(() => ({
    total: courses.length,
    published: courses.filter(
      (course) => Boolean(course.IsPublished)
    ).length,
    unpublished: courses.filter(
      (course) => !Boolean(course.IsPublished)
    ).length,
    featured: courses.filter(
      (course) => Boolean(course.IsFeatured)
    ).length,
  }), [courses]);

  const filteredCourses = useMemo(() => {
    const query = search.toLowerCase();

    return courses.filter((course) =>
      [
        course.Title,
        course.CategoryName,
        course.InstructorName,
        course.Difficulty,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [courses, search]);

  const filteredCategories = useMemo(() => {
    const query = search.toLowerCase();

    return categories.filter((category) =>
      [
        category.Name,
        category.Description,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [categories, search]);

  const filteredUsers = useMemo(() => {
    const query = search.toLowerCase();

    return users.filter((user) =>
      [
        user.FullName,
        user.Email,
        user.RoleName,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [users, search]);

  const exportCurrentReport = () => {
    if (activeTab === "courses") {
      downloadCsv(
        "syntaxcraft-courses-report.csv",
        filteredCourses.map((course) => ({
          CourseID: course.CourseID,
          Title: course.Title,
          Category: course.CategoryName,
          Instructor: course.InstructorName,
          Difficulty: course.Difficulty,
          Published: Boolean(course.IsPublished),
          Featured: Boolean(course.IsFeatured),
        }))
      );
    } else if (activeTab === "categories") {
      downloadCsv(
        "syntaxcraft-categories-report.csv",
        filteredCategories.map((category) => ({
          CategoryID: category.CategoryID,
          Name: category.Name,
          Description: category.Description,
        }))
      );
    } else {
      downloadCsv(
        "syntaxcraft-users-report.csv",
        filteredUsers.map((user) => ({
          UserID: user.UserID,
          FullName: user.FullName,
          Email: user.Email,
          Role: user.RoleName,
          Active: Boolean(user.IsActive),
        }))
      );
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <p className="text-muted-foreground">Loading reports...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">
            Overview of your platform's users, courses, and categories.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={loadReports}>
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>

          <Button onClick={exportCurrentReport}>
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <Button
            variant="outline"
            size="sm"
            className="ml-3"
            onClick={loadReports}
          >
            Try again
          </Button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Users"
          value={userStats.total}
          description="All registered accounts"
          icon={Users}
        />

        <StatCard
          title="Total Courses"
          value={courseStats.total}
          description="Courses in the system"
          icon={BookOpen}
        />

        <StatCard
          title="Published Courses"
          value={courseStats.published}
          description="Available published courses"
          icon={BookOpen}
        />

        <StatCard
          title="Categories"
          value={categories.length}
          description="Available course categories"
          icon={FolderOpen}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Students"
          value={userStats.students}
          description="Registered students"
          icon={Users}
        />

        <StatCard
          title="Instructors"
          value={userStats.instructors}
          description="Instructor accounts"
          icon={Users}
        />

        <StatCard
          title="Administrators"
          value={userStats.administrators}
          description="Administrator accounts"
          icon={Users}
        />

        <StatCard
          title="Featured Courses"
          value={courseStats.featured}
          description="Courses marked as featured"
          icon={Star}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Detailed Reports</CardTitle>
        </CardHeader>

        <CardContent>
          <div className="mb-5 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

              <Input
                className="pl-9"
                placeholder="Search report data..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="courses">Courses</TabsTrigger>
              <TabsTrigger value="categories">Categories</TabsTrigger>
              <TabsTrigger value="users">Users</TabsTrigger>
            </TabsList>

            <TabsContent value="courses">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="p-3">Course</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Instructor</th>
                      <th className="p-3">Difficulty</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCourses.map((course) => (
                      <tr
                        key={course.CourseID}
                        className="border-b"
                      >
                        <td className="p-3 font-medium">
                          {course.Title}
                        </td>
                        <td className="p-3">
                          {course.CategoryName || "Uncategorized"}
                        </td>
                        <td className="p-3">
                          {course.InstructorName || "Unknown"}
                        </td>
                        <td className="p-3">
                          {course.Difficulty || "Not specified"}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={
                              course.IsPublished
                                ? "default"
                                : "secondary"
                            }
                          >
                            {course.IsPublished
                              ? "Published"
                              : "Unpublished"}
                          </Badge>
                        </td>
                      </tr>
                    ))}

                    {filteredCourses.length === 0 && (
                      <tr>
                        <td
                          colSpan="5"
                          className="p-6 text-center text-muted-foreground"
                        >
                          No courses found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value="categories">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="p-3">Category</th>
                      <th className="p-3">Description</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCategories.map((category) => (
                      <tr
                        key={category.CategoryID}
                        className="border-b"
                      >
                        <td className="p-3 font-medium">
                          {category.Name}
                        </td>
                        <td className="p-3">
                          {category.Description || "—"}
                        </td>
                      </tr>
                    ))}

                    {filteredCategories.length === 0 && (
                      <tr>
                        <td
                          colSpan="2"
                          className="p-6 text-center text-muted-foreground"
                        >
                          No categories found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>

            <TabsContent value="users">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="p-3">Name</th>
                      <th className="p-3">Email</th>
                      <th className="p-3">Role</th>
                      <th className="p-3">Account Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((user) => (
                      <tr key={user.UserID} className="border-b">
                        <td className="p-3 font-medium">
                          {user.FullName}
                        </td>
                        <td className="p-3">{user.Email}</td>
                        <td className="p-3">
                          {user.RoleName}
                        </td>
                        <td className="p-3">
                          <Badge
                            variant={
                              user.IsActive ? "default" : "secondary"
                            }
                          >
                            {user.IsActive ? "Active" : "Inactive"}
                          </Badge>
                        </td>
                      </tr>
                    ))}

                    {filteredUsers.length === 0 && (
                      <tr>
                        <td
                          colSpan="4"
                          className="p-6 text-center text-muted-foreground"
                        >
                          No users found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
