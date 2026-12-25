import { Loader2 } from "lucide-react";

export default function Loading({
  message = "Loading...",
  fullScreen = false,
  className = "",
}) {
  const content = (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-center ${className}`}
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      {message && (
        <p className="text-sm font-medium text-muted-foreground">{message}</p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-xs">
        {content}
      </div>
    );
  }

  return (
    <div className="flex min-h-[220px] w-full items-center justify-center py-10">
      {content}
    </div>
  );
}