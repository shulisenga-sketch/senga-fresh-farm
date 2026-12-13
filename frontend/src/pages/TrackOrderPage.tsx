import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Circle,
  Clock3,
  Loader2,
  MapPin,
  PackageSearch,
  Search,
  Store,
  Truck,
} from "lucide-react";
import type { ApiResponse, TrackingOrder } from "@/types";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import { api, getApiError } from "@/lib/api";
import {
  ORDER_FLOW,
  cn,
  formatDateTime,
  formatMoney,
  isValidTanzanianPhone,
  orderStatusLabel,
  purchaseTypeLabel,
  toNumber,
  unitLabel,
} from "@/lib/format";
import { openWhatsApp } from "@/lib/whatsapp";
import { PageHero } from "@/components/ui/PageHero";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export function TrackOrderPage() {
  const { settings } = useSettings();
  const { language, t } = useLanguage();
  const [params] = useSearchParams();
  const [reference, setReference] = useState(params.get("reference") || "");
  const [phone, setPhone] = useState(params.get("phone") || "");
  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const started = useRef(false);

  useSEO({
    title: t("track.title"),
    description: "Track your SENGA FRESH FARM order using your order reference and phone number.",
    noIndex: true,
  });

  const track = async (ref: string, tel: string) => {
    setLoading(true);
    setError(null);
    setFieldError(null);
    try {
      const response = await api.post<ApiResponse<TrackingOrder>>("/orders/track", {
        reference: ref.trim(),
        phone: tel.trim(),
      });
      setOrder(response.data.data);
    } catch (err) {
      setOrder(null);
      setError(getApiError(err, t("track.notFoundText")));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (started.current) return;
    const initialReference = params.get("reference") || "";
    const initialPhone = params.get("phone") || "";
    if (initialReference && initialPhone) {
      started.current = true;
      void track(initialReference, initialPhone);
    }
  }, [params]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!reference.trim()) {
      setFieldError(t("checkout.required"));
      return;
    }
    if (!isValidTanzanianPhone(phone)) {
      setFieldError(t("checkout.invalidPhone"));
      return;
    }
    void track(reference, phone);
  };

  const currentIndex = order ? ORDER_FLOW.indexOf(order.status) : -1;
  const cancelled = order?.status === "cancelled";

  return (
    <>
      <PageHero
        eyebrow="Order status"
        title={t("track.title")}
        description={t("track.intro")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.track") },
        ]}
      />

      <section className="section-space">
        <div className="container-x">
          <div className="mx-auto max-w-3xl">
            <form onSubmit={handleSubmit} className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card sm:p-8">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="reference" className="label">
                    {t("track.reference")} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="reference"
                    value={reference}
                    onChange={(event) => {
                      setReference(event.target.value);
                      setFieldError(null);
                    }}
                    placeholder="SFF-20260101-ABC123"
                    autoComplete="off"
                    className="input uppercase placeholder:normal-case"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="track-phone" className="label">
                    {t("track.phone")} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    id="track-phone"
                    type="tel"
                    inputMode="tel"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value);
                      setFieldError(null);
                    }}
                    placeholder="+255 7XX XXX XXX"
                    autoComplete="tel"
                    className="input"
                    required
                  />
                </div>
              </div>

              {fieldError && <p className="field-error mt-3">{fieldError}</p>}

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button type="submit" disabled={loading} className="btn-primary">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                  {loading ? t("track.loading") : t("track.submit")}
                </button>
                <p className="text-[11px] text-stone-400">{t("success.saveNote")}</p>
              </div>
            </form>

            {error && (
              <div role="alert" className="mt-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="text-sm font-bold text-rose-900">{t("track.notFound")}</p>
                  <p className="mt-1 text-xs leading-6 text-rose-800">{error}</p>
                </div>
              </div>
            )}

            {loading && !order && (
              <div className="mt-6 flex min-h-40 items-center justify-center rounded-3xl border border-stone-200 bg-white">
                <Loader2 className="h-6 w-6 animate-spin text-leaf-600" />
              </div>
            )}

            {order && (
              <div className="mt-8 space-y-5 animate-fade-up">
                <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
                  <div className="flex flex-col gap-4 bg-forest-800 px-6 py-6 text-white sm:flex-row sm:items-center sm:justify-between sm:px-8">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-earth-200">
                        {t("common.reference")}
                      </p>
                      <p className="mt-1 font-display text-2xl font-semibold tracking-wide">{order.reference}</p>
                      <p className="mt-1 text-[11px] text-forest-200">
                        {t("common.date")}: {formatDateTime(order.created_at, language)}
                      </p>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <StatusBadge status={order.status} className="bg-white/95" />
                      <p className="text-[11px] text-forest-200">
                        {t("track.updated")}: {formatDateTime(order.updated_at, language)}
                      </p>
                    </div>
                  </div>

                  {cancelled ? (
                    <div className="m-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                      <div>
                        <p className="text-sm font-bold text-rose-900">{orderStatusLabel("cancelled", language)}</p>
                        <p className="mt-1 text-xs leading-6 text-rose-800">
                          This order has been cancelled. Please contact our team if you need more information.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="px-6 py-7 sm:px-8">
                      <ol className="grid gap-4 sm:grid-cols-5">
                        {ORDER_FLOW.map((status, index) => {
                          const complete = index <= currentIndex;
                          const active = index === currentIndex;
                          return (
                            <li key={status} className="flex gap-3 sm:flex-col sm:gap-2">
                              <div className="flex items-center sm:w-full">
                                <span
                                  className={cn(
                                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold transition",
                                    complete
                                      ? "border-leaf-600 bg-leaf-600 text-white"
                                      : "border-stone-300 bg-white text-stone-400",
                                  )}
                                >
                                  {complete ? <Check className="h-3.5 w-3.5" /> : <Circle className="h-2 w-2 fill-current" />}
                                </span>
                                {index < ORDER_FLOW.length - 1 && (
                                  <span
                                    className={cn(
                                      "mx-1 hidden h-0.5 flex-1 sm:block",
                                      index < currentIndex ? "bg-leaf-500" : "bg-stone-200",
                                    )}
                                  />
                                )}
                              </div>
                              <div className="pb-2 sm:pb-0">
                                <p
                                  className={cn(
                                    "text-xs font-bold leading-5",
                                    active ? "text-forest-900" : complete ? "text-leaf-700" : "text-stone-400",
                                  )}
                                >
                                  {orderStatusLabel(status, language)}
                                </p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </div>
                  )}
                </div>

                <div className="grid gap-5 lg:grid-cols-[1.4fr_0.8fr]">
                  <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                    <h2 className="font-sans text-base font-bold text-forest-900">{t("track.products")}</h2>
                    <div className="mt-4 divide-y divide-stone-100">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-forest-900">{item.product_name}</p>
                            <p className="mt-0.5 text-[11px] text-stone-500">
                              {toNumber(item.quantity)} {unitLabel(item.unit)} ×{" "}
                              {formatMoney(item.unit_price, order.currency)} ·{" "}
                              {item.purchase_type === "wholesale" ? t("product.wholesale") : t("product.retail")}
                            </p>
                          </div>
                          <span className="shrink-0 text-sm font-bold text-forest-800">
                            {formatMoney(item.line_total, order.currency)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="mt-4 space-y-2 border-t border-dashed border-stone-200 pt-4 text-sm">
                      <div className="flex justify-between text-stone-500">
                        <span>{t("cart.subtotal")}</span>
                        <span className="font-semibold text-ink">{formatMoney(order.subtotal, order.currency)}</span>
                      </div>
                      <div className="flex justify-between text-stone-500">
                        <span>{t("cart.delivery")}</span>
                        <span className="font-semibold text-ink">
                          {toNumber(order.delivery_fee) > 0 ? formatMoney(order.delivery_fee, order.currency) : t("common.none")}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-dashed border-stone-200 pt-3">
                        <span className="font-bold text-forest-900">{t("common.total")}</span>
                        <span className="font-display text-xl font-semibold text-forest-800">
                          {formatMoney(order.total, order.currency)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                      <h2 className="font-sans text-base font-bold text-forest-900">{t("track.delivery")}</h2>
                      <div className="mt-4 space-y-3 text-xs leading-6 text-stone-600">
                        <p className="flex items-start gap-2">
                          {order.delivery_method === "pickup" ? (
                            <Store className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                          ) : (
                            <Truck className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                          )}
                          <span className="font-semibold text-forest-900">
                            {order.delivery_method === "pickup" ? t("checkout.pickup") : t("checkout.delivery")}
                          </span>
                        </p>
                        <p className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                          <span>
                            {order.delivery_location}
                            {order.delivery_address ? ` · ${order.delivery_address}` : ""}
                          </span>
                        </p>
                        <p>
                          <span className="font-semibold text-forest-900">{t("common.name")}:</span>{" "}
                          {order.customer_name}
                        </p>
                        <p>
                          <span className="font-semibold text-forest-900">{t("common.phone")}:</span>{" "}
                          {order.customer_phone}
                        </p>
                        <p>
                          <span className="font-semibold text-forest-900">{t("product.purchaseType")}:</span>{" "}
                          {purchaseTypeLabel(order.purchase_type)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
                      <h2 className="flex items-center gap-2 font-sans text-base font-bold text-forest-900">
                        <Clock3 className="h-4 w-4 text-leaf-600" />
                        {t("track.history")}
                      </h2>
                      <ol className="mt-4 space-y-4">
                        {order.status_history.map((entry, index) => (
                          <li key={`${entry.status}-${index}`} className="relative border-l border-stone-200 pl-4 last:border-transparent">
                            <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full bg-leaf-500 ring-2 ring-white" />
                            <p className="text-xs font-bold text-forest-900">
                              {orderStatusLabel(entry.status, language)}
                            </p>
                            {entry.note && <p className="mt-0.5 text-[11px] leading-5 text-stone-500">{entry.note}</p>}
                            <p className="mt-0.5 text-[10px] text-stone-400">
                              {formatDateTime(entry.created_at, language)}
                            </p>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col items-center justify-between gap-3 rounded-2xl bg-forest-50 px-5 py-4 sm:flex-row">
                  <p className="text-xs font-semibold text-forest-900">{t("track.help")}</p>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsApp(
                        `Hello ${settings.business_name}, I would like help with order ${order.reference}.`,
                        settings.whatsapp,
                      )
                    }
                    className="btn-whatsapp min-h-10 px-5 py-2 text-xs"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    {t("track.whatsapp")}
                  </button>
                </div>
              </div>
            )}

            {!order && !loading && !error && (
              <div className="mt-8 flex flex-col items-center rounded-3xl border border-dashed border-stone-300 bg-white/60 px-6 py-12 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-forest-50 text-forest-600">
                  <PackageSearch className="h-6 w-6" />
                </div>
                <p className="mt-4 max-w-sm text-sm leading-6 text-stone-500">{t("track.notFoundText")}</p>
                <Link to="/contact" className="link-underline mt-4">
                  {t("nav.contact")}
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
