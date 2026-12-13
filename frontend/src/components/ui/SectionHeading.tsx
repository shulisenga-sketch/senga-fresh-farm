import type { ReactNode } from "react";
import { cn } from "@/lib/format";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  light?: boolean;
  action?: ReactNode;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  light = false,
  action,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "mb-10 flex flex-col gap-5 sm:mb-12 lg:flex-row lg:items-end lg:justify-between",
        align === "center" && "items-center text-center lg:flex-col lg:items-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && (
          <span className={light ? "eyebrow-light" : "eyebrow"}>
            <span
              className={cn(
                "h-px w-7",
                light ? "bg-earth-300/70" : "bg-leaf-500/70",
              )}
            />
            {eyebrow}
          </span>
        )}
        <h2 className={cn("mt-4", light ? "display-title-light" : "display-title")}>{title}</h2>
        {description && (
          <p className={cn("mt-4 max-w-xl", light ? "body-copy-light" : "body-copy")}>
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
