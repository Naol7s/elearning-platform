// import { useState, useEffect } from "react";
// import { ImagePlus, Save, X } from "lucide-react";

// import { Button } from "../ui/button";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardFooter,
//   CardHeader,
//   CardTitle,
// } from "../ui/card";

// const DEFAULT_CATEGORIES = [
//   { id: "1", label: "Web & Frontend" },
//   { id: "2", label: "Backend & APIs" },
//   { id: "3", label: "JavaScript & DOM" },
//   { id: "4", label: "Databases" },
// ];

// const DIFFICULTIES = ["Beginner", "Intermediate", "Advanced"];

// const EMPTY_FORM = {
//   Title: "",
//   Description: "",
//   Thumbnail: "",
//   Objectives: "",
//   Difficulty: "Beginner",
//   EstimatedDuration: "",
//   CategoryID: "1",
//   IsPublished: false,
//   IsFeatured: false,
// };

// function mapInitialCourse(data) {
//   if (!data) return EMPTY_FORM;

//   return {
//     Title: data.Title ?? data.title ?? "",
//     Description: data.Description ?? data.summary ?? "",
//     Thumbnail: data.Thumbnail ?? data.image ?? data.thumbnail ?? "",
//     Objectives: data.Objectives ?? data.objectives ?? "",
//     Difficulty: data.Difficulty ?? data.level ?? "Beginner",
//     EstimatedDuration:
//       data.EstimatedDuration !== undefined && data.EstimatedDuration !== null
//         ? String(data.EstimatedDuration)
//         : "",
//     CategoryID:
//       data.CategoryID !== undefined && data.CategoryID !== null
//         ? String(data.CategoryID)
//         : "1",
//     IsPublished: Boolean(data.IsPublished ?? false),
//     IsFeatured: Boolean(data.IsFeatured ?? false),
//   };
// }

// export default function CourseForm({
//   initialData = null,
//   categories = DEFAULT_CATEGORIES,
//   onSubmit = () => {},
//   onCancel = null,
//   isSubmitting = false,
//   submitLabel = "Save Course",
// }) {
//   const [formData, setFormData] = useState(() => mapInitialCourse(initialData));
//   const [imgPreviewError, setImgPreviewError] = useState(false);
//   const [errorMessage, setErrorMessage] = useState("");

//   useEffect(() => {
//     setFormData(mapInitialCourse(initialData));
//     setImgPreviewError(false);
//     setErrorMessage("");
//   }, [initialData]);

//   const handleChange = (e) => {
//     const { name, value, type, checked } = e.target;

//     if (name === "Thumbnail") {
//       setImgPreviewError(false);
//     }

//     setFormData((prev) => ({
//       ...prev,
//       [name]: type === "checkbox" ? checked : value,
//     }));
//   };

//   const handleSubmit = (e) => {
//     e.preventDefault();

//     if (!formData.Title.trim()) {
//       setErrorMessage("Course title is required.");
//       return;
//     }

//     setErrorMessage("");

//     const payload = {
//       Title: formData.Title.trim(),
//       Description: formData.Description.trim(),
//       Thumbnail: formData.Thumbnail.trim(),
//       Objectives: formData.Objectives.trim(),
//       Difficulty: formData.Difficulty,
//       EstimatedDuration:
//         formData.EstimatedDuration === "" ? 0 : Number(formData.EstimatedDuration),
//       CategoryID: Number(formData.CategoryID),
//       IsPublished: formData.IsPublished ? 1 : 0,
//       IsFeatured: formData.IsFeatured ? 1 : 0,
//     };

//     onSubmit(payload);
//   };

//   return (
//     <Card className="shadow-sm">
//       <CardHeader className="border-b bg-muted/30">
//         <CardTitle className="text-xl">
//           {initialData ? "Edit Course" : "Create New Course"}
//         </CardTitle>
//         <CardDescription className="text-xs">
//           Configure course metadata, thumbnail URL, learning objectives, and
//           visibility.
//         </CardDescription>
//       </CardHeader>

//       <form onSubmit={handleSubmit}>
//         <CardContent className="space-y-5 pt-6">
//           {errorMessage && (
//             <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
//               {errorMessage}
//             </div>
//           )}

