import { Link, Outlet } from "react-router-dom";
import { ArrowLeft, Code2, ShieldCheck, Terminal } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../components/ui/card";

export default function AuthLayout({
  children = null,
  title = "Welcome back",
  subtitle = "Sign in to continue your courses, sandboxes, and progress.",
  backTo = "/",
  backLabel = "Back to SyntaxCraft",
}) {
  const formContent = children ?? <Outlet />;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-muted/30 text-foreground">
      {/* Top Bar */}
      <header className="border-b bg-background/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5 text-foreground">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Code2 className="h-4 w-4" />
            </div>
            <span className="text-base font-bold tracking-tight">
              LearnTech
            </span>
          </Link>

          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{backLabel}</span>
          </Link>
        </div>
      </header>

      {/* Centered Auth Container */}
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <Card className="border-border/80 shadow-sm">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl font-bold tracking-tight sm:text-2xl">
              {title}
            </CardTitle>
            {subtitle && (
              <CardDescription className="text-xs leading-relaxed sm:text-sm">
                {subtitle}
              </CardDescription>
            )}
          </CardHeader>

          <CardContent>{formContent}</CardContent>
        </Card>

        {/* Subtle Platform Reassurance Footer */}
        <div className="mt-6 flex items-center justify-center gap-5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-emerald-600" />
            Interactive Code Sandbox
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Role-Based Learning
          </span>
        </div>
      </main>

      {/* Minimal Auth Footer */}
      <footer className="border-t bg-background py-4 text-center text-xs text-muted-foreground">
        SyntaxCraft Learning Platform
      </footer>
    </div>
  );
}