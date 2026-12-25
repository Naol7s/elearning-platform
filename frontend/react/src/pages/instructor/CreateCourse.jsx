
// import { useEffect, useState } from "react";
// import { useNavigate } from "react-router-dom";
// import {
//   BookOpen,
//   Save,
//   ArrowLeft,
//   AlertCircle,
//   CheckCircle,
// } from "lucide-react";

// const API_BASE_URL =
//   import.meta.env.VITE_API_URL || "http://localhost:5500/api";

// export default function CreateCourse({ currentUser, onCourseCreated }) {
//   const navigate = useNavigate();

//   const [categories, setCategories] = useState([]);
//   const [loadingCategories, setLoadingCategories] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");

//   const [form, setForm] = useState({
//     Title: "",
//     CategoryID: "",
//     Difficulty: "Beginner",
//     EstimatedDuration: "",
//     Description: "",
//     Thumbnail: "",
//     Objectives: "",
//     IsPublished: false,
//     IsFeatured: false,
//   });

//   function getHeaders() {
//     const token = localStorage.getItem("syntaxcraft_token");

//     return {
//       "Content-Type": "application/json",
//       Authorization: `Bearer ${token}`,
//     };
//   }

//   useEffect(() => {
//     async function loadCategories() {
//       try {
//         const response = await fetch(`${API_BASE_URL}/categories`, {
//           headers: getHeaders(),
//         });

//         const data = await response.json();

//         if (!response.ok || data.success === false) {
//           throw new Error(data.message || "Unable to load categories.");
//         }

//         setCategories(
//           Array.isArray(data.categories) ? data.categories : []
//         );
//       } catch (err) {
//         setError(err.message);
//       } finally {
//         setLoadingCategories(false);
//       }
//     }

//     loadCategories();
//   }, []);

//   function handleChange(event) {
//     const { name, value, type, checked } = event.target;

//     setForm((previous) => ({
//       ...previous,
//       [name]: type === "checkbox" ? checked : value,
//     }));
//   }

//   async function handleSubmit(event) {
//     event.preventDefault();

//     setError("");
//     setSuccess("");

//     if (!form.Title.trim()) {
//       setError("Please enter a course title.");
//       return;
//     }

//     if (!form.CategoryID) {
//       setError("Please select a course category.");
//       return;
//     }

//     if (!form.Description.trim()) {
//       setError("Please enter a course description.");
//       return;
//     }

//     const token = localStorage.getItem("syntaxcraft_token");

//     if (!token) {
//       setError("Your login session has expired. Please log in again.");
//       return;
//     }

//     const payload = {
//       Title: form.Title.trim(),
//       CategoryID: Number(form.CategoryID),
//       Difficulty: form.Difficulty,
//       EstimatedDuration: form.EstimatedDuration.trim(),
//       Description: form.Description.trim(),
//       Thumbnail: form.Thumbnail.trim() || null,
//       Objectives: form.Objectives.trim(),
//       IsPublished: form.IsPublished,
//       IsFeatured: form.IsFeatured,
//     };

//     setSaving(true);

//     try {
//       const response = await fetch(`${API_BASE_URL}/courses`, {
//         method: "POST",
//         headers: getHeaders(),
//         body: JSON.stringify(payload),
//       });

//       const data = await response.json();

//       if (!response.ok || data.success === false) {
//         throw new Error(data.message || "Course creation failed.");
//       }

//       setSuccess("Course created successfully!");

//       if (onCourseCreated) {
//         onCourseCreated(data.course);
//       }

//       setTimeout(() => {
//         navigate("/instructor/courses");
//       }, 1000);
//     } catch (err) {
//       setError(err.message || "Unable to create course.");
//     } finally {
//       setSaving(false);
//     }
//   }

//   return (
//     <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
//       <div className="flex items-center gap-3">
//         <button
//           type="button"
//           onClick={() => navigate("/instructor/courses")}
//           className="rounded-lg border p-2 hover:bg-gray-100"
//         >
//           <ArrowLeft size={20} />
//         </button>

//         <div>
//           <h1 className="text-2xl font-bold">Create Course</h1>
//           <p className="text-sm text-gray-500">
//             Add a new course to your instructor account.
//           </p>
//         </div>
//       </div>

