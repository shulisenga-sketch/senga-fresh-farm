import type { OrderStatus } from "@/types";
import { cn, orderStatusClasses, orderStatusLabel } from "@/lib/format";
import { useLanguage } from "@/contexts/LanguageContext";

export function StatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  const { language } = useLanguage();
  return (
    <span className={cn("badge", orderStatusClasses(status), className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {orderStatusLabel(status, language)}
    </span>
  );
}
