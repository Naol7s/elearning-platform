import { Menu, Plus } from "lucide-react";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";

export default function Header({
  title = "Dashboard",
  description = "",
  badgeText = "",
  onOpenSidebar = null,
  actionLabel = "",
  onAction = null,
  actionIcon: ActionIcon = Plus,
  rightContent = null,
}) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-xs">
      <div className="flex min-h-16 flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Left: Mobile Sidebar Toggle + Page Title */}
        <div className="flex items-center gap-3">
          {onOpenSidebar && (
            <button
              type="button"
              onClick={onOpenSidebar}
              aria-label="Open navigation menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-2xl">
                {title}
              </h1>
              {badgeText && (
                <Badge
                  variant="secondary"
                  className="border-emerald-200 bg-emerald-50 text-[11px] font-medium text-emerald-700"
                >
                  {badgeText}
                </Badge>
              )}
            </div>

            {description && (
              <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Right: Custom Controls or Primary CTA Button */}
        {(rightContent || (actionLabel && onAction)) && (
          <div className="flex items-center gap-2.5">
            {rightContent}

            {actionLabel && onAction && (
              <Button
                type="button"
                size="sm"
                onClick={onAction}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {ActionIcon && <ActionIcon className="mr-1.5 h-4 w-4" />}
                {actionLabel}
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}