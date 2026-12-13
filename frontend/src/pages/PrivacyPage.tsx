import { Link } from "react-router-dom";
import { ArrowRight, Database, Lock, MessageCircle, Phone, Share2, ShieldCheck, Trash2 } from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import { PageHero } from "@/components/ui/PageHero";

export function PrivacyPage() {
  const { settings } = useSettings();
  const { t } = useLanguage();

  useSEO({
    title: t("privacy.title"),
    description:
      "How SENGA FRESH FARM handles the personal details customers share when placing or tracking an order.",
  });

  const sections = [
    { icon: Database, title: t("privacy.dataTitle"), text: t("privacy.dataText") },
    { icon: Lock, title: t("privacy.useTitle"), text: t("privacy.useText") },
    { icon: Share2, title: t("privacy.sharingTitle"), text: t("privacy.sharingText") },
    { icon: Trash2, title: t("privacy.retentionTitle"), text: t("privacy.retentionText") },
    { icon: ShieldCheck, title: t("privacy.rightsTitle"), text: t("privacy.rightsText") },
  ];

  return (
    <>
      <PageHero
        eyebrow={t("privacy.eyebrow")}
        title={t("privacy.title")}
        description={t("privacy.intro")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("privacy.title") },
        ]}
      />

      <section className="section-space">
        <div className="container-x">
          <div className="mx-auto max-w-3xl">
            <p className="rounded-2xl border border-stone-200 bg-white px-5 py-3 text-[11px] font-semibold text-stone-500 shadow-sm">
              {t("privacy.updated")}: 9 December 2026
            </p>

            <div className="mt-6 space-y-4">
              {sections.map(({ icon: Icon, title, text }) => (
                <article key={title} className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-7">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="font-sans text-base font-bold text-forest-900">{title}</h2>
                  </div>
                  <p className="mt-3.5 text-sm leading-7 text-stone-600">{text}</p>
                </article>
              ))}

              <article className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <h2 className="font-sans text-base font-bold text-forest-900">{t("privacy.contactTitle")}</h2>
                </div>
                <p className="mt-3.5 text-sm leading-7 text-stone-600">{t("privacy.contactText")}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <a href={`tel:${settings.phone}`} className="btn-outline min-h-10 px-5 py-2 text-xs">
                    <Phone className="h-3.5 w-3.5" />
                    {settings.phone}
                  </a>
                  <Link to="/contact" className="btn-primary min-h-10 px-5 py-2 text-xs">
                    {t("nav.contact")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            </div>

            <p className="mt-6 text-center text-[11px] leading-6 text-stone-400">{t("privacy.consent")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
