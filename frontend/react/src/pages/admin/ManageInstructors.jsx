
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  UserCheck,
  Mail,
  BookOpen,
  Briefcase,
  Loader2,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const getToken = () => localStorage.getItem("syntaxcraft_token");

async function apiRequest(endpoint, options = {}) {
  const token = getToken();

  if (!token) {
    throw new Error("Authentication token not found. Please log in again.");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}

function StatusBadge({ status }) {
  const styles = {
    Pending: "bg-amber-100 text-amber-700",
    Approved: "bg-green-100 text-green-700",
    Rejected: "bg-red-100 text-red-700",
  };

  return (
    <Badge className={styles[status] || "bg-muted text-muted-foreground"}>
      {status || "Unknown"}
    </Badge>
  );
}

export default function ManageInstructors() {
  const [applications, setApplications] = useState([]);
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest(
        `/admin/instructor-applications?status=${statusFilter}`
      );

      setApplications(data.applications || []);
    } catch (err) {
      setError(err.message || "Unable to load instructor applications.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  const viewApplication = async (applicationId) => {
    setError("");
    setMessage("");

    try {
      const data = await apiRequest(
        `/admin/instructor-applications/${applicationId}`
      );

      setSelectedApplication(data.application);
    } catch (err) {
      setError(err.message || "Unable to load application details.");
    }
  };

  const reviewApplication = async (applicationId, action) => {
    const actionLabel = action === "approve" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} this instructor application?`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setError("");
    setMessage("");

    try {
      const data = await apiRequest(
        `/admin/instructor-applications/${applicationId}/${action}`,
        { method: "PATCH" }
      );

      setMessage(data.message || `Application ${actionLabel}d successfully.`);
      setSelectedApplication(null);

      await loadApplications();
    } catch (err) {
      setError(err.message || `Unable to ${actionLabel} application.`);
    } finally {
      setActionLoading(false);
    }
  };

  const formatCategories = (categories) => {
    if (Array.isArray(categories)) return categories.join(", ");

    if (typeof categories === "string") {
      try {
        const parsed = JSON.parse(categories);
        return Array.isArray(parsed) ? parsed.join(", ") : categories;
      } catch {
        return categories;
      }
    }

    return "Not specified";
  };

  return (
    <div className="space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Instructor Applications
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review applications and manage instructor approval requests.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={loadApplications}
          disabled={loading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
          />
          Refresh
        </Button>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {["Pending", "Approved", "Rejected"].map((status) => (
          <Button
            key={status}
            size="sm"
            variant={statusFilter === status ? "default" : "outline"}
            onClick={() => setStatusFilter(status)}
          >
            {status}
          </Button>
        ))}
      </div>

      {/* Feedback */}
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {/* Applications */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="mr-2 h-5 w-5 animate-spin" />
          <span className="text-sm text-muted-foreground">
            Loading applications...
          </span>
        </div>
      ) : applications.length === 0 ? (
        <div className="rounded-xl border bg-card py-16 text-center">
          <UserCheck className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <h3 className="font-semibold">No applications found</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            There are no {statusFilter.toLowerCase()} instructor applications.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Applicant</th>
                  <th className="px-4 py-3 font-medium">Proposed Course</th>
                  <th className="px-4 py-3 font-medium">Experience</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y">
                {applications.map((application) => (
                  <tr key={application.ApplicationID}>
                    <td className="px-4 py-4">
                      <p className="font-medium">
                        {application.FullName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {application.Email}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      {application.ProposedCourse || "Not specified"}
                    </td>

                    <td className="px-4 py-4">
                      {application.ExperienceYears ?? 0} years
                    </td>

                    <td className="px-4 py-4">
                      <StatusBadge status={application.Status} />
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            viewApplication(application.ApplicationID)
                          }
                        >
                          <Eye className="mr-1 h-4 w-4" />
                          View
                        </Button>

                        {application.Status === "Pending" && (
                          <>
                            <Button
                              size="sm"
                              disabled={actionLoading}
                              onClick={() =>
                                reviewApplication(
                                  application.ApplicationID,
                                  "approve"
                                )
                              }
                            >
                              <CheckCircle className="mr-1 h-4 w-4" />
                              Approve
                            </Button>

                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={actionLoading}
                              onClick={() =>
                                reviewApplication(
                                  application.ApplicationID,
                                  "reject"
                                )
                              }
                            >
                              <XCircle className="mr-1 h-4 w-4" />
                              Reject
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Application Details Modal */}
      {selectedApplication && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold">
                  Application Details
                </h2>
                <p className="text-sm text-muted-foreground">
                  Review the applicant's information.
                </p>
              </div>

              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedApplication(null)}
              >
                <XCircle className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-5">
              <div>
                <h3 className="font-semibold">
                  {selectedApplication.FullName}
                </h3>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  {selectedApplication.Email}
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="mb-1 text-xs text-muted-foreground">
                  Proposed Course
                </p>
                <p className="flex items-center gap-2 font-medium">
                  <BookOpen className="h-4 w-4" />
                  {selectedApplication.ProposedCourse || "Not specified"}
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="mb-1 text-xs text-muted-foreground">
                  Teaching Categories
                </p>
                <p>
                  {formatCategories(selectedApplication.Categories)}
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="mb-1 text-xs text-muted-foreground">
                  Experience
                </p>
                <p className="flex items-center gap-2 font-medium">
                  <Briefcase className="h-4 w-4" />
                  {selectedApplication.ExperienceYears ?? 0} years
                </p>
              </div>

              <div className="rounded-lg border p-4">
                <p className="mb-2 text-xs text-muted-foreground">
                  Experience Bio
                </p>
                <p className="whitespace-pre-wrap text-sm">
                  {selectedApplication.ExperienceBio || "No bio provided."}
                </p>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="mb-1 text-xs text-muted-foreground">
                    Application Status
                  </p>
                  <StatusBadge status={selectedApplication.Status} />
                </div>

                <div className="flex gap-2">
                  {selectedApplication.Status === "Pending" && (
                    <>
                      <Button
                        disabled={actionLoading}
                        onClick={() =>
                          reviewApplication(
                            selectedApplication.ApplicationID,
                            "approve"
                          )
                        }
                      >
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Approve
                      </Button>

                      <Button
                        variant="destructive"
                        disabled={actionLoading}
                        onClick={() =>
                          reviewApplication(
                            selectedApplication.ApplicationID,
                            "reject"
                          )
                        }
                      >
                        <XCircle className="mr-2 h-4 w-4" />
                        Reject
                      </Button>
                    </>
                  )}

                  <Button
                    variant="outline"
                    onClick={() => setSelectedApplication(null)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