//       {error && (
//         <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
//           <AlertCircle size={18} />
//           {error}
//         </div>
//       )}

//       {success && (
//         <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
//           <CheckCircle size={18} />
//           {success}
//         </div>
//       )}

//       <form
//         onSubmit={handleSubmit}
//         className="space-y-6 rounded-xl border bg-white p-5 shadow-sm md:p-7"
//       >
//         <div className="flex items-center gap-2 border-b pb-4">
//           <BookOpen className="text-emerald-600" />
//           <h2 className="font-semibold">Course Information</h2>
//         </div>

//         {/* Course Title */}
//         <div>
//           <label className="mb-2 block text-sm font-medium">
//             Course Title *
//           </label>

//           <input
//             type="text"
//             name="Title"
//             value={form.Title}
//             onChange={handleChange}
//             placeholder="Enter course title"
//             required
//             className="w-full rounded-lg border px-4 py-3 outline-none focus:border-emerald-500"
//           />
//         </div>

//         {/* Category and Difficulty */}
//         <div className="grid gap-5 md:grid-cols-2">
//           <div>
//             <label className="mb-2 block text-sm font-medium">
//               Category *
//             </label>

//             <select
//               name="CategoryID"
//               value={form.CategoryID}
//               onChange={handleChange}
//               required
//               disabled={loadingCategories}
//               className="w-full rounded-lg border bg-white px-4 py-3"
//             >
//               <option value="">
//                 {loadingCategories
//                   ? "Loading categories..."
//                   : "Select category"}
//               </option>

//               {categories.map((category) => (
//                 <option
//                   key={category.CategoryID}
//                   value={category.CategoryID}
//                 >
//                   {category.Name}
//                 </option>
//               ))}
//             </select>

//             {!loadingCategories && categories.length === 0 && (
//               <p className="mt-1 text-xs text-red-600">
//                 No categories found. Contact the administrator.
//               </p>
//             )}
//           </div>

//           <div>
//             <label className="mb-2 block text-sm font-medium">
//               Difficulty *
//             </label>

//             <select
//               name="Difficulty"
//               value={form.Difficulty}
//               onChange={handleChange}
//               className="w-full rounded-lg border bg-white px-4 py-3"
//             >
//               <option value="Beginner">Beginner</option>
//               <option value="Intermediate">Intermediate</option>
//               <option value="Advanced">Advanced</option>
//             </select>
//           </div>
//         </div>

//         {/* Duration */}
//         <div>
//           <label className="mb-2 block text-sm font-medium">
//             Estimated Duration
//           </label>

//           <input
//             type="text"
//             name="EstimatedDuration"
//             value={form.EstimatedDuration}
//             onChange={handleChange}
//             placeholder="Example: 8 weeks or 20 hours"
//             className="w-full rounded-lg border px-4 py-3"
//           />
//         </div>

//         {/* Description */}
//         <div>
//           <label className="mb-2 block text-sm font-medium">
//             Course Description *
//           </label>

//           <textarea
//             name="Description"
//             value={form.Description}
//             onChange={handleChange}
//             rows={5}
//             required
//             placeholder="Describe what students will learn..."
//             className="w-full rounded-lg border px-4 py-3 outline-none focus:border-emerald-500"
//           />
//         </div>

//         {/* Objectives */}
//         <div>
//           <label className="mb-2 block text-sm font-medium">
//             Learning Objectives
//           </label>

//           <textarea
//             name="Objectives"
//             value={form.Objectives}
//             onChange={handleChange}
//             rows={4}
//             placeholder="List the learning objectives for this course..."
//             className="w-full rounded-lg border px-4 py-3"
//           />
//         </div>

//         {/* Thumbnail */}
//         <div>
//           <label className="mb-2 block text-sm font-medium">
//             Course Thumbnail URL
//           </label>

//           <input
//             type="url"
//             name="Thumbnail"
//             value={form.Thumbnail}
//             onChange={handleChange}
//             placeholder="https://example.com/course-image.jpg"
//             className="w-full rounded-lg border px-4 py-3"
//           />

//           {form.Thumbnail && (
//             <img
//               src={form.Thumbnail}
//               alt="Course preview"
//               className="mt-3 h-40 w-full rounded-lg object-cover"
//               onError={(event) => {
//                 event.currentTarget.style.display = "none";
//               }}
//             />
//           )}
//         </div>