//           {/* Title & Category */}
//           <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
//             <div className="space-y-1.5 md:col-span-2">
//               <label
//                 htmlFor="course-title"
//                 className="block text-xs font-medium text-foreground"
//               >
//                 Course Title *
//               </label>
//               <input
//                 id="course-title"
//                 name="Title"
//                 type="text"
//                 required
//                 value={formData.Title}
//                 onChange={handleChange}
//                 placeholder="e.g., JavaScript Basics for Beginners"
//                 className="h-9 w-full rounded-md border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
//               />
//             </div>

//             <div className="space-y-1.5">
//               <label
//                 htmlFor="course-category"
//                 className="block text-xs font-medium text-foreground"
//               >
//                 Category
//               </label>
//               <select
//                 id="course-category"
//                 name="CategoryID"
//                 value={formData.CategoryID}
//                 onChange={handleChange}
//                 className="h-9 w-full rounded-md border bg-background px-3 text-sm text-foreground focus:border-emerald-500 focus:outline-none"
//               >
//                 {categories.map((cat) => (
//                   <option key={cat.id} value={cat.id}>
//                     {cat.label}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           </div>

//           {/* Difficulty & Estimated Duration */}
//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
//             <div className="space-y-1.5">
//               <label
//                 htmlFor="course-difficulty"
//                 className="block text-xs font-medium text-foreground"
//               >
//                 Difficulty
//               </label>
//               <select
//                 id="course-difficulty"
//                 name="Difficulty"
//                 value={formData.Difficulty}
//                 onChange={handleChange}
//                 className="h-9 w-full rounded-md border bg-background px-3 text-sm text-foreground focus:border-emerald-500 focus:outline-none"
//               >
//                 {DIFFICULTIES.map((level) => (
//                   <option key={level} value={level}>
//                     {level}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="space-y-1.5">
//               <label
//                 htmlFor="course-duration"
//                 className="block text-xs font-medium text-foreground"
//               >
//                 Estimated Duration (hours)
//               </label>
//               <input
//                 id="course-duration"
//                 name="EstimatedDuration"
//                 type="number"
//                 min="0"
//                 step="0.5"
//                 value={formData.EstimatedDuration}
//                 onChange={handleChange}
//                 placeholder="e.g., 20"
//                 className="h-9 w-full rounded-md border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
//               />
//             </div>
//           </div>

//           {/* Description */}
//           <div className="space-y-1.5">
//             <label
//               htmlFor="course-description"
//               className="block text-xs font-medium text-foreground"
//             >
//               Description
//             </label>
//             <textarea
//               id="course-description"
//               name="Description"
//               rows={3}
//               value={formData.Description}
//               onChange={handleChange}
//               placeholder="Summarize what students will build and learn in this course..."
//               className="w-full rounded-md border bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
//             />
//           </div>

//           {/* Objectives */}
//           <div className="space-y-1.5">
//             <label
//               htmlFor="course-objectives"
//               className="block text-xs font-medium text-foreground"
//             >
//               Learning Objectives
//             </label>
//             <textarea
//               id="course-objectives"
//               name="Objectives"
//               rows={2}
//               value={formData.Objectives}
//               onChange={handleChange}
//               placeholder="e.g., Understand variables, functions, and the DOM."
//               className="w-full rounded-md border bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
//             />
//           </div>

//           {/* Thumbnail URL + Live Preview */}
//           <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
//             <div className="space-y-1.5 md:col-span-8">
//               <label
//                 htmlFor="course-thumbnail"
//                 className="block text-xs font-medium text-foreground"
//               >
//                 Thumbnail Image URL
//               </label>
//               <input
//                 id="course-thumbnail"
//                 name="Thumbnail"
//                 type="text"
//                 value={formData.Thumbnail}
//                 onChange={handleChange}
//                 placeholder="https://... or /uploads/courses/js-beginners.png"
//                 className="h-9 w-full rounded-md border bg-background px-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
//               />
//               <p className="text-[11px] text-muted-foreground">
//                 Paste an image URL or upload path to preview how it will appear on
//                 CourseCard.
//               </p>
//             </div>

