// import { Search, X } from "lucide-react";
// import { Button } from "../ui/button";
// import { Badge } from "../ui/badge";

// const DEFAULT_CATEGORIES = [
//   { id: "all", label: "All" },
//   { id: "1", label: "Web & Frontend" },
//   { id: "2", label: "Backend & APIs" },
//   { id: "3", label: "JavaScript & DOM" },
//   { id: "4", label: "Databases" },
// ];

// const DIFFICULTIES = ["All", "Beginner", "Intermediate", "Advanced"];

// export default function CourseFilter({
//   searchQuery = "",
//   onSearchChange = () => {},
//   selectedCategory = "all",
//   onSelectCategory = () => {},
//   selectedDifficulty = "All",
//   onSelectDifficulty = () => {},
//   categories = DEFAULT_CATEGORIES,
//   totalResults = 0,
// }) {
//   const hasActiveFilters =
//     searchQuery.trim() !== "" ||
//     selectedCategory !== "all" ||
//     selectedDifficulty !== "All";

//   const handleReset = () => {
//     onSearchChange("");
//     onSelectCategory("all");
//     onSelectDifficulty("All");
//   };

//   return (
//     <div className="space-y-4 rounded-xl border bg-card p-4 shadow-xs">
//       {/* Top row: Search + Difficulty + Reset */}
//       <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
//         <div className="relative flex-1">
//           <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
//           <input
//             type="text"
//             value={searchQuery}
//             onChange={(e) => onSearchChange(e.target.value)}
//             placeholder="Search courses by title, topic, or objective..."
//             className="h-9 w-full rounded-md border bg-background pr-8 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none"
//           />
//           {searchQuery && (
//             <button
//               type="button"
//               onClick={() => onSearchChange("")}
//               aria-label="Clear search"
//               className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
//             >
//               <X className="h-3.5 w-3.5" />
//             </button>
//           )}
//         </div>

//         <div className="flex flex-wrap items-center gap-2">
//           <label
//             htmlFor="course-difficulty"
//             className="text-xs font-medium text-muted-foreground"
//           >
//             Level:
//           </label>
//           <select
//             id="course-difficulty"
//             value={selectedDifficulty}
//             onChange={(e) => onSelectDifficulty(e.target.value)}
//             className="h-9 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground focus:border-emerald-500 focus:outline-none"
//           >
//             {DIFFICULTIES.map((level) => (
//               <option key={level} value={level}>
//                 {level}
//               </option>
//             ))}
//           </select>

//           {hasActiveFilters && (
//             <Button
//               type="button"
//               variant="ghost"
//               size="sm"
//               onClick={handleReset}
//               className="h-9 text-xs text-muted-foreground hover:text-foreground"
//             >
//               <X className="mr-1 h-3.5 w-3.5" />
//               Reset
//             </Button>
//           )}
//         </div>
//       </div>

//       {/* Bottom row: Category pills + count */}
//       <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
//         <div className="flex flex-wrap items-center gap-1.5">
//           {categories.map((cat) => {
//             const active = String(selectedCategory) === String(cat.id);
//             return (
//               <button
//                 key={cat.id}
//                 type="button"
//                 onClick={() => onSelectCategory(cat.id)}
//                 className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
//                   active
//                     ? "bg-emerald-600 text-white"
//                     : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
//                 }`}
//               >
//                 {cat.label}
//               </button>
//             );
//           })}
//         </div>

//         <Badge variant="outline" className="text-xs font-normal">
//           {totalResults} {totalResults === 1 ? "course" : "courses"} found
//         </Badge>
//       </div>
//     </div>
//   );
// }

import { Search, X } from "lucide-react";

import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

const DIFFICULTIES = [
  "All",
  "Beginner",
  "Intermediate",
  "Advanced",
];

const DEFAULT_CATEGORIES = [
  { id: "all", label: "All" },
  { id: "1", label: "HTML" },
  { id: "2", label: "CSS" },
  { id: "3", label: "JavaScript" },
  { id: "4", label: "React" },
  { id: "5", label: "Node.js" },
  { id: "6", label: "MySQL" },
  { id: "7", label: "Python" },
  { id: "8", label: "Git/GitHub" },
];

export default function CourseFilter({
  searchQuery = "",
  onSearchChange = () => {},
  selectedCategory = "all",
  onSelectCategory = () => {},
  selectedDifficulty = "All",
  onSelectDifficulty = () => {},
  categories = DEFAULT_CATEGORIES,
  totalResults = 0,
}) {
  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    String(selectedCategory) !== "all" ||
    selectedDifficulty !== "All";

  const handleReset = () => {
    onSearchChange("");
    onSelectCategory("all");
    onSelectDifficulty("All");
  };

  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 shadow-xs">

      {/* Search and Difficulty Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search courses by title, topic, or objective..."
            aria-label="Search courses"
            className="h-9 w-full rounded-md border bg-background pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />

          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="Clear course search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Difficulty Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="course-difficulty"
            className="text-xs font-medium text-muted-foreground"
          >
            Level:
          </label>

          <select
            id="course-difficulty"
            value={selectedDifficulty}
            onChange={(e) => onSelectDifficulty(e.target.value)}
            className="h-9 rounded-md border bg-background px-2.5 text-xs font-medium text-foreground focus:border-emerald-500 focus:outline-none"
          >
            {DIFFICULTIES.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-9 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="mr-1 h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Category Filters and Result Count */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((category) => {
            const isActive =
              String(selectedCategory) === String(category.id);

            return (
              <button
                key={category.id}
                type="button"
                onClick={() => onSelectCategory(category.id)}
                aria-pressed={isActive}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>

        <Badge variant="outline" className="text-xs font-normal">
          {totalResults}{" "}
          {totalResults === 1 ? "course" : "courses"} found
        </Badge>

      </div>
    </div>
  );
}