//         {/* Publishing Options */}
//         <div className="space-y-3 rounded-lg bg-gray-50 p-4">
//           <h3 className="font-semibold">Publishing Options</h3>

//           <label className="flex items-center gap-3 text-sm">
//             <input
//               type="checkbox"
//               name="IsPublished"
//               checked={form.IsPublished}
//               onChange={handleChange}
//               className="h-4 w-4"
//             />
//             Publish this course immediately
//           </label>

//           <label className="flex items-center gap-3 text-sm">
//             <input
//               type="checkbox"
//               name="IsFeatured"
//               checked={form.IsFeatured}
//               onChange={handleChange}
//               className="h-4 w-4"
//             />
//             Mark as featured course
//           </label>
//         </div>

//         {/* Buttons */}
//         <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row">
//           <button
//             type="button"
//             onClick={() => navigate("/instructor/courses")}
//             className="rounded-lg border px-5 py-3 text-sm font-medium hover:bg-gray-50"
//           >
//             Cancel
//           </button>

//           <button
//             type="submit"
//             disabled={saving || loadingCategories}
//             className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
//           >
//             <Save size={17} />
//             {saving ? "Creating Course..." : "Create Course"}
//           </button>
//         </div>
//       </form>
//     </div>
//   );
// }
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookOpen,
  Save,
  ArrowLeft,
  AlertCircle,
  CheckCircle,
} from "lucide-react";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

// Safely read API responses
async function readApiResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    const responseText = await response.text();

    throw new Error(
      `The server returned HTML or another non-JSON response (HTTP ${response.status}). Check your API URL and backend route.`
    );
  }

  return response.json();
}

