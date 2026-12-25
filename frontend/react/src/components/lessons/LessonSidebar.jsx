import { useState, useMemo } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  Code2,
  FileText,
  HelpCircle,
  Lock,
  PlayCircle,
} from "lucide-react";

import { Badge } from "../ui/badge";

function getLessonIcon(type, isCompleted, isLocked) {
  if (isLocked) return Lock;
  if (isCompleted) return CheckCircle2;

  const normalized = String(type || "").toLowerCase();
  if (normalized.includes("quiz")) return HelpCircle;
  if (normalized.includes("lab") || normalized.includes("code")) return Code2;
  if (normalized.includes("video")) return PlayCircle;
  return FileText;
}

export default function LessonSidebar({
  courseTitle = "Course Curriculum",
  modules = [],
  lessons = [],
  activeLessonId = null,
  completedLessonIds = [],
  onSelectLesson = () => {},
}) {
  // Normalize either grouped modules [{ id, title, lessons: [...] }] or a flat lessons array
  const normalizedModules = useMemo(() => {
    if (modules && modules.length > 0) {
      return modules.map((mod, idx) => ({
        id: mod.ModuleID ?? mod.id ?? `mod-${idx}`,
        title: mod.Title ?? mod.title ?? `Module ${idx + 1}`,
        lessons: mod.lessons ?? mod.Lessons ?? [],
      }));
    }

    return [
      {
        id: "all-lessons",
        title: "Lessons",
        lessons: lessons || [],
      },
    ];
  }, [modules, lessons]);

  const [collapsedModules, setCollapsedModules] = useState({});

  const completedSet = useMemo(
    () => new Set(completedLessonIds.map((id) => String(id))),
    [completedLessonIds]
  );

  const { totalLessons, completedCount, progressPercent } = useMemo(() => {
    const allItems = normalizedModules.flatMap((m) => m.lessons);
    const total = allItems.length;
    const done = allItems.filter((item) =>
      completedSet.has(String(item.LessonID ?? item.id))
    ).length;

    return {
      totalLessons: total,
      completedCount: done,
      progressPercent: total > 0 ? Math.round((done / total) * 100) : 0,
    };
  }, [normalizedModules, completedSet]);

  const toggleModule = (moduleId) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleId]: !prev[moduleId],
    }));
  };

  return (
    <aside className="flex flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs">
      {/* Header & Overall Course Progress */}
      <div className="border-b bg-muted/20 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="line-clamp-2 text-sm font-bold tracking-tight text-foreground">
            {courseTitle}
          </h2>
          <Badge
            variant="secondary"
            className="shrink-0 border-emerald-200 bg-emerald-50 text-[11px] font-semibold text-emerald-700"
          >
            {progressPercent}%
          </Badge>
        </div>

        <div className="mt-3 space-y-1.5">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              style={{ width: `${progressPercent}%` }}
              className="h-full rounded-full bg-emerald-600 transition-all duration-300"
            />
          </div>
          <p className="text-[11px] text-muted-foreground">
            {completedCount} of {totalLessons}{" "}
            {totalLessons === 1 ? "lesson" : "lessons"} completed
          </p>
        </div>
      </div>

      {/* Modules & Lesson List */}
      <div className="max-h-[70vh] divide-y overflow-y-auto">
        {normalizedModules.every((m) => m.lessons.length === 0) ? (
          <div className="p-6 text-center text-xs text-muted-foreground">
            No lessons added to this course yet.
          </div>
        ) : (
          normalizedModules.map((mod) => {
            const isCollapsed = Boolean(collapsedModules[mod.id]);
            const showModuleHeader = normalizedModules.length > 1;

            return (
              <div key={mod.id}>
                {showModuleHeader && (
                  <button
                    type="button"
                    onClick={() => toggleModule(mod.id)}
                    className="flex w-full items-center justify-between gap-2 bg-muted/30 px-4 py-2.5 text-left text-xs font-semibold text-foreground hover:bg-muted/60"
                  >
                    <span className="truncate">{mod.title}</span>
                    {isCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                )}

                {!isCollapsed && (
                  <ul className="divide-y divide-border/50">
                    {mod.lessons.map((item, idx) => {
                      const lessonId = item.LessonID ?? item.id ?? idx;
                      const title =
                        item.Title ?? item.title ?? `Lesson ${idx + 1}`;
                      const duration = item.Duration ?? item.duration ?? "";
                      const type = item.Type ?? item.type ?? "Lesson";
                      const isLocked = Boolean(item.IsLocked ?? item.isLocked);
                      const isCompleted = completedSet.has(String(lessonId));
                      const isActive =
                        String(lessonId) === String(activeLessonId);

                      const Icon = getLessonIcon(type, isCompleted, isLocked);

                      return (
                        <li key={lessonId}>
                          <button
                            type="button"
                            disabled={isLocked}
                            onClick={() => onSelectLesson(item)}
                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors ${
                              isActive
                                ? "bg-emerald-50/90 text-emerald-950"
                                : "hover:bg-muted/50"
                            } ${isLocked ? "cursor-not-allowed opacity-55" : ""}`}
                          >
                            <Icon
                              className={`mt-0.5 h-4 w-4 shrink-0 ${
                                isCompleted
                                  ? "text-emerald-600"
                                  : isActive
                                    ? "text-emerald-600"
                                    : "text-muted-foreground"
                              }`}
                            />

                            <div className="min-w-0 flex-1">
                              <p
                                className={`line-clamp-2 text-xs leading-snug ${
                                  isActive
                                    ? "font-semibold text-emerald-900"
                                    : "font-medium text-foreground"
                                }`}
                              >
                                {title}
                              </p>

                              <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
                                <span>{type}</span>
                                {duration && (
                                  <>
                                    <span>•</span>
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3" />
                                      {typeof duration === "number"
                                        ? `${duration}m`
                                        : duration}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>

                            {!isCompleted && !isLocked && !isActive && (
                              <Circle className="mt-1 h-2.5 w-2.5 shrink-0 text-muted-foreground/40" />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}