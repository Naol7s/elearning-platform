// import { BookOpen } from "lucide-react";

// import CourseCard from "./CourseCard";
// import { Button } from "../ui/button";
// import { Card, CardContent } from "../ui/card";

// function CourseCardSkeleton() {
//   return (
//     <Card className="overflow-hidden">
//       <div className="aspect-video w-full animate-pulse bg-muted" />
//       <div className="space-y-3 p-5">
//         <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
//         <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />
//         <div className="space-y-1.5">
//           <div className="h-3 w-full animate-pulse rounded bg-muted" />
//           <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
//         </div>
//         <div className="h-8 w-full animate-pulse rounded bg-muted pt-2" />
//       </div>
//     </Card>
//   );
// }

// export default function CourseGrid({
//   courses = [],
//   isLoading = false,
//   skeletonCount = 4,
//   actionLabel = "Start Course",
//   emptyTitle = "No courses found",
//   emptyDescription = "Try adjusting your search or filter criteria to see available courses.",
//   onResetFilters = null,
// }) {
//   if (isLoading) {
//     return (
//       <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
//         {Array.from({ length: skeletonCount }).map((_, index) => (
//           <CourseCardSkeleton key={index} />
//         ))}
//       </div>
//     );
//   }

//   if (!courses || courses.length === 0) {
//     return (
//       <Card>
//         <CardContent className="flex flex-col items-center justify-center py-14 text-center">
//           <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
//             <BookOpen className="h-6 w-6" />
//           </div>
//           <h3 className="text-base font-semibold text-foreground">
//             {emptyTitle}
//           </h3>
//           <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
//             {emptyDescription}
//           </p>
//           {onResetFilters && (
//             <Button
//               type="button"
//               variant="outline"
//               size="sm"
//               onClick={onResetFilters}
//               className="mt-4"
//             >
//               Reset Filters
//             </Button>
//           )}
//         </CardContent>
//       </Card>
//     );
//   }

//   return (
//     <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
//       {courses.map((course, index) => (
//         <CourseCard
//           key={course.CourseID ?? course.id ?? index}
//           course={course}
//           actionLabel={actionLabel}
//         />
//       ))}
//     </div>
//   );
// }

import { BookOpen } from "lucide-react";

import CourseCard from "./CourseCard";
import { Button } from "../ui/button";
import { Card, CardContent } from "../ui/card";

function CourseCardSkeleton() {
  return (
    <Card className="overflow-hidden" aria-hidden="true">
      <div className="aspect-video w-full animate-pulse bg-muted" />

      <div className="space-y-3 p-5">
        <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-5 w-4/5 animate-pulse rounded bg-muted" />

        <div className="space-y-1.5">
          <div className="h-3 w-full animate-pulse rounded bg-muted" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-muted" />
        </div>

        <div className="h-8 w-full animate-pulse rounded bg-muted" />
      </div>
    </Card>
  );
}

export default function CourseGrid({
  courses = [],
  isLoading = false,
  skeletonCount = 4,
  actionLabel = "Start Course",
  emptyTitle = "No courses found",
  emptyDescription = "Try adjusting your search or filter criteria to see available courses.",
  onResetFilters = null,
}) {
  // Loading state
  if (isLoading) {
    return (
      <div
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        role="status"
        aria-label="Loading courses"
      >
        {Array.from({
          length: Math.max(1, skeletonCount),
        }).map((_, index) => (
          <CourseCardSkeleton key={index} />
        ))}

        <span className="sr-only">Loading courses...</span>
      </div>
    );
  }

  // Empty state
  if (!Array.isArray(courses) || courses.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
            <BookOpen className="h-6 w-6" />
          </div>

          <h3 className="text-base font-semibold text-foreground">
            {emptyTitle}
          </h3>

          <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {emptyDescription}
          </p>

          {onResetFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetFilters}
              className="mt-4"
            >
              Reset Filters
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  // Display courses
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {courses.map((course, index) => (
        <CourseCard
          key={course.CourseID ?? course.id ?? index}
          course={course}
          actionLabel={actionLabel}
        />
      ))}
    </div>
  );
}
