
import { useCallback, useEffect, useState } from "react";

import AppRoutes, { normalizeRole } from "./routes/AppRoutes";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const USER_STORAGE_KEY = "syntaxcraft_user";
const TOKEN_STORAGE_KEY = "syntaxcraft_token";

// --------------------------------------------------
// LOCAL STORAGE HELPERS
// --------------------------------------------------

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);

    if (!raw) return null;
//returns to javascript code
    const user = JSON.parse(raw);
// it should be a user
    if (!user || typeof user !== "object") return null;

    const role = normalizeRole(user);

    return {
      //copies the existing
      ...user,
      //adds the normalized role if one exists
      ...(role ? { role } : {}),
    };
  } catch {
    return null;
  }
}

function writeStoredUser(user) {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // Ignore local storage errors.
  }
}

// --------------------------------------------------
// COURSE HELPERS
// --------------------------------------------------

function buildCoursesMap(courseList) {
  const detailMap = {};

  courseList.forEach((course, index) => {
    const key =
      course.CourseID ?? course.id ?? `course-${index + 1}`;

    detailMap[key] = {
      ...course,
      CourseID: key,
    };
  });

  return detailMap;
}

// --------------------------------------------------
// MAIN APP
// --------------------------------------------------

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => readStoredUser());

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("All");

  const [courses, setCourses] = useState(undefined);
  const [categories, setCategories] = useState(undefined);
  const [coursesById, setCoursesById] = useState(undefined);

  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);

  // ------------------------------------------------
  // RESTORE AND VERIFY LOGIN SESSION
  // ------------------------------------------------

  useEffect(() => {
    let active = true;

    const token = localStorage.getItem(TOKEN_STORAGE_KEY);

    if (!token) return;

    async function hydrateCurrentUser() {
      try {
        const response = await fetch(`${API_BASE_URL}/roles/me`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          if (response.status === 401 && active) {
            localStorage.removeItem(TOKEN_STORAGE_KEY);
            writeStoredUser(null);
            setCurrentUser(null);
          }

          return;
        }

        const data = await response.json();

        const serverUser =
          data?.user ??
          data?.data?.user ??
          data?.data ??
          data;

        if (!active || !serverUser || typeof serverUser !== "object") {
          return;
        }

        setCurrentUser((previousUser) => {
          const mergedUser = {
            ...(previousUser || {}),
            ...serverUser,
          };

          const role = normalizeRole(mergedUser);

          const updatedUser = {
            ...mergedUser,
            ...(role ? { role } : {}),
          };

          writeStoredUser(updatedUser);

          return updatedUser;
        });
      } catch (error) {
        // Keep the cached user if the server is temporarily unavailable.
        console.error("Session verification failed:", error);
      }
    }

    hydrateCurrentUser();

    return () => {
      active = false;
    };
  }, []);

  // ------------------------------------------------
  // LOAD COURSES AND CATEGORIES
  // ------------------------------------------------

  useEffect(() => {
    let active = true;

    async function loadCatalog() {
      setIsLoadingCatalog(true);

      try {
        const [coursesResponse, categoriesResponse] =
          await Promise.all([
            fetch(`${API_BASE_URL}/courses/`).catch(() => null),
            fetch(`${API_BASE_URL}/category/`).catch(() => null),
          ]);

        // Load courses
        if (coursesResponse?.ok) {
          const data = await coursesResponse.json();

          const courseList = Array.isArray(data)
            ? data
            : data.courses || data.data || [];

          if (active && Array.isArray(courseList)) {
            setCourses(courseList);
            setCoursesById(buildCoursesMap(courseList));
          }
        }

        // Load categories
        if (categoriesResponse?.ok) {
          const data = await categoriesResponse.json();

          const categoryList = Array.isArray(data)
            ? data
            : data.categories || data.data || [];

          if (
            active &&
            Array.isArray(categoryList) &&
            categoryList.length > 0
          ) {
            setCategories([
              { id: "all", label: "All" },

              ...categoryList.map((category, index) => ({
                id: String(
                  category.CategoryID ?? category.id ?? index + 1
                ),

                label:
                  category.Name ??
                  category.CategoryName ??
                  category.label ??
                  category.name ??
                  `Topic ${index + 1}`,
              })),
            ]);
          }
        }
      } catch (error) {
        console.error("Catalog loading failed:", error);
      } finally {
        if (active) {
          setIsLoadingCatalog(false);
        }
      }
    }

    loadCatalog();

    return () => {
      active = false;
    };
  }, []);

  // ------------------------------------------------
  // UPDATE USER AFTER LOGIN OR REGISTRATION
  // ------------------------------------------------

  const handleUpdateUser = useCallback((nextUser) => {
    if (!nextUser) {
      setCurrentUser(null);
      writeStoredUser(null);
      return;
    }

    const role = normalizeRole(nextUser);

    if (!role) {
      console.error(
        "Login failed: user role is missing or invalid.",
        nextUser
      );
      return;
    }

    const updatedUser = {
      ...nextUser,
      role,
    };

    setCurrentUser(updatedUser);
    writeStoredUser(updatedUser);
  }, []);

  // ------------------------------------------------
  // LOGOUT
  // ------------------------------------------------

  const handleLogout = useCallback(() => {
    setCurrentUser(null);

    localStorage.removeItem(TOKEN_STORAGE_KEY);
    writeStoredUser(null);
  }, []);

  // ------------------------------------------------
  // UPDATE COURSE CATALOG AFTER COURSE CREATION
  // ------------------------------------------------

  const handleCourseCreated = useCallback((newCourse) => {
    if (!newCourse) return;

    const courseId = newCourse.CourseID ?? newCourse.id;

    setCourses((previousCourses) =>
      Array.isArray(previousCourses)
        ? [newCourse, ...previousCourses]
        : [newCourse]
    );

    if (courseId !== undefined && courseId !== null) {
      setCoursesById((previousMap) => ({
        ...(previousMap || {}),
        [courseId]: {
          ...newCourse,
          CourseID: courseId,
        },
      }));
    }
  }, []);

  // ------------------------------------------------
  // APPLICATION ROUTES
  // ------------------------------------------------

  return (
    <AppRoutes
      currentUser={currentUser}
      onUpdateUser={handleUpdateUser}
      onLogout={handleLogout}

      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}

      selectedSubject={selectedSubject}
      onSelectSubject={setSelectedSubject}

      courses={courses}
      categories={categories}
      coursesById={coursesById}

      isLoadingCatalog={isLoadingCatalog}

      onCourseCreated={handleCourseCreated}
    />
  );
}
