
import { useEffect, useMemo, useState } from "react";
import {
  FolderPlus,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const CATEGORIES_ENDPOINT = `${API_BASE_URL}/categories`;

// Uses the same token key as ManageCourses.jsx.
function getAuthHeaders() {
  const token = localStorage.getItem("syntaxcraft_token");

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function normalizeCategories(payload) {
  const list = Array.isArray(payload?.categories)
    ? payload.categories
    : [];

  return list
    .map((item) => ({
      CategoryID: Number(item.CategoryID),
      Name: String(item.Name ?? "").trim(),
      Description: item.Description ?? null,
    }))
    .filter(
      (category) =>
        Number.isInteger(category.CategoryID) &&
        category.CategoryID > 0
    );
}

export default function ManageCategories() {
  const [categories, setCategories] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [status, setStatus] = useState(null);

  async function loadCategories() {
    setIsLoading(true);
    setStatus(null);

    try {
      const response = await fetch(CATEGORIES_ENDPOINT, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setCategories([]);
        setStatus({
          type: "error",
          message: data?.message || "Failed to load categories.",
        });
        return;
      }

      setCategories(normalizeCategories(data));
    } catch {
      setCategories([]);
      setStatus({
        type: "error",
        message: "Unable to reach the server to load categories.",
      });
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadCategories();
  }, []);

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    if (!query) return categories;

    return categories.filter(
      (category) =>
        category.Name.toLowerCase().includes(query) ||
        String(category.Description || "")
          .toLowerCase()
          .includes(query) ||
        String(category.CategoryID).includes(query)
    );
  }, [categories, searchQuery]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
  }

  function startEdit(category) {
    setEditingId(category.CategoryID);
    setName(category.Name);
    setDescription(category.Description || "");
    setStatus(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const trimmedName = name.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName) {
      setStatus({
        type: "error",
        message: "Category Name is required.",
      });
      return;
    }

    const isEditing = editingId !== null;

    const url = isEditing
      ? `${CATEGORIES_ENDPOINT}/${editingId}`
      : CATEGORIES_ENDPOINT;

    const method = isEditing ? "PUT" : "POST";

    setIsSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify({
          Name: trimmedName,
          Description: trimmedDescription || null,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus({
          type: "error",
          message:
            data?.message ||
            (isEditing
              ? "Failed to update category."
              : "Failed to create category."),
        });
        return;
      }

      if (data?.category) {
        const savedCategory = {
          CategoryID: Number(data.category.CategoryID),
          Name: String(data.category.Name ?? trimmedName),
          Description: data.category.Description ?? null,
        };

        setCategories((previous) => {
          const updated = isEditing
            ? previous.map((category) =>
                category.CategoryID === editingId
                  ? savedCategory
                  : category
              )
            : [...previous, savedCategory];

          return updated.sort((a, b) =>
            a.Name.localeCompare(b.Name)
          );
        });
      } else {
        await loadCategories();
      }

      resetForm();

      setStatus({
        type: "success",
        message:
          data?.message ||
          (isEditing
            ? "Category updated successfully."
            : "Category created successfully."),
      });
    } catch {
      setStatus({
        type: "error",
        message: "Unable to reach the server to save the category.",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(category) {
    const confirmed = window.confirm(
      `Delete category "${category.Name}"? Courses may prevent its deletion if they still reference it.`
    );

    if (!confirmed) return;

    setDeletingId(category.CategoryID);
    setStatus(null);

    try {
      const response = await fetch(
        `${CATEGORIES_ENDPOINT}/${category.CategoryID}`,
        {
          method: "DELETE",
          headers: getAuthHeaders(),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setStatus({
          type: "error",
          message: data?.message || "Failed to delete category.",
        });
        return;
      }

      setCategories((previous) =>
        previous.filter(
          (item) => item.CategoryID !== category.CategoryID
        )
      );

      if (editingId === category.CategoryID) {
        resetForm();
      }

      setStatus({
        type: "success",
        message: data?.message || "Category deleted successfully.",
      });
    } catch {
      setStatus({
        type: "error",
        message: "Unable to reach the server to delete the category.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Manage Categories
          </h1>
          <p className="text-sm text-muted-foreground">
            Create, update, and remove course categories.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={loadCategories}
          disabled={isLoading}
        >
          <RefreshCw
            className={`mr-1.5 h-4 w-4 ${
              isLoading ? "animate-spin" : ""
            }`}
          />
          Refresh
        </Button>
      </div>

      {status && (
        <div
          role="alert"
          className={`rounded-md border px-4 py-3 text-sm ${
            status.type === "error"
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-emerald-300 bg-emerald-50 text-emerald-700"
          }`}
        >
          {status.message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="h-fit shadow-xs">
          <CardHeader>
            <CardTitle className="text-base">
              {editingId
                ? `Edit Category #${editingId}`
                : "Add New Category"}
            </CardTitle>

            <CardDescription>
              {editingId
                ? "Update the category name or description."
                : "Create a new course category."}
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="category-name"
                  className="text-xs font-medium text-foreground"
                >
                  Name
                </label>

                <input
                  id="category-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Backend Engineering"
                  required
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="category-description"
                  className="text-xs font-medium text-foreground"
                >
                  Description
                </label>

                <textarea
                  id="category-description"
                  rows={3}
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="Optional short description"
                  className="w-full rounded-md border bg-background px-3 py-2 text-sm outline-none focus:border-emerald-600"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  <FolderPlus className="mr-1.5 h-4 w-4" />

                  {isSubmitting
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Category"}
                </Button>

                {editingId !== null && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={isSubmitting}
                  >
                    <X className="mr-1 h-4 w-4" />
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-xs lg:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base">
                Categories
              </CardTitle>

              <CardDescription>
                {filteredCategories.length} of {categories.length} shown
              </CardDescription>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-muted-foreground" />

              <input
                type="text"
                value={searchQuery}
                onChange={(event) =>
                  setSearchQuery(event.target.value)
                }
                placeholder="Search by name or ID..."
                className="w-full rounded-md border bg-background py-1.5 pr-3 pl-8 text-sm outline-none focus:border-emerald-600"
              />
            </div>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="space-y-2 py-4">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="h-11 animate-pulse rounded bg-muted"
                  />
                ))}
              </div>
            ) : filteredCategories.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No categories found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b text-xs text-muted-foreground">
                      <th className="py-2.5 pr-3 font-medium">ID</th>
                      <th className="px-3 py-2.5 font-medium">Name</th>
                      <th className="px-3 py-2.5 font-medium">
                        Description
                      </th>
                      <th className="py-2.5 pl-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCategories.map((category) => (
                      <tr
                        key={category.CategoryID}
                        className="border-b last:border-0"
                      >
                        <td className="py-3 pr-3 align-top">
                          <Badge variant="outline">
                            #{category.CategoryID}
                          </Badge>
                        </td>

                        <td className="px-3 py-3 align-top font-medium">
                          {category.Name}
                        </td>

                        <td className="px-3 py-3 align-top text-muted-foreground">
                          {category.Description || "—"}
                        </td>

                        <td className="py-3 pl-3 text-right align-top whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => startEdit(category)}
                            >
                              <Pencil className="mr-1 h-3.5 w-3.5" />
                              Edit
                            </Button>

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={deletingId === category.CategoryID}
                              onClick={() => handleDelete(category)}
                              className="border-red-200 text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="mr-1 h-3.5 w-3.5" />

                              {deletingId === category.CategoryID
                                ? "Deleting..."
                                : "Delete"}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
