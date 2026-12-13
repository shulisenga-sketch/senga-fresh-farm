import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/format";

interface PaginationProps {
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
  className?: string;
}

export function Pagination({ page, totalPages, onPage, className }: PaginationProps) {
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (value) => value === 1 || value === totalPages || Math.abs(value - page) <= 1,
  );

  return (
    <nav aria-label="Pagination" className={cn("flex items-center justify-center gap-1.5", className)}>
      <button
        onClick={() => onPage(page - 1)}
        disabled={page <= 1}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-forest-300 hover:text-forest-700 disabled:opacity-35"
        aria-label="Previous page"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      {pages.map((value, index) => {
        const previous = pages[index - 1];
        const gap = previous && value - previous > 1;
        return (
          <span key={value} className="flex items-center gap-1.5">
            {gap && <span className="px-1 text-stone-400">…</span>}
            <button
              onClick={() => onPage(value)}
              aria-current={value === page ? "page" : undefined}
              className={cn(
                "flex h-10 min-w-10 items-center justify-center rounded-full px-3 text-sm font-bold transition",
                value === page
                  ? "bg-forest-700 text-white shadow-sm"
                  : "bg-white text-stone-600 hover:bg-forest-50 hover:text-forest-700",
              )}
            >
              {value}
            </button>
          </span>
        );
      })}
      <button
        onClick={() => onPage(page + 1)}
        disabled={page >= totalPages}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600 transition hover:border-forest-300 hover:text-forest-700 disabled:opacity-35"
        aria-label="Next page"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}