//             <div className="md:col-span-4">
//               <div className="relative aspect-video w-full overflow-hidden rounded-lg border bg-muted">
//                 {formData.Thumbnail.trim() && !imgPreviewError ? (
//                   <img
//                     src={formData.Thumbnail.trim()}
//                     alt="Thumbnail preview"
//                     onError={() => setImgPreviewError(true)}
//                     className="h-full w-full object-cover"
//                   />
//                 ) : (
//                   <div className="flex h-full w-full flex-col items-center justify-center text-muted-foreground">
//                     <ImagePlus className="h-5 w-5 opacity-75" />
//                     <span className="mt-1 text-[11px]">Thumbnail Preview</span>
//                   </div>
//                 )}
//               </div>
//             </div>
//           </div>

//           {/* Publish & Featured Flags */}
//           <div className="flex flex-wrap items-center gap-6 border-t pt-4">
//             <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
//               <input
//                 type="checkbox"
//                 name="IsPublished"
//                 checked={formData.IsPublished}
//                 onChange={handleChange}
//                 className="h-4 w-4 rounded border-input accent-emerald-600"
//               />
//               Publish course (`IsPublished`)
//             </label>

//             <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
//               <input
//                 type="checkbox"
//                 name="IsFeatured"
//                 checked={formData.IsFeatured}
//                 onChange={handleChange}
//                 className="h-4 w-4 rounded border-input accent-emerald-600"
//               />
//               Feature on landing page (`IsFeatured`)
//             </label>
//           </div>
//         </CardContent>

//         <CardFooter className="flex items-center justify-end gap-2 border-t bg-muted/20 py-4">
//           {onCancel && (
//             <Button
//               type="button"
//               variant="outline"
//               size="sm"
//               onClick={onCancel}
//               disabled={isSubmitting}
//             >
//               <X className="mr-1.5 h-3.5 w-3.5" />
//               Cancel
//             </Button>
//           )}
//           <Button
//             type="submit"
//             size="sm"
//             disabled={isSubmitting}
//             className="bg-emerald-600 text-white hover:bg-emerald-700"
//           >
//             <Save className="mr-1.5 h-3.5 w-3.5" />
//             {isSubmitting ? "Saving..." : submitLabel}
//           </Button>
//         </CardFooter>
//       </form>
//     </Card>
//   );
// } 

import { useEffect, useState } from "react";
import { Star, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

const TOKEN_KEY = "syntaxcraft_token";

export default function ReviewForm({
  courseId,
  existingReview = null,
  onReviewSubmitted,
}) {
  const [rating, setRating] = useState(existingReview?.Rating || 5);
  const [comment, setComment] = useState(existingReview?.Comment || "");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setRating(existingReview?.Rating || 5);
    setComment(existingReview?.Comment || "");
  }, [existingReview]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) {
      setError("Please log in to submit a review.");
      return;
    }

    if (!Number.isInteger(Number(rating)) || rating < 1 || rating > 5) {
      setError("Please select a rating between 1 and 5 stars.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await fetch(
        `${API_BASE_URL}/courses/${courseId}/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            Rating: Number(rating),
            Comment: comment.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to submit your review.");
      }

      setMessage(data.message || "Your review was submitted successfully.");

      if (data.review) {
        setComment(data.review.Comment || "");
        setRating(Number(data.review.Rating) || 5);
        onReviewSubmitted?.(data.review);
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {existingReview ? "Update Your Review" : "Write a Review"}
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium">
              Your Rating
            </p>

            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5 stars`}
                  aria-pressed={rating === value}
                  className="rounded-sm transition hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <Star
                    className={`h-7 w-7 ${
                      value <= rating
                        ? "fill-yellow-400 text-yellow-400"
                        : "text-muted-foreground/40"
                    }`}
                  />
                </button>
              ))}

              <span className="ml-2 text-sm text-muted-foreground">
                {rating}/5
              </span>
            </div>
          </div>

          <div>
            <label
              htmlFor="review-comment"
              className="mb-2 block text-sm font-medium"
            >
              Your Comment (Optional)
            </label>

            <Textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your experience with this course..."
              rows={4}
              maxLength={2000}
            />

            <p className="mt-1 text-right text-xs text-muted-foreground">
              {comment.length}/2000 characters
            </p>
          </div>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          {message && (
            <p role="status" className="text-sm text-green-600">
              {message}
            </p>
          )}

          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            <Send className="mr-2 h-4 w-4" />
            {loading
              ? "Submitting..."
              : existingReview
                ? "Update Review"
                : "Submit Review"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
