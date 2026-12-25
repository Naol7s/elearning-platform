// import { useState } from "react";
// import { Link } from "react-router-dom";
// import { ArrowRight, Clock, Code2, Sparkles } from "lucide-react";

// import { Button } from "../ui/button";
// import { Badge } from "../ui/badge";
// import {
//   Card,
//   CardContent,
//   CardDescription,
//   CardFooter,
//   CardHeader,
//   CardTitle,
// } from "../ui/card";

// export default function CourseCard({ course, actionLabel = "Start Course" }) {
//   const [imgError, setImgError] = useState(false);

//   const id = course.CourseID ?? course.id;
//   const title = course.Title ?? course.title ?? "Untitled Course";
//   const description = course.Description ?? course.summary ?? "";
//   const thumbnail = course.Thumbnail ?? course.image ?? course.thumbnail ?? "";
//   const difficulty = course.Difficulty ?? course.level ?? "Beginner";
//   const duration = course.EstimatedDuration ?? course.duration;
//   const categoryLabel =
//     course.CategoryName ??
//     course.subject ??
//     (course.CategoryID ? `Category #${course.CategoryID}` : "Course");
//   const isFeatured = Boolean(course.IsFeatured ?? course.featured);

//   const formattedDuration =
//     typeof duration === "number" ? `${duration} hrs` : duration || "Self-paced";

//   return (
//     <Card className="group flex flex-col justify-between overflow-hidden transition-shadow hover:shadow-md">
//       <div>
//         {/* Thumbnail from course.Thumbnail */}
//         <div className="relative aspect-video w-full overflow-hidden border-b bg-muted">
//           {thumbnail && !imgError ? (
//             <img
//               src={thumbnail}
//               alt={title}
//               onError={() => setImgError(true)}
//               className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
//             />
//           ) : (
//             <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-emerald-400">
//               <Code2 className="h-8 w-8 opacity-85" />
//               <span className="mt-1.5 text-[11px] font-medium tracking-wide uppercase text-slate-300">
//                 {categoryLabel}
//               </span>
//             </div>
//           )}

//           <Badge
//             variant="secondary"
//             className="absolute top-2.5 left-2.5 bg-background/90 text-emerald-700 backdrop-blur-sm"
//           >
//             {categoryLabel}
//           </Badge>

//           {isFeatured && (
//             <Badge className="absolute top-2.5 right-2.5 bg-emerald-600 text-white hover:bg-emerald-600">
//               <Sparkles className="mr-1 h-3 w-3" />
//               Featured
//             </Badge>
//           )}
//         </div>

//         <CardHeader className="pb-3">
//           <div className="mb-1 flex items-center justify-between gap-2">
//             <span className="text-xs font-medium text-muted-foreground">
//               {difficulty}
//             </span>
//           </div>
//           <CardTitle className="text-lg leading-snug">{title}</CardTitle>
//           <CardDescription className="line-clamp-3 text-xs leading-relaxed">
//             {description}
//           </CardDescription>
//         </CardHeader>
//       </div>

//       <div>
//         <CardContent className="pt-0">
//           <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
//             <span className="flex items-center gap-1">
//               <Clock className="h-3.5 w-3.5" />
//               {formattedDuration}
//             </span>
//           </div>
//         </CardContent>

//         <CardFooter className="pt-0">
//           <Button
//             className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
//             size="sm"
//             asChild
//           >
//             <Link to={`/courses/${id}`}>
//               {actionLabel}
//               <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
//             </Link>
//           </Button>
//         </CardFooter>
//       </div>
//     </Card>
//   );
// }

import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Clock, Code2, Sparkles } from "lucide-react";

import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "../ui/card";

export default function CourseCard({
  course = {},
  actionLabel = "Start Course",
}) {
  const [imgError, setImgError] = useState(false);

  const id = course.CourseID ?? course.id;

  const title =
    course.Title ??
    course.title ??
    "Untitled Course";

  const description =
    course.Description ??
    course.summary ??
    course.description ??
    "Explore this course and start learning new skills.";

  const thumbnail =
    course.Thumbnail ??
    course.thumbnail ??
    course.image ??
    "";

  const difficulty =
    course.Difficulty ??
    course.level ??
    "Beginner";

  const duration =
    course.EstimatedDuration ??
    course.duration;

  const categoryLabel =
    course.CategoryName ??
    course.subject ??
    (course.CategoryID
      ? `Category #${course.CategoryID}`
      : "Course");

  const isFeatured = Boolean(
    course.IsFeatured ?? course.featured
  );

  const formattedDuration =
    typeof duration === "number"
      ? `${duration} hrs`
      : duration || "Self-paced";

  const hasValidId = id !== undefined && id !== null;

  return (
    <Card className="group flex flex-col justify-between overflow-hidden transition-shadow hover:shadow-md">
      <div>
        {/* Course thumbnail */}
        <div className="relative aspect-video w-full overflow-hidden border-b bg-muted">
          {thumbnail && !imgError ? (
            <img
              src={thumbnail}
              alt={`${title} course thumbnail`}
              loading="lazy"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-emerald-400">
              <Code2 className="h-8 w-8 opacity-85" />

              <span className="mt-1.5 text-[11px] font-medium tracking-wide uppercase text-slate-300">
                {categoryLabel}
              </span>
            </div>
          )}

          {/* Category badge */}
          <Badge
            variant="secondary"
            className="absolute top-2.5 left-2.5 bg-background/90 text-emerald-700 backdrop-blur-sm"
          >
            {categoryLabel}
          </Badge>

          {/* Featured badge */}
          {isFeatured && (
            <Badge className="absolute top-2.5 right-2.5 bg-emerald-600 text-white hover:bg-emerald-600">
              <Sparkles className="mr-1 h-3 w-3" />
              Featured
            </Badge>
          )}
        </div>

        {/* Course information */}
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              {difficulty}
            </span>
          </div>

          <CardTitle className="text-lg leading-snug line-clamp-2">
            {title}
          </CardTitle>

          <CardDescription className="line-clamp-3 text-xs leading-relaxed">
            {description}
          </CardDescription>
        </CardHeader>
      </div>

      {/* Course footer */}
      <div>
        <CardContent className="pt-0">
          <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formattedDuration}
            </span>
          </div>
        </CardContent>

        <CardFooter className="pt-0">
          {hasValidId ? (
            <Button
              className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
              size="sm"
              asChild
            >
              <Link to={`/courses/${id}`}>
                {actionLabel}
                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
          ) : (
            <Button
              className="w-full"
              size="sm"
              disabled
            >
              Course unavailable
            </Button>
          )}
        </CardFooter>
      </div>
    </Card>
  );
}
