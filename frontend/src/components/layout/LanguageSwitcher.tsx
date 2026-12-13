import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Globe2 } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/format";

export function LanguageSwitcher({ light = false }: { light?: boolean }) {
  const { language, setLanguage, t } = useLanguage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const options = [
    { value: "en" as const, label: "English", short: "EN" },
    { value: "sw" as const, label: "Kiswahili", short: "SW" },
  ];

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`${t("nav.language")} (${language.toUpperCase()})`}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={cn(
          "flex h-10 items-center gap-1.5 rounded-full border px-3 text-xs font-bold transition",
          light
            ? "border-white/20 text-white hover:bg-white/10"
            : "border-stone-200 bg-white/70 text-forest-800 hover:border-forest-300 hover:bg-white",
        )}
      >
        <Globe2 className="h-3.5 w-3.5" />
        {language.toUpperCase()}
        <ChevronDown className={cn("h-3 w-3 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-50 w-40 overflow-hidden rounded-2xl border border-stone-200 bg-white p-1.5 shadow-lift animate-fade-up">
          {options.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                setLanguage(option.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium transition",
                language === option.value
                  ? "bg-forest-50 text-forest-800"
                  : "text-stone-600 hover:bg-stone-50",
              )}
            >
              <span>{option.label}</span>
              {language === option.value ? (
                <Check className="h-4 w-4 text-leaf-600" />
              ) : (
                <span className="text-[10px] font-bold text-stone-400">{option.short}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
