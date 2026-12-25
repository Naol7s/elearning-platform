
import { Star } from "lucide-react";

export default function CourseRating({
  averageRating = null,
  totalReviews = 0,
  size = "default",
}) {
  const rating = Number(averageRating) || 0;
  const reviewCount = Number(totalReviews) || 0;

  const starSize =
    size === "small"
      ? "h-3.5 w-3.5"
      : "h-5 w-5";

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Star rating */}
      <div
        className="flex items-center gap-0.5"
        aria-label={`${rating.toFixed(1)} out of 5 stars`}
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${starSize} ${
              star <= Math.round(rating)
                ? "fill-yellow-400 text-yellow-400"
                : "text-muted-foreground/40"
            }`}
          />
        ))}
      </div>

      {/* Average rating */}
      <span className="font-semibold text-foreground">
        {reviewCount > 0 ? rating.toFixed(1) : "No ratings"}
      </span>

      {/* Total reviews */}
      <span className="text-sm text-muted-foreground">
        ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
      </span>
    </div>
  );
}
