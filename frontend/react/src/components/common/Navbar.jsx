
import { useRef, useEffect } from "react";
import { Link } from "react-router-dom";

import {
  Search,
  Code2,
  Menu,
  LayoutDashboard,
  LogOut,
  User,
  BookOpen,
  Home,
  Info,
  Mail,
} from "lucide-react";

import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Separator } from "../ui/separator";

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "../ui/sheet";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

// Normalize user role
function normalizeRole(user) {
  const role = String(
    user?.RoleName ??
      user?.roleName ??
      user?.role ??
      user?.Role ??
      ""
  )
    .trim()
    .toLowerCase();

  if (role === "instructor") return "instructor";
  if (role === "student") return "student";

  if (role === "admin" || role === "administrator") {
    return "admin";
  }

  return "";
}

// Get dashboard URL based on role
function getDashboardPath(role) {
  switch (role) {
    case "instructor":
      return "/instructor";
    case "student":
      return "/student";
    case "admin":
      return "/admin";
    default:
      return "/";
  }
}

// Public navigation links
const publicLinks = [
  { label: "Home", path: "/", icon: Home },
  { label: "Courses", path: "/courses", icon: BookOpen },
  { label: "About", path: "/about", icon: Info },
  { label: "Contact", path: "/contact", icon: Mail },
];

export default function Navbar({
  currentUser = null,
  onLogout = () => {},
  searchQuery = "",
  onSearchChange = () => {},
}) {
  const searchInputRef = useRef(null);

  // Keyboard shortcut: Ctrl + K or Command + K
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // User information
  const userName =
    currentUser?.name ||
    currentUser?.FullName ||
    currentUser?.fullName ||
    currentUser?.email?.split("@")[0] ||
    currentUser?.Email?.split("@")[0] ||
    "User";

  const userEmail =
    currentUser?.email ||
    currentUser?.Email ||
    "";

  const userRole = normalizeRole(currentUser);
  const dashboardPath = getDashboardPath(userRole);

  const dashboardLabel =
    userRole === "instructor"
      ? "Instructor Dashboard"
      : userRole === "admin"
        ? "Admin Dashboard"
        : "Student Dashboard";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white text-gray-900 shadow-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">

        {/* LOGO */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 font-bold"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
            {/* <Code2 className="h-5 w-5" /> */}
          </div>

          <span className="text-lg tracking-tight">
            Learn<span className="text-emerald-600">Tech</span>
          </span>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <nav className="hidden items-center gap-1 lg:flex">
          {publicLinks.map((item) => {
            const Icon = item.icon;

            return (
              <Button
                key={item.path}
                variant="ghost"
                size="sm"
                asChild
              >
                <Link to={item.path}>
                  <Icon className="mr-2 h-4 w-4" />
                  {item.label}
                </Link>
              </Button>
            );
          })}

          {currentUser && (
            <Button variant="ghost" size="sm" asChild>
              <Link to={dashboardPath}>
                <LayoutDashboard className="mr-2 h-4 w-4" />
                {dashboardLabel}
              </Link>
            </Button>
          )}
        </nav>

        {/* DESKTOP SEARCH */}
        {/* <div className="relative hidden max-w-xs flex-1 xl:block">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

          <Input
            ref={searchInputRef}
            type="search"
            value={searchQuery}
            onChange={(event) =>
              onSearchChange(event.target.value)
            }
            placeholder="Search courses..."
            className="h-9 border-gray-200 bg-white pl-9 text-gray-900"
          />
        </div> */}

        {/* AUTHENTICATION */}
        <div className="flex items-center gap-2">

          {currentUser ? (
            <DropdownMenu>
              <DropdownMenuTrigger
                className="inline-flex h-9 items-center gap-2 rounded-md border border-gray-200 bg-white px-3 text-sm font-medium text-gray-900 hover:bg-gray-100"
              >
                <User className="h-4 w-4" />

                <span className="hidden sm:inline">
                  {userName}
                </span>

                <Badge variant="secondary" className="capitalize">
                  {userRole || "User"}
                </Badge>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-56 bg-white text-gray-900"
              >
                <DropdownMenuLabel>
                  <div className="flex flex-col">
                    <span>{userName}</span>
                    <span className="text-xs font-normal text-gray-500">
                      {userEmail}
                    </span>
                  </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  render={<Link to={dashboardPath} />}
                >
                  <LayoutDashboard className="mr-2 h-4 w-4" />
                  {dashboardLabel}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  onClick={onLogout}
                  className="text-red-600"
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Log in</Link>
              </Button>

              <Button
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                asChild
              >
                <Link to="/register">Get Started</Link>
              </Button>
            </div>
          )}

          {/* MOBILE NAVIGATION */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="border-gray-200 bg-white text-gray-900 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="right"
              className="w-80 bg-white text-gray-900"
            >
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2 text-gray-900">
                  {/* <Code2 className="h-5 w-5 text-emerald-600" /> */}
                  LearnTeck
                </SheetTitle>
              </SheetHeader>

              <div className="mt-6 flex flex-col gap-4">

                {/* MOBILE SEARCH */}
                {/* <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

                  <Input
                    value={searchQuery}
                    onChange={(event) =>
                      onSearchChange(event.target.value)
                    }
                    placeholder="Search courses..."
                    className="border-gray-200 bg-white pl-9 text-gray-900"
                  />
                </div> */}

                {/* MOBILE PUBLIC LINKS */}
                <nav className="flex flex-col gap-1">
                  {publicLinks.map((item) => {
                    const Icon = item.icon;

                    return (
                      <Button
                        key={item.path}
                        variant="ghost"
                        className="justify-start text-gray-900"
                        asChild
                      >
                        <Link to={item.path}>
                          <Icon className="mr-2 h-4 w-4" />
                          {item.label}
                        </Link>
                      </Button>
                    );
                  })}

                  {currentUser && (
                    <Button
                      variant="ghost"
                      className="justify-start text-gray-900"
                      asChild
                    >
                      <Link to={dashboardPath}>
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        {dashboardLabel}
                      </Link>
                    </Button>
                  )}
                </nav>

                <Separator />

                {/* MOBILE AUTHENTICATION */}
                {!currentUser ? (
                  <div className="flex flex-col gap-2">
                    <Button variant="outline" asChild>
                      <Link to="/login">Log in</Link>
                    </Button>

                    <Button
                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                      asChild
                    >
                      <Link to="/register">Create Account</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="px-2">
                      <p className="font-medium">{userName}</p>
                      <p className="text-xs text-gray-500">
                        {userEmail}
                      </p>

                      <Badge variant="secondary" className="mt-2 capitalize">
                        {userRole || "User"}
                      </Badge>
                    </div>

                    <Button
                      variant="outline"
                      onClick={onLogout}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Log out
                    </Button>
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
