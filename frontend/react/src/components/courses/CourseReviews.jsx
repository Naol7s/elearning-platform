
import { useCallback, useEffect, useState } from "react";
import { MessageSquare, RefreshCw } from "lucide-react";
import CourseRating from "./CourseRating";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5500/api";

export default function CourseReviews({ courseId }) {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    TotalReviews: 0,
    AverageRating: null,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchReviews = useCallback(async () => {
    if (!courseId) {
      setError("Course ID is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/courses/${courseId}/reviews`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load course reviews.");
      }

      setReviews(Array.isArray(data.reviews) ? data.reviews : []);

      setSummary({
        TotalReviews: Number(data.summary?.TotalReviews) || 0,
        AverageRating:
          data.summary?.AverageRating == null
            ? null
            : Number(data.summary.AverageRating),
      });
    } catch (err) {
      setError(err.message || "Unable to load reviews.");
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  return (
    <section className="space-y-6" id="course-reviews">
      <div>
        <h2 className="text-2xl font-bold">Student Reviews</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          See what students think about this course.
        </p>
      </div>

      {/* Rating summary */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground">
              Overall course rating
            </p>

            <div className="mt-2">
              <CourseRating
                averageRating={summary.AverageRating}
                totalReviews={summary.TotalReviews}
              />
            </div>
          </div>

          <div className="text-sm text-muted-foreground">
            Based on {summary.TotalReviews}{" "}
            {summary.TotalReviews === 1 ? "review" : "reviews"}
          </div>
        </CardContent>
      </Card>

      {/* Loading */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-lg bg-muted"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <p className="text-sm text-destructive">{error}</p>

            <Button variant="outline" onClick={fetchReviews}>
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Empty state */}
      {!loading && !error && reviews.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 p-8 text-center">
            <MessageSquare className="h-10 w-10 text-muted-foreground" />

            <h3 className="font-semibold">No reviews yet</h3>

            <p className="text-sm text-muted-foreground">
              Be the first student to share your experience with this course.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Review list */}
      {!loading && !error && reviews.length > 0 && (
        <div className="space-y-4">
          {reviews.map((review) => (
            <Card key={review.ReviewID}>
              <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold">
                      {review.ReviewerName || "Student"}
                    </h3>

                    <p className="text-xs text-muted-foreground">
                      {review.CreatedAt
                        ? new Date(review.CreatedAt).toLocaleDateString()
                        : "Date unavailable"}
                    </p>
                  </div>

                  <CourseRating
                    averageRating={review.Rating}
                    totalReviews={1}
                    size="small"
                  />
                </div>

                {review.Comment ? (
                  <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {review.Comment}
                  </p>
                ) : (
                  <p className="text-sm italic text-muted-foreground">
                    No written comment.
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
