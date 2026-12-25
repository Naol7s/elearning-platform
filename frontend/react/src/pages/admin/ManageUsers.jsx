
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  GraduationCap,
  Lock,
  Mail,
  Plus,
  Search,
  Shield,
  Users,
  X,
  XCircle,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

function normalizeRoleName(role) {
  const value = String(role || "").trim().toLowerCase();

  if (value === "admin" || value === "administrator") {
    return "Administrator";
  }

  if (value === "instructor") {
    return "Instructor";
  }

  if (value === "student") {
    return "Student";
  }

  return "Unknown";
}

function normalizeBoolean(value) {
  return value === true || value === 1 || value === "1";
}

function normalizeUser(user) {
  return {
    id: user.UserID ?? user.id,
    fullName: user.FullName ?? user.fullName ?? "Unknown User",
    email: user.Email ?? user.email ?? "",
    roleName: normalizeRoleName(user.RoleName ?? user.roleName),
    isActive: normalizeBoolean(user.IsActive ?? user.isActive),
    profileImage: user.ProfileImage ?? user.profileImage ?? null,
  };
}

function normalizeApplication(application) {
  const categories = application.Categories;

  return {
    applicationId: application.ApplicationID,
    userId: application.UserID,
    fullName: application.FullName ?? "Unknown User",
    email: application.Email ?? "",
    status: application.Status ?? "Pending",
    isActive: normalizeBoolean(application.IsActive),
    categories: Array.isArray(categories)
      ? categories.join(", ")
      : categories || "",
    proposedCourse: application.ProposedCourse ?? "",
    experienceYears: application.ExperienceYears ?? null,
    experienceBio: application.ExperienceBio ?? "",
  };
}

function getRoleBadgeClass(role) {
  if (role === "Administrator") {
    return "bg-emerald-700 text-white";
  }

  if (role === "Instructor") {
    return "bg-emerald-600/15 text-emerald-800 dark:text-emerald-300";
  }

  return "bg-secondary text-secondary-foreground";
}