export default function CreateCourse({
  currentUser,
  onCourseCreated,
}) {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    Title: "",
    CategoryID: "",
    Difficulty: "Beginner",
    EstimatedDuration: "",
    Description: "",
    Thumbnail: "",
    Objectives: "",
    IsPublished: false,
    IsFeatured: false,
  });

  function getHeaders() {
    const token = localStorage.getItem("syntaxcraft_token");

    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  // Load course categories
  useEffect(() => {
    let isMounted = true;

    async function loadCategories() {
      try {
        setLoadingCategories(true);
        setError("");

        const response = await fetch(
          `${API_BASE_URL}/categories`,
          {
            method: "GET",
            headers: getHeaders(),
          }
        );

        const data = await readApiResponse(response);

        if (!response.ok || data.success === false) {
          throw new Error(
            data.message || "Unable to load categories."
          );
        }

        if (isMounted) {
          setCategories(
            Array.isArray(data.categories)
              ? data.categories
              : []
          );
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Unable to load categories.");
        }
      } finally {
        if (isMounted) {
          setLoadingCategories(false);
        }
      }
    }

    loadCategories();

    return () => {
      isMounted = false;
    };
  }, []);

  // Handle form changes
  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // Submit new course
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.Title.trim()) {
      setError("Please enter a course title.");
      return;
    }

    if (!form.CategoryID) {
      setError("Please select a course category.");
      return;
    }

    if (!form.Description.trim()) {
      setError("Please enter a course description.");
      return;
    }

    const token = localStorage.getItem("syntaxcraft_token");

    if (!token) {
      setError("Your login session has expired. Please log in again.");
      return;
    }

    const payload = {
      Title: form.Title.trim(),
      CategoryID: Number(form.CategoryID),
      Difficulty: form.Difficulty,
      EstimatedDuration: form.EstimatedDuration.trim(),
      Description: form.Description.trim(),
      Thumbnail: form.Thumbnail.trim() || null,
      Objectives: form.Objectives.trim(),
      IsPublished: form.IsPublished,
      IsFeatured: form.IsFeatured,
    };

    try {
      setSaving(true);

      const response = await fetch(
        `${API_BASE_URL}/courses`,
        {
          method: "POST",
          headers: getHeaders(),
          body: JSON.stringify(payload),
        }
      );

      const data = await readApiResponse(response);

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Course creation failed."
        );
      }

      setSuccess("Course created successfully!");

      if (onCourseCreated) {
        onCourseCreated(data.course);
      }

      setTimeout(() => {
        navigate("/instructor/courses");
      }, 1000);
    } catch (err) {
      setError(
        err.message || "Unable to create course. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate("/instructor/courses")}
          className="rounded-lg border p-2 hover:bg-gray-100"
        >
          <ArrowLeft size={20} />
        </button>

        <div>
          <h1 className="text-2xl font-bold">Create Course</h1>
          <p className="text-sm text-gray-500">
            Add a new course to your instructor account.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <CheckCircle size={18} />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border bg-white p-5 shadow-sm md:p-7"
      >
        <div className="flex items-center gap-2 border-b pb-4">
          <BookOpen className="text-emerald-600" />
          <h2 className="font-semibold">Course Information</h2>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Course Title *
          </label>

          <input
            type="text"
            name="Title"
            value={form.Title}
            onChange={handleChange}
            placeholder="Enter course title"
            required
            className="w-full rounded-lg border px-4 py-3 outline-none focus:border-emerald-500"
          />
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium">
              Category *
            </label>

            <select
              name="CategoryID"
              value={form.CategoryID}
              onChange={handleChange}
              required
              disabled={loadingCategories}
              className="w-full rounded-lg border bg-white px-4 py-3"
            >
              <option value="">
                {loadingCategories
                  ? "Loading categories..."
                  : "Select category"}
              </option>

              {categories.map((category) => (
                <option
                  key={category.CategoryID}
                  value={category.CategoryID}
                >
                  {category.Name}
                </option>
              ))}
            </select>

            {!loadingCategories && categories.length === 0 && (
              <p className="mt-1 text-xs text-red-600">
                No categories found. Contact the administrator.
              </p>
            )}
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium">
              Difficulty *
            </label>

            <select
              name="Difficulty"
              value={form.Difficulty}
              onChange={handleChange}
              className="w-full rounded-lg border bg-white px-4 py-3"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Estimated Duration
          </label>

          <input
            type="text"
            name="EstimatedDuration"
            value={form.EstimatedDuration}
            onChange={handleChange}
            placeholder="Example: 8 weeks or 20 hours"
            className="w-full rounded-lg border px-4 py-3"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Course Description *
          </label>

          <textarea
            name="Description"
            value={form.Description}
            onChange={handleChange}
            rows={5}
            required
            placeholder="Describe what students will learn..."
            className="w-full rounded-lg border px-4 py-3 outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Learning Objectives
          </label>

          <textarea
            name="Objectives"
            value={form.Objectives}
            onChange={handleChange}
            rows={4}
            placeholder="List the learning objectives for this course..."
            className="w-full rounded-lg border px-4 py-3"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium">
            Course Thumbnail URL
          </label>

          <input
            type="url"
            name="Thumbnail"
            value={form.Thumbnail}
            onChange={handleChange}
            placeholder="https://example.com/course-image.jpg"
            className="w-full rounded-lg border px-4 py-3"
          />

          {form.Thumbnail && (
            <img
              src={form.Thumbnail}
              alt="Course preview"
              className="mt-3 h-40 w-full rounded-lg object-cover"
              onError={(event) => {
                event.currentTarget.style.display = "none";
              }}
            />
          )}
        </div>

        <div className="space-y-3 rounded-lg bg-gray-50 p-4">
          <h3 className="font-semibold">Publishing Options</h3>

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="IsPublished"
              checked={form.IsPublished}
              onChange={handleChange}
              className="h-4 w-4"
            />
            Publish this course immediately
          </label>

          <label className="flex items-center gap-3 text-sm">
            <input
              type="checkbox"
              name="IsFeatured"
              checked={form.IsFeatured}
              onChange={handleChange}
              className="h-4 w-4"
            />
            Mark as featured course
          </label>
        </div>

        <div className="flex flex-col-reverse justify-end gap-3 border-t pt-5 sm:flex-row">
          <button
            type="button"
            onClick={() => navigate("/instructor/courses")}
            className="rounded-lg border px-5 py-3 text-sm font-medium hover:bg-gray-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || loadingCategories}
            className="flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={17} />
            {saving ? "Creating Course..." : "Create Course"}
          </button>
        </div>
      </form>
    </div>
  );
}