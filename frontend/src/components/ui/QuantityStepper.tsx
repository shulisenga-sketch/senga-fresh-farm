import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/format";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 9999,
  step = 1,
  disabled,
  compact,
  ariaLabel = "Quantity",
}: QuantityStepperProps) {
  const clamp = (next: number) => Math.min(max, Math.max(min, next));
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-stone-300 bg-white",
        compact ? "h-9" : "h-12",
        disabled && "opacity-50",
      )}
    >
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={disabled || value <= min}
        onClick={() => onChange(clamp(value - step))}
        className={cn(
          "flex items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-100 disabled:opacity-35",
          compact ? "h-9 w-9" : "h-12 w-12",
        )}
      >
        <Minus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </button>
      <input
        type="number"
        aria-label={ariaLabel}
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(event) => onChange(clamp(Number(event.target.value) || min))}
        className={cn(
          "w-12 border-0 bg-transparent p-0 text-center text-sm font-bold text-forest-900 focus:ring-0",
          compact && "w-9 text-xs",
        )}
      />
      <button
        type="button"
        aria-label="Increase quantity"
        disabled={disabled || value >= max}
        onClick={() => onChange(clamp(value + step))}
        className={cn(
          "flex items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-100 disabled:opacity-35",
          compact ? "h-9 w-9" : "h-12 w-12",
        )}
      >
        <Plus className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
      </button>
    </div>
  );
}