export default function ManageUsers({ currentUser = null }) {
  const navigate = useNavigate();

  const [users, setUsers] = useState([]);
  const [applications, setApplications] = useState([]);

  const [isLoading, setIsLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState(null);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [inspectedApplication, setInspectedApplication] =
    useState(null);

  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [adminFullName, setAdminFullName] = useState("");
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  const [feedback, setFeedback] = useState({
    type: "",
    message: "",
  });

  const getHeaders = useCallback(() => {
    const token = localStorage.getItem("syntaxcraft_token");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const request = useCallback(
    async (endpoint, options = {}) => {
      const response = await fetch(
        `${API_BASE_URL}${endpoint}`,
        {
          ...options,
          headers: {
            ...getHeaders(),
            ...options.headers,
          },
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "The request could not be completed."
        );
      }

      return data;
    },
    [getHeaders]
  );

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setFeedback({ type: "", message: "" });

    try {
      const [userData, applicationData] = await Promise.all([
        request("/admin/users"),
        request("/admin/instructor-applications"),
      ]);

      const userList = userData.users || [];
      const applicationList = applicationData.applications || [];

      if (!Array.isArray(userList) || !Array.isArray(applicationList)) {
        throw new Error("Unexpected data received from the server.");
      }

      setUsers(userList.map(normalizeUser));
      setApplications(applicationList.map(normalizeApplication));
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message || "Could not load users.",
      });
    } finally {
      setIsLoading(false);
    }
  }, [request]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const pendingApplications = useMemo(
    () => applications.filter((app) => app.status === "Pending"),
    [applications]
  );

  const counts = useMemo(() => ({
    total: users.length,
    pending: pendingApplications.length,
    students: users.filter(
      (user) => user.roleName === "Student"
    ).length,
    instructors: users.filter(
      (user) => user.roleName === "Instructor"
    ).length,
    admins: users.filter(
      (user) => user.roleName === "Administrator"
    ).length,
  }), [users, pendingApplications]);

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return users.filter((user) => {
      const application = pendingApplications.find(
        (app) => Number(app.userId) === Number(user.id)
      );

      const matchesTab =
        activeTab === "all" ||
        (activeTab === "pending" && Boolean(application)) ||
        (activeTab === "students" && user.roleName === "Student") ||
        (activeTab === "instructors" && user.roleName === "Instructor") ||
        (activeTab === "admins" && user.roleName === "Administrator");

      const matchesSearch =
        !query ||
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.roleName.toLowerCase().includes(query) ||
        (application?.proposedCourse || "").toLowerCase().includes(query);

      return matchesTab && matchesSearch;
    });
  }, [users, pendingApplications, activeTab, searchQuery]);

  const handleApproveInstructor = async (application) => {
    if (busyUserId !== null) return;

    setBusyUserId(application.userId);
    setFeedback({ type: "", message: "" });

    try {
      const data = await request(
        `/admin/instructor-applications/${application.applicationId}/approve`,
        { method: "PATCH" }
      );

      setFeedback({
        type: "success",
        message: data.message || "Instructor approved successfully.",
      });

      setInspectedApplication(null);
      await loadUsers();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message,
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleRejectInstructor = async (application) => {
    if (busyUserId !== null) return;

    const confirmed = window.confirm(
      `Are you sure you want to reject ${application.fullName}'s application?`
    );

    if (!confirmed) return;

    setBusyUserId(application.userId);
    setFeedback({ type: "", message: "" });

    try {
      const data = await request(
        `/admin/instructor-applications/${application.applicationId}/reject`,
        { method: "PATCH" }
      );

      setFeedback({
        type: "success",
        message: data.message || "Application rejected successfully.",
      });

      setInspectedApplication(null);
      await loadUsers();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message,
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleUserActive = async (user) => {
    if (busyUserId !== null) return;

    if (String(user.id) === String(
      currentUser?.UserID ?? currentUser?.userId ?? currentUser?.id
    )) {
      setFeedback({
        type: "error",
        message: "You cannot deactivate your own administrator account.",
      });
      return;
    }

    const nextActive = !user.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextActive ? "activate" : "deactivate"
      } ${user.fullName}?`
    );

    if (!confirmed) return;

    setBusyUserId(user.id);
    setFeedback({ type: "", message: "" });

    try {
      const data = await request(
        `/admin/users/${user.id}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ IsActive: nextActive }),
        }
      );

      setUsers((previous) =>
        previous.map((item) =>
          item.id === user.id
            ? { ...item, isActive: nextActive }
            : item
        )
      );

      setFeedback({
        type: "success",
        message: data.message || "Account status updated.",
      });
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message,
      });
    } finally {
      setBusyUserId(null);
    }
  };

  const handleCreateAdmin = async (event) => {
    event.preventDefault();

    if (isCreatingAdmin) return;

    const name = adminFullName.trim();
    const email = adminEmail.trim();

    if (!name || !email || adminPassword.length < 6) {
      setFeedback({
        type: "error",
        message: "Enter a name, email, and password of at least 6 characters.",
      });
      return;
    }

    setIsCreatingAdmin(true);
    setFeedback({ type: "", message: "" });

    try {
      const data = await request("/auth/registerAdmin", {
        method: "POST",
        body: JSON.stringify({
          FullName: name,
          Email: email,
          Password: adminPassword,
        }),
      });

      setAdminFullName("");
      setAdminEmail("");
      setAdminPassword("");
      setShowCreateAdmin(false);

      setFeedback({
        type: "success",
        message: data.message || "Administrator created successfully.",
      });

      await loadUsers();
    } catch (error) {
      setFeedback({
        type: "error",
        message: error.message,
      });
    } finally {
      setIsCreatingAdmin(false);
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="h-8 w-64 animate-pulse rounded bg-muted" />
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
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Link
            to="/admin"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Admin Dashboard
          </Link>

          <h1 className="text-2xl font-bold tracking-tight">
            Manage Users
          </h1>

          <p className="text-sm text-muted-foreground">
            Manage accounts and review instructor applications.
          </p>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" onClick={() => navigate("/admin")}>
            Admin Overview
          </Button>

          <Button
            onClick={() => setShowCreateAdmin(true)}
            className="bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Plus className="mr-2 h-4 w-4" />
            Create Admin
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          title="Pending Instructors"
          value={counts.pending}
          icon={<Users className="h-5 w-5 text-amber-600" />}
        />

        <SummaryCard
          title="Students"
          value={counts.students}
          icon={<GraduationCap className="h-5 w-5 text-emerald-600" />}
        />

        <SummaryCard
          title="Instructors"
          value={counts.instructors}
          icon={<BookOpen className="h-5 w-5 text-emerald-600" />}
        />

        <SummaryCard
          title="Administrators"
          value={counts.admins}
          icon={<Shield className="h-5 w-5 text-emerald-700" />}
        />
      </div>

      {/* Feedback */}
      {feedback.message && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${
            feedback.type === "error"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          }`}
        >
          {feedback.type === "error" ? (
            <AlertCircle className="h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          )}
          {feedback.message}
        </div>
      )}

      {/* Search and Filters */}
      <Card>
        <CardContent className="flex flex-col gap-4 pt-6 lg:flex-row lg:items-center lg:justify-between">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid grid-cols-5">
              <TabsTrigger value="all">All ({counts.total})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({counts.pending})</TabsTrigger>
              <TabsTrigger value="students">Students</TabsTrigger>
              <TabsTrigger value="instructors">Instructors</TabsTrigger>
              <TabsTrigger value="admins">Admins</TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="relative w-full lg:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search name, email, or role..."
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <CardTitle>No matching users found</CardTitle>
            <CardDescription>
              Try another filter or clear your search.
            </CardDescription>
          </CardHeader>
          <CardFooter className="justify-center">
            <Button
              variant="outline"
              onClick={() => {
                setActiveTab("all");
                setSearchQuery("");
              }}
            >
              Reset Filters
            </Button>
          </CardFooter>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {filteredUsers.map((user) => {
                  const application = pendingApplications.find(
                    (app) => Number(app.userId) === Number(user.id)
                  );

                  const isBusy = busyUserId === user.id;

                  return (
                    <tr key={user.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <p className="font-medium">{user.fullName}</p>
                        <p className="text-xs text-muted-foreground">
                          {user.email}
                        </p>

                        {application?.proposedCourse && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            Proposed: {application.proposedCourse}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <Badge className={getRoleBadgeClass(user.roleName)}>
                          {user.roleName}
                        </Badge>
                      </td>

                      <td className="px-4 py-3">
                        <Badge
                          className={
                            application
                              ? "bg-amber-600 text-white"
                              : user.isActive
                                ? "bg-emerald-600 text-white"
                                : "bg-secondary text-secondary-foreground"
                          }
                        >
                          {application
                            ? "Pending Approval"
                            : user.isActive
                              ? "Active"
                              : "Inactive"}
                        </Badge>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap justify-end gap-2">
                          {application && (
                            <>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setInspectedApplication(application)}
                              >
                                <Eye className="mr-1 h-3.5 w-3.5" />
                                Review
                              </Button>

                              <Button
                                size="sm"
                                disabled={isBusy}
                                onClick={() => handleApproveInstructor(application)}
                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                              >
                                <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                Approve
                              </Button>
                            </>
                          )}

                          {!application && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isBusy}
                              onClick={() => handleToggleUserActive(user)}
                            >
                              {user.isActive ? (
                                <>
                                  <XCircle className="mr-1 h-3.5 w-3.5" />
                                  Deactivate
                                </>
                              ) : (
                                <>
                                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                                  Activate
                                </>
                              )}
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Instructor Application Modal */}
      {inspectedApplication && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <Card className="w-full max-w-lg">
            <CardHeader className="flex flex-row items-start justify-between border-b">
              <div>
                <CardTitle>{inspectedApplication.fullName}</CardTitle>
                <CardDescription>
                  {inspectedApplication.email}
                </CardDescription>
              </div>

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setInspectedApplication(null)}
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              <div>
                <p className="text-xs text-muted-foreground">Proposed Course</p>
                <p className="font-medium">
                  {inspectedApplication.proposedCourse || "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Categories</p>
                <p className="text-sm">
                  {inspectedApplication.categories || "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Experience</p>
                <p className="text-sm">
                  {inspectedApplication.experienceYears !== null
                    ? `${inspectedApplication.experienceYears} years`
                    : "Not specified"}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Experience Bio</p>
                <p className="text-sm leading-relaxed">
                  {inspectedApplication.experienceBio || "No bio provided."}
                </p>
              </div>
            </CardContent>

            <CardFooter className="flex flex-wrap justify-end gap-2 border-t pt-4">
              <Button
                variant="outline"
                onClick={() => handleRejectInstructor(inspectedApplication)}
                disabled={busyUserId !== null}
              >
                Reject
              </Button>

              <Button
                onClick={() => handleApproveInstructor(inspectedApplication)}
                disabled={busyUserId !== null}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Approve Instructor
              </Button>
            </CardFooter>
          </Card>
        </div>
      )}

      {/* Create Administrator Modal */}
      {showCreateAdmin && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <Card className="w-full max-w-md">
            <form onSubmit={handleCreateAdmin}>
              <CardHeader className="flex flex-row items-start justify-between border-b">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-emerald-600" />
                    Create Administrator
                  </CardTitle>
                  <CardDescription>
                    Create another administrator using your admin session.
                  </CardDescription>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowCreateAdmin(false)}
                >
                  <X className="h-4 w-4" />
                </Button>
              </CardHeader>

              <CardContent className="space-y-4 pt-4">
                <div className="space-y-2">
                  <label htmlFor="admin-name" className="text-sm font-medium">
                    Full Name
                  </label>
                  <div className="relative">
                    <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="admin-name"
                      required
                      value={adminFullName}
                      onChange={(event) => setAdminFullName(event.target.value)}
                      placeholder="Administrator full name"
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="admin-email" className="text-sm font-medium">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="admin-email"
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(event) => setAdminEmail(event.target.value)}
                      placeholder="admin@example.com"
                      className="pl-9"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label htmlFor="admin-password" className="text-sm font-medium">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="admin-password"
                      type="password"
                      minLength={6}
                      required
                      value={adminPassword}
                      onChange={(event) => setAdminPassword(event.target.value)}
                      placeholder="At least 6 characters"
                      className="pl-9"
                    />
                  </div>
                </div>
              </CardContent>

              <CardFooter className="justify-end gap-2 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCreateAdmin(false)}
                >
                  Cancel
                </Button>

                <Button
                  type="submit"
                  disabled={isCreatingAdmin}
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  {isCreatingAdmin ? "Creating..." : "Create Admin"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ title, value, icon }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between pt-6">
        <div>
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
        </div>
        {icon}
      </CardContent>
    </Card>
  );
}
