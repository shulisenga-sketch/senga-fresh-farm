import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import { buildGeneralEnquiry, openWhatsApp } from "@/lib/whatsapp";
import { isValidTanzanianPhone, cn } from "@/lib/format";
import { PageHero } from "@/components/ui/PageHero";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { DEFAULT_CATEGORY_IMAGES } from "@/lib/constants";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function ContactPage() {
  const { settings } = useSettings();
  const { language, t } = useLanguage();
  const [form, setForm] = useState({ full_name: "", phone: "", email: "", message: "" });
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useSEO({
    title: t("contact.title"),
    description:
      "Contact SENGA FRESH FARM in Chamwino, Dodoma, Tanzania about fresh produce, livestock, wholesale quantities, delivery or collection.",
    image: settings.hero_image_url || DEFAULT_CATEGORY_IMAGES.vegetables,
  });

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const next: Record<string, string | undefined> = {};
    if (form.full_name.trim().length < 2) next.full_name = t("checkout.required");
    if (!isValidTanzanianPhone(form.phone)) next.phone = t("checkout.invalidPhone");
    if (form.email.trim() && !emailPattern.test(form.email.trim())) next.email = t("checkout.invalidEmail");
    if (form.message.trim().length < 5) next.message = t("checkout.required");
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      await api.post("/contact", {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        message: form.message.trim(),
      });
      setSubmitted(true);
      setForm({ full_name: "", phone: "", email: "", message: "" });
    } catch (error) {
      setFormError(getApiError(error, t("common.error")));
    } finally {
      setSubmitting(false);
    }
  };

  const contactItems = [
    {
      icon: MapPin,
      label: t("contact.location"),
      value: settings.location,
      href: settings.google_maps_url || undefined,
      action: t("contact.map"),
    },
    {
      icon: Phone,
      label: t("contact.phone"),
      value: settings.phone,
      href: `tel:${settings.phone}`,
      action: t("contact.call"),
    },
    ...(settings.email
      ? [
          {
            icon: Mail,
            label: t("common.email"),
            value: settings.email,
            href: `mailto:${settings.email}`,
            action: t("common.email"),
          },
        ]
      : []),
    {
      icon: Clock3,
      label: t("contact.hours"),
      value: settings.working_hours,
    },
  ];

  return (
    <>
      <PageHero
        eyebrow="Get in touch"
        title={t("contact.title")}
        description={t("contact.intro")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.contact") },
        ]}
        image={settings.hero_image_url || DEFAULT_CATEGORY_IMAGES.poultry}
      />

      <section className="section-space">
        <div className="container-x">
          <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <div className="space-y-5">
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-forest-900">{settings.business_name}</h2>
                <p className="mt-2 text-sm leading-7 text-stone-500">{settings.description}</p>

                <ul className="mt-6 space-y-4">
                  {contactItems.map(({ icon: Icon, label, value, href, action }) => (
                    <li key={label} className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-forest-50 text-forest-700">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-400">{label}</p>
                        <p className="mt-0.5 break-words text-sm font-semibold leading-6 text-forest-900">{value}</p>
                        {href && action && (
                          <a
                            href={href}
                            target={href.startsWith("http") ? "_blank" : undefined}
                            rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                            className="mt-1 inline-block text-[11px] font-bold text-leaf-600 transition hover:text-leaf-700"
                          >
                            {action} →
                          </a>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>

                <div className="mt-6 grid gap-2 sm:grid-cols-2">
                  <a href={`tel:${settings.phone}`} className="btn-primary">
                    <Phone className="h-4 w-4" />
                    {t("contact.call")}
                  </a>
                  <button
                    type="button"
                    onClick={() => openWhatsApp(buildGeneralEnquiry(settings, language), settings.whatsapp)}
                    className="btn-whatsapp"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    {t("contact.whatsapp")}
                  </button>
                </div>
              </div>

              <div className="rounded-3xl bg-forest-800 p-6 text-white shadow-card">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-earth-300">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-xl font-semibold">Wholesale & bulk enquiries</h3>
                </div>
                <p className="mt-3 text-xs leading-6 text-forest-100">
                  Buying for a restaurant, shop, event or institution? Send us your quantities and our team will confirm
                  current availability, wholesale prices and delivery arrangements.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openWhatsApp(
                      language === "sw"
                        ? `Habari ${settings.business_name}, ningependa bei na upatikanaji wa bidhaa kwa jumla.`
                        : `Hello ${settings.business_name}, I would like a wholesale quotation. Please share current availability and prices.`,
                      settings.whatsapp,
                    )
                  }
                  className="btn-outline-light mt-5 min-h-10 px-5 py-2 text-xs"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" />
                  Request a quote
                </button>
              </div>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-forest-900">{t("contact.formTitle")}</h2>
              <p className="mt-2 text-sm leading-7 text-stone-500">{t("contact.formText")}</p>

              {submitted ? (
                <div className="mt-6 rounded-2xl border border-leaf-200 bg-leaf-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-9 w-9 text-leaf-600" />
                  <p className="mt-3 text-sm font-bold text-leaf-900">{t("contact.success")}</p>
                  <p className="mt-1.5 text-xs leading-6 text-leaf-800">{t("contact.responseNote")}</p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="btn-outline mt-5 min-h-10 px-5 py-2 text-xs"
                  >
                    {t("contact.submit")}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                  {formError && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      <p className="text-xs leading-5 text-rose-800">{formError}</p>
                    </div>
                  )}

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="contact-name" className="label">
                        {t("common.name")} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="contact-name"
                        autoComplete="name"
                        value={form.full_name}
                        onChange={(event) => update("full_name", event.target.value)}
                        placeholder="Your full name"
                        className={cn("input", errors.full_name && "border-rose-400")}
                        aria-invalid={Boolean(errors.full_name)}
                        required
                      />
                      {errors.full_name && <p className="field-error">{errors.full_name}</p>}
                    </div>
                    <div>
                      <label htmlFor="contact-phone" className="label">
                        {t("common.phone")} <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(event) => update("phone", event.target.value)}
                        placeholder="+255 7XX XXX XXX"
                        className={cn("input", errors.phone && "border-rose-400")}
                        aria-invalid={Boolean(errors.phone)}
                        required
                      />
                      {errors.phone && <p className="field-error">{errors.phone}</p>}
                    </div>
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="label">
                      {t("common.email")}{" "}
                      <span className="text-[10px] font-medium text-stone-400">({t("common.optional")})</span>
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      placeholder="you@example.com"
                      className={cn("input", errors.email && "border-rose-400")}
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email && <p className="field-error">{errors.email}</p>}
                  </div>

                  <div>
                    <label htmlFor="contact-message" className="label">
                      {t("contact.message")} <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="contact-message"
                      value={form.message}
                      onChange={(event) => update("message", event.target.value)}
                      placeholder={t("contact.messagePlaceholder")}
                      className={cn("textarea", errors.message && "border-rose-400")}
                      aria-invalid={Boolean(errors.message)}
                      maxLength={5000}
                      required
                    />
                    {errors.message && <p className="field-error">{errors.message}</p>}
                  </div>

                  <button type="submit" disabled={submitting} className="btn-primary w-full">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    {submitting ? t("contact.sending") : t("contact.submit")}
                  </button>
                  <p className="text-[10px] leading-5 text-stone-400">{t("contact.responseNote")}</p>
                </form>
              )}

              <div className="mt-6 border-t border-stone-200 pt-5">
                <Link to="/track-order" className="link-underline">
                  {t("nav.track")}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
