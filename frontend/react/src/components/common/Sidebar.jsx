
import { NavLink, Link } from "react-router-dom";
import {
  Award,
  BarChart3,
  BookOpen,
  Code2,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Terminal,
  Users,
  UserCheck,
  X,
  BookMarked,
} from "lucide-react";

import { Badge } from "../ui/badge";
import { Button } from "../ui/button";

const ROLE_NAVIGATION = {
  student: [
    { label: "Dashboard", to: "/student", icon: LayoutDashboard },
    { label: "My Courses", to: "/student/my-courses", icon: BookOpen },
    { label: "My Progress", to: "/student/progress", icon: BarChart3 },
    { label: "Certificates", to: "/student/certificates", icon: Award },
    { label: "Profile", to: "/student/profile", icon: Users },
  ],

  instructor: [
    { label: "Dashboard", to: "/instructor", icon: LayoutDashboard },
    { label: "My Courses", to: "/instructor/my-courses", icon: BookOpen },
    { label: "Manage Courses", to: "/instructor/courses", icon: FolderKanban },
    // { label: "Create Course", to: "/instructor/create-course", icon: FilePlus2 },
    // { label: "Manage Lessons", to: "/instructor/lessons", icon: BookMarked },
    { label: "Student Progress", to: "/instructor/students", icon: BarChart3 },
    { label: "Settings", to: "/instructor/settings", icon: Settings },
  ],

  admin: [
    { label: "Dashboard", to: "/admin", icon: LayoutDashboard },
    { label: "Users & Roles", to: "/admin/users", icon: Users },
    {
      label: "Instructor Applications",
      to: "/admin/instructors",
      icon: UserCheck,
    },
    { label: "All Courses", to: "/admin/courses", icon: BookOpen },
    { label: "Categories", to: "/admin/categories", icon: ShieldCheck },
    { label: "Reports", to: "/admin/reports", icon: BarChart3 },
    { label: "Settings", to: "/admin/settings", icon: Settings },
  ],
};

const ROLE_LABELS = {
  student: "Student Portal",
  instructor: "Instructor Studio",
  admin: "Admin Console",
};

export default function Sidebar({
  role = "student",
  user = null,
  isOpen = false,
  onClose = () => {},
  onLogout = () => {},
}) {
  const normalizedRole = String(role).toLowerCase();

  const navItems =
    ROLE_NAVIGATION[normalizedRole] || ROLE_NAVIGATION.student;

  const roleBadge = ROLE_LABELS[normalizedRole] || "Portal";

  const displayName =
    user?.FullName || user?.name || "SyntaxCraft User";

  const displayEmail = user?.Email || user?.email || "";

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-card text-card-foreground">
      <div>
        <div className="flex h-16 items-center justify-between border-b px-5">
          <Link
            to="/"
            onClick={onClose}
            className="flex items-center gap-2.5 text-foreground"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Code2 className="h-4 w-4" />
            </div>

            <span className="text-base font-bold tracking-tight">
              SyntaxCraft
            </span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pb-2 pt-4">
          <Badge
            variant="secondary"
            className="border-emerald-200 bg-emerald-50 text-[11px] font-medium text-emerald-700"
          >
            {roleBadge}
          </Badge>
        </div>

        <nav className="space-y-1 px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/instructor" || item.to === "/student" || item.to === "/admin"}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t p-4">
        <div className="mb-3 rounded-lg bg-muted/50 px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-foreground">
            {displayName}
          </p>

          {displayEmail && (
            <p className="truncate text-[11px] text-muted-foreground">
              {displayEmail}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 justify-start text-xs"
            asChild
          >
            <Link
              to={`/${normalizedRole}/settings`}
              onClick={onClose}
            >
              <Settings className="mr-1.5 h-3.5 w-3.5" />
              Settings
            </Link>
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onLogout}
            title="Sign out"
            className="text-muted-foreground hover:text-red-600"
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r bg-card lg:block">
        {sidebarContent}
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={onClose}
          />

          <aside className="relative z-10 w-64 max-w-[80vw] border-r bg-card shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );

}
