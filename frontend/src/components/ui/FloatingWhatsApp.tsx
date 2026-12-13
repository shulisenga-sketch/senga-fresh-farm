import { useLanguage } from "@/contexts/LanguageContext";
import { useSettings } from "@/contexts/SettingsContext";
import { buildGeneralEnquiry, openWhatsApp } from "@/lib/whatsapp";
import { cn } from "@/lib/format";
import { WhatsAppIcon } from "./WhatsAppIcon";

export function FloatingWhatsApp() {
  const { settings } = useSettings();
  const { language, t } = useLanguage();

  return (
    <button
      type="button"
      onClick={() => openWhatsApp(buildGeneralEnquiry(settings, language), settings.whatsapp)}
      aria-label={t("common.whatsapp")}
      className={cn(
        "group fixed bottom-5 right-4 z-40 flex items-center gap-2 rounded-full bg-[#1FA855] p-3.5 text-white shadow-lift",
        "animate-soft-pulse transition duration-300 hover:-translate-y-0.5 hover:bg-[#188c47] sm:bottom-6 sm:right-6",
      )}
    >
      <WhatsAppIcon className="h-6 w-6" />
      <span className="hidden max-w-0 overflow-hidden whitespace-nowrap text-sm font-bold opacity-0 transition-all duration-300 group-hover:max-w-40 group-hover:pr-1 group-hover:opacity-100 sm:inline">
        {t("contact.whatsapp")}
      </span>
    </button>
  );
}
