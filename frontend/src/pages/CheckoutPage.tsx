import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Info,
  Loader2,
  Lock,
  MapPin,
  ShieldCheck,
  Store,
  Truck,
} from "lucide-react";
import type { ApiResponse, CheckoutPayload, TrackingOrder } from "@/types";
import { useCart } from "@/contexts/CartContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import {
  cn,
  computeDeliveryFee,
  formatMoney,
  getMinimumWholesale,
  getUnitPrice,
  isValidTanzanianPhone,
  unitLabel,
} from "@/lib/format";
import { buildCartMessage, openWhatsApp } from "@/lib/whatsapp";
import { PageHero } from "@/components/ui/PageHero";
import { EmptyState } from "@/components/ui/Feedback";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { SmartImage } from "@/components/ui/SmartImage";

export const LAST_ORDER_KEY = "sff_last_order";

interface FieldErrors {
  full_name?: string;
  phone?: string;
  email?: string;
  delivery_location?: string;
  delivery_address?: string;
}

const initialForm = {
  full_name: "",
  phone: "",
  email: "",
  delivery_method: "delivery" as "delivery" | "pickup",
  delivery_location: "",
  delivery_address: "",
  notes: "",
};

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function CheckoutPage() {
  const { items, subtotal, hasInvalidWholesale, clearCart } = useCart();
  const { settings } = useSettings();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useSEO({
    title: t("checkout.title"),
    description: "Complete your SENGA FRESH FARM order with delivery or collection details.",
    noIndex: true,
  });

  const delivery = computeDeliveryFee(subtotal, form.delivery_method, settings);
  const total = subtotal + delivery;

  const update = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  };

  const validate = () => {
    const next: FieldErrors = {};
    if (form.full_name.trim().length < 2) next.full_name = t("checkout.required");
    if (!isValidTanzanianPhone(form.phone)) next.phone = t("checkout.invalidPhone");
    if (form.email.trim() && !emailPattern.test(form.email.trim())) next.email = t("checkout.invalidEmail");
    if (!form.delivery_location.trim()) next.delivery_location = t("checkout.required");
    if (form.delivery_method === "delivery" && !form.delivery_address.trim()) {
      next.delivery_address = t("checkout.deliveryAddressRequired");
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (items.length === 0) {
      setFormError(t("checkout.empty"));
      return;
    }
    if (hasInvalidWholesale) {
      setFormError(t("cart.belowMinimum"));
      return;
    }
    if (!validate()) return;

    const payload: CheckoutPayload = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      delivery_location: form.delivery_location.trim(),
      delivery_address: form.delivery_address.trim(),
      delivery_method: form.delivery_method,
      notes: form.notes.trim(),
      items: items.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
        purchase_type: item.purchaseType,
      })),
    };

    setSubmitting(true);
    try {
      const response = await api.post<ApiResponse<TrackingOrder>>("/orders", payload);
      const order = response.data.data;
      localStorage.setItem(
        LAST_ORDER_KEY,
        JSON.stringify({
          reference: order.reference,
          phone: form.phone.trim(),
          total: order.total,
          currency: order.currency,
          created_at: order.created_at,
        }),
      );
      clearCart();
      navigate("/order-success", { replace: true });
    } catch (error) {
      setFormError(getApiError(error, t("common.error")));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <>
        <PageHero
          eyebrow="Checkout"
          title={t("checkout.title")}
          description={t("checkout.intro")}
          breadcrumb={[
            { label: t("nav.home"), to: "/" },
            { label: t("nav.cart"), to: "/cart" },
            { label: t("checkout.title") },
          ]}
        />
        <section className="section-space">
          <div className="container-x">
            <div className="card">
              <EmptyState
                title={t("cart.emptyTitle")}
                message={t("checkout.empty")}
                action={
                  <Link to="/products" className="btn-primary">
                    {t("cart.continue")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHero
        eyebrow="Almost there"
        title={t("checkout.title")}
        description={t("checkout.intro")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.cart"), to: "/cart" },
          { label: t("checkout.title") },
        ]}
      />

      <section className="section-space">
        <div className="container-x">
          <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-[1.35fr_0.9fr] lg:items-start">
            <div className="space-y-5">
              {formError && (
                <div
                  role="alert"
                  className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4"
                >
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <p className="text-sm leading-6 text-rose-800">{formError}</p>
                </div>
              )}

              {hasInvalidWholesale && (
                <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-sm font-bold text-amber-900">{t("cart.belowMinimum")}</p>
                    <Link to="/cart" className="mt-1 inline-block text-xs font-bold text-amber-800 underline underline-offset-4">
                      {t("cart.title")}
                    </Link>
                  </div>
                </div>
              )}

              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-50 text-forest-700">
                    <span className="text-sm font-bold">1</span>
                  </div>
                  <h2 className="font-sans text-lg font-bold text-forest-900">{t("checkout.customer")}</h2>
                </div>

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label htmlFor="full_name" className="label">
                      {t("checkout.fullName")} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="full_name"
                      name="full_name"
                      autoComplete="name"
                      value={form.full_name}
                      onChange={(event) => update("full_name", event.target.value)}
                      placeholder="e.g. Amina Mwinyi"
                      className={cn("input", errors.full_name && "border-rose-400 focus:border-rose-400")}
                      aria-invalid={Boolean(errors.full_name)}
                      required
                    />
                    {errors.full_name && <p className="field-error">{errors.full_name}</p>}
                  </div>

                  <div>
                    <label htmlFor="phone" className="label">
                      {t("checkout.phone")} <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={(event) => update("phone", event.target.value)}
                      placeholder="+255 7XX XXX XXX"
                      className={cn("input", errors.phone && "border-rose-400 focus:border-rose-400")}
                      aria-invalid={Boolean(errors.phone)}
                      required
                    />
                    {errors.phone ? (
                      <p className="field-error">{errors.phone}</p>
                    ) : (
                      <p className="field-hint">{t("checkout.phoneHint")}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email" className="label">
                      {t("common.email")} <span className="text-[10px] font-medium text-stone-400">({t("common.optional")})</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={form.email}
                      onChange={(event) => update("email", event.target.value)}
                      placeholder="you@example.com"
                      className={cn("input", errors.email && "border-rose-400 focus:border-rose-400")}
                      aria-invalid={Boolean(errors.email)}
                    />
                    {errors.email ? <p className="field-error">{errors.email}</p> : <p className="field-hint">{t("checkout.emailHint")}</p>}
                  </div>
                </div>
              </div>

              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-50 text-forest-700">
                    <span className="text-sm font-bold">2</span>
                  </div>
                  <h2 className="font-sans text-lg font-bold text-forest-900">{t("checkout.fulfilment")}</h2>
                </div>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {[
                    { value: "delivery" as const, label: t("checkout.delivery"), hint: t("checkout.phoneHint"), icon: Truck },
                    { value: "pickup" as const, label: t("checkout.pickup"), hint: t("checkout.pickupHint"), icon: Store },
                  ].map(({ value, label, hint, icon: Icon }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => update("delivery_method", value)}
                      aria-pressed={form.delivery_method === value}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition",
                        form.delivery_method === value
                          ? "border-forest-700 bg-forest-50/70 ring-1 ring-forest-700/20"
                          : "border-stone-200 bg-white hover:border-forest-300",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <Icon className={cn("h-5 w-5", form.delivery_method === value ? "text-forest-700" : "text-stone-400")} />
                        <span
                          className={cn(
                            "flex h-4 w-4 items-center justify-center rounded-full border",
                            form.delivery_method === value ? "border-forest-700 bg-forest-700" : "border-stone-300",
                          )}
                        >
                          {form.delivery_method === value && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </span>
                      </div>
                      <p className="mt-3 text-sm font-bold text-forest-900">{label}</p>
                      <p className="mt-1 text-[11px] leading-5 text-stone-500">{hint}</p>
                    </button>
                  ))}
                </div>

                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="delivery_location" className="label">
                      {t("checkout.deliveryLocation")} <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                      <input
                        id="delivery_location"
                        name="delivery_location"
                        value={form.delivery_location}
                        onChange={(event) => update("delivery_location", event.target.value)}
                        placeholder={t("checkout.locationHint")}
                        className={cn("input pl-10", errors.delivery_location && "border-rose-400")}
                        aria-invalid={Boolean(errors.delivery_location)}
                        required
                      />
                    </div>
                    {errors.delivery_location && <p className="field-error">{errors.delivery_location}</p>}
                  </div>

                  <div>
                    <label htmlFor="delivery_address" className="label">
                      {t("checkout.deliveryAddress")}{" "}
                      {form.delivery_method === "delivery" ? (
                        <span className="text-rose-500">*</span>
                      ) : (
                        <span className="text-[10px] font-medium text-stone-400">({t("common.optional")})</span>
                      )}
                    </label>
                    <input
                      id="delivery_address"
                      name="delivery_address"
                      value={form.delivery_address}
                      onChange={(event) => update("delivery_address", event.target.value)}
                      placeholder={form.delivery_method === "pickup" ? t("checkout.pickupHint") : "Street, landmark or village"}
                      className={cn("input", errors.delivery_address && "border-rose-400")}
                      aria-invalid={Boolean(errors.delivery_address)}
                      required={form.delivery_method === "delivery"}
                    />
                    {errors.delivery_address && <p className="field-error">{errors.delivery_address}</p>}
                  </div>

                  <div className="sm:col-span-2">
                    <label htmlFor="notes" className="label">
                      {t("checkout.orderNotes")} <span className="text-[10px] font-medium text-stone-400">({t("common.optional")})</span>
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      value={form.notes}
                      onChange={(event) => update("notes", event.target.value)}
                      placeholder={t("checkout.notesPlaceholder")}
                      className="textarea min-h-24"
                      maxLength={2000}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-2xl bg-leaf-50/70 p-4 text-[11px] leading-5 text-leaf-900">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                <p>{t("checkout.secure")}</p>
              </div>
            </div>

            <aside className="space-y-4 lg:sticky lg:top-28">
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card">
                <h2 className="font-display text-xl font-semibold text-forest-900">{t("checkout.summary")}</h2>

                <ul className="mt-5 space-y-4">
                  {items.map((item) => (
                    <li key={item.key} className="flex gap-3">
                      <SmartImage
                        src={item.product.primary_image || item.product.images?.[0]?.image_url}
                        alt={item.product.name}
                        className="h-14 w-14 shrink-0 rounded-xl"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-[13px] font-bold text-forest-900">
                          {language === "sw" && item.product.name_sw ? item.product.name_sw : item.product.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-stone-500">
                          {item.quantity} {unitLabel(item.product.unit)} ×{" "}
                          {formatMoney(getUnitPrice(item.product, item.purchaseType), settings.currency)}
                        </p>
                        {item.purchaseType === "wholesale" && (
                          <p className="mt-0.5 text-[10px] font-semibold uppercase tracking-wider text-leaf-600">
                            {t("product.wholesale")} · min {getMinimumWholesale(item.product)} {unitLabel(item.product.unit)}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-[13px] font-bold text-forest-800">
                        {formatMoney(getUnitPrice(item.product, item.purchaseType) * item.quantity, settings.currency)}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 space-y-3 border-t border-dashed border-stone-200 pt-5 text-sm">
                  <div className="flex justify-between gap-3 text-stone-500">
                    <span>{t("cart.subtotal")}</span>
                    <span className="font-semibold text-ink">{formatMoney(subtotal, settings.currency)}</span>
                  </div>
                  <div className="flex justify-between gap-3 text-stone-500">
                    <span>{t("cart.delivery")}</span>
                    <span className="font-semibold text-ink">
                      {delivery > 0 ? formatMoney(delivery, settings.currency) : t("common.none")}
                    </span>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-dashed border-stone-200 pt-4">
                    <span className="font-bold text-forest-900">{t("cart.total")}</span>
                    <span className="font-display text-2xl font-semibold text-forest-800">
                      {formatMoney(total, settings.currency)}
                    </span>
                  </div>
                </div>

                <button type="submit" disabled={submitting || hasInvalidWholesale} className="btn-primary mt-6 w-full">
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("checkout.submitting")}
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" />
                      {t("checkout.submit")}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openWhatsApp(
                      buildCartMessage(items, settings, language, {
                        name: form.full_name,
                        location: form.delivery_location,
                      }),
                      settings.whatsapp,
                    )
                  }
                  className="btn-outline mt-2 w-full"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[#1FA855]" />
                  {t("checkout.whatsapp")}
                </button>

                <p className="mt-4 text-[10px] leading-5 text-stone-400">{t("checkout.terms")}</p>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-[#F7F4EC] p-4">
                <p className="flex items-center gap-2 text-xs font-bold text-forest-900">
                  <Info className="h-4 w-4 text-leaf-600" />
                  {settings.location}
                </p>
                <p className="mt-1.5 text-[11px] leading-5 text-stone-500">{settings.delivery_info}</p>
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-stone-500">
                  <CheckCircle2 className="h-3.5 w-3.5 text-leaf-600" />
                  {settings.working_hours}
                </p>
              </div>
            </aside>
          </form>
        </div>
      </section>
    </>
  );
}
