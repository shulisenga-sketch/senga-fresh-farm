import { cn } from "@/lib/format";

interface LogoProps {
  light?: boolean;
  compact?: boolean;
  showTagline?: boolean;
  className?: string;
}

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label="SENGA FRESH FARM emblem" className={className}>
      <rect width="64" height="64" rx="17" fill="currentColor" className="text-forest-700" />
      <path
        d="M32 12c-9.5 6.2-15 13.9-15 22.2C17 42.2 22.4 48 32 48s15-5.8 15-13.8C47 25.9 41.5 18.2 32 12Z"
        fill="#3E8E41"
      />
      <path
        d="M32 23v20M32 32l-6-6M32 37l7-7"
        fill="none"
        stroke="#F8F5EE"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 53c5-3.8 10.2-5.6 15.4-5.6h13.2c5.2 0 10.4 1.8 15.4 5.6"
        fill="none"
        stroke="#D8C3A5"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M19 26c-3.6-3.7-6.8-3.1-7.7 1M45 26c3.6-3.7 6.8-3.1 7.7 1"
        fill="none"
        stroke="#D8C3A5"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ light = false, compact = false, showTagline = false, className }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2 sm:gap-3", className)}>
      <LogoMark className="h-9 w-9 shrink-0 drop-shadow-sm sm:h-11 sm:w-11" />
      <div className="min-w-0">
        <div
          className={cn(
            "flex flex-wrap items-baseline gap-x-1.5 leading-none",
            light ? "text-white" : "text-forest-800",
          )}
        >
          <span className="text-[17px] font-extrabold tracking-[0.1em] sm:text-[23px] sm:tracking-[0.12em]">SENGA</span>
          {!compact && (
            <span
              className={cn(
                "hidden text-[10px] font-bold uppercase tracking-[0.26em] sm:inline sm:text-[10.5px]",
                light ? "text-earth-200" : "text-leaf-600",
              )}
            >
              Fresh Farm
            </span>
          )}
        </div>
        {showTagline && (
          <p
            className={cn(
              "mt-1.5 text-[9px] font-semibold uppercase tracking-[0.2em]",
              light ? "text-forest-200" : "text-stone-500",
            )}
          >
            Fresh from Our Farms, Straight to You.
          </p>
        )}
      </div>
    </div>
  );
}
