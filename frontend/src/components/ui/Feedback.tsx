import type { ReactNode } from "react";
import { AlertCircle, Inbox, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/format";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-5 w-5 animate-spin", className)} aria-hidden="true" />;
}

export function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-live="polite">
      <Spinner className="h-6 w-6 text-leaf-600" />
      <span className="sr-only">Loading page…</span>
    </div>
  );
}

export function LoadingState({ label = "Loading…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex min-h-56 flex-col items-center justify-center gap-3 text-stone-500", className)}>
      <Spinner className="h-6 w-6 text-leaf-600" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  className,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-56 flex-col items-center justify-center px-6 text-center", className)}>
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="font-sans text-lg font-bold text-forest-900">{title}</h3>
      {message && <p className="mt-2 max-w-md text-sm leading-6 text-stone-500">{message}</p>}
      {onRetry && (
        <button onClick={onRetry} className="btn-outline mt-5 min-h-10 px-5 py-2 text-xs">
          <RotateCcw className="h-3.5 w-3.5" />
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  message,
  action,
  icon,
  className,
}: {
  title: string;
  message?: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-5 py-16 text-center", className)}>
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-forest-50 text-forest-600">
        {icon ?? <Inbox className="h-7 w-7" />}
      </div>
      <h3 className="font-display text-2xl font-semibold text-forest-900">{title}</h3>
      {message && <p className="mt-3 max-w-md text-sm leading-7 text-stone-500">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
