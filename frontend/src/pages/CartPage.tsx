import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
} from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import {
  cn,
  computeDeliveryFee,
  formatMoney,
  getMinimumWholesale,
  getUnitPrice,
  toNumber,
  unitLabel,
} from "@/lib/format";
import { isWholesaleValid } from "@/lib/cart";
import { buildCartMessage, openWhatsApp } from "@/lib/whatsapp";
import { PageHero } from "@/components/ui/PageHero";
import { SmartImage } from "@/components/ui/SmartImage";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { EmptyState } from "@/components/ui/Feedback";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, setPurchaseType, hasInvalidWholesale } = useCart();
  const { settings } = useSettings();
  const { language, t } = useLanguage();

  useSEO({
    title: t("cart.title"),
    description: "Review your SENGA FRESH FARM order before checkout or sending it through WhatsApp.",
    noIndex: true,
  });

  const delivery = computeDeliveryFee(subtotal, "delivery", settings);
  const freeMinimum = toNumber(settings.free_delivery_minimum);
  const remainingForFree = freeMinimum > 0 ? Math.max(0, freeMinimum - subtotal) : 0;

  return (
    <>
      <PageHero
        eyebrow="Your selection"
        title={t("cart.title")}
        description={t("cart.priceNote")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.cart") },
        ]}
      />

      <section className="section-space">
        <div className="container-x">
          {items.length === 0 ? (
            <div className="card">
              <EmptyState
                title={t("cart.emptyTitle")}
                message={t("cart.emptyText")}
                icon={<ShoppingBag className="h-7 w-7" />}
                action={
                  <Link to="/products" className="btn-primary">
                    {t("cart.continue")}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-[1.55fr_0.85fr] lg:items-start">
              <div className="space-y-4">
                {hasInvalidWholesale && (
                  <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                    <div>
                      <p className="text-sm font-bold text-amber-900">{t("cart.belowMinimum")}</p>
                      <p className="mt-1 text-xs leading-5 text-amber-800">
                        {t("products.minWholesale", {
                          qty: getMinimumWholesale(items.find((item) => !isWholesaleValid(item))!.product),
                          unit: unitLabel(items.find((item) => !isWholesaleValid(item))!.product.unit),
                        })}
                      </p>
                    </div>
                  </div>
                )}

                <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-card">
                  <div className="hidden grid-cols-[1fr_auto_auto_auto] gap-5 border-b border-stone-200 bg-[#F7F4EC] px-6 py-3.5 text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 sm:grid">
                    <span>{t("cart.item")}</span>
                    <span className="w-44 text-center">{t("common.quantity")}</span>
                    <span className="w-24 text-right">{t("cart.subtotal")}</span>
                    <span className="w-8" />
                  </div>

                  <div className="divide-y divide-stone-100">
                    {items.map((item) => {
                      const min = getMinimumWholesale(item.product);
                      const invalid = !isWholesaleValid(item);
                      const unitPrice = getUnitPrice(item.product, item.purchaseType);
                      return (
                        <div key={item.key} className="p-4 sm:p-5">
                          <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-center sm:gap-5">
                            <div className="flex gap-3.5">
                              <Link to={`/products/${item.product.slug}`} className="shrink-0">
                                <SmartImage
                                  src={item.product.primary_image || item.product.images?.[0]?.image_url}
                                  alt={item.product.name}
                                  className="h-24 w-24 rounded-2xl"
                                />
                              </Link>
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-leaf-600">
                                  {language === "sw" && item.product.category?.name_sw
                                    ? item.product.category.name_sw
                                    : item.product.category?.name}
                                </p>
                                <Link
                                  to={`/products/${item.product.slug}`}
                                  className="mt-1 line-clamp-2 font-sans text-[15px] font-bold leading-5 text-forest-900 transition hover:text-leaf-600"
                                >
                                  {language === "sw" && item.product.name_sw ? item.product.name_sw : item.product.name}
                                </Link>
                                <p className="mt-1 text-[11px] text-stone-500">
                                  {formatMoney(unitPrice, settings.currency)} / {unitLabel(item.product.unit)}
                                </p>

                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <div className="inline-flex rounded-full bg-stone-100 p-0.5">
                                    {(["retail", "wholesale"] as const).map((type) => (
                                      <button
                                        key={type}
                                        type="button"
                                        disabled={type === "wholesale" && !item.product.wholesale_enabled}
                                        onClick={() => setPurchaseType(item.key, type)}
                                        className={cn(
                                          "rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider transition disabled:opacity-40",
                                          item.purchaseType === type
                                            ? "bg-white text-forest-800 shadow-sm"
                                            : "text-stone-500",
                                        )}
                                      >
                                        {type === "retail" ? t("product.retail") : t("product.wholesale")}
                                      </button>
                                    ))}
                                  </div>
                                  {item.purchaseType === "wholesale" && (
                                    <span
                                      className={cn(
                                        "text-[10px] font-medium",
                                        invalid ? "text-amber-700" : "text-stone-400",
                                      )}
                                    >
                                      {invalid
                                        ? t("cart.belowMinimum")
                                        : t("cart.minWholesale", { qty: min, unit: unitLabel(item.product.unit) })}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between gap-3 sm:block sm:w-44 sm:text-center">
                              <span className="text-[11px] font-medium text-stone-500 sm:hidden">
                                {t("common.quantity")}
                              </span>
                              <QuantityStepper
                                value={item.quantity}
                                min={1}
                                max={Math.max(1, Math.floor(toNumber(item.product.stock_quantity)))}
                                onChange={(value) => updateQuantity(item.key, value)}
                                ariaLabel={`${t("common.quantity")} ${item.product.name}`}
                              />
                              <p className="mt-1.5 text-[10px] text-stone-400">
                                {t("common.per")} {unitLabel(item.product.unit)} ·{" "}
                                {toNumber(item.product.stock_quantity)} {t("products.inStockBadge").toLowerCase()}
                              </p>
                            </div>

                            <div className="flex items-center justify-between sm:block sm:w-24 sm:text-right">
                              <span className="text-[11px] font-medium text-stone-500 sm:hidden">
                                {t("cart.subtotal")}
                              </span>
                              <span className="font-display text-lg font-semibold text-forest-800">
                                {formatMoney(unitPrice * item.quantity, settings.currency)}
                              </span>
                            </div>

                            <div className="flex justify-end sm:w-8">
                              <button
                                type="button"
                                onClick={() => removeItem(item.key)}
                                aria-label={`${t("cart.remove")} ${item.product.name}`}
                                className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to="/products"
                    className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 transition hover:text-forest-700"
                  >
                    {t("cart.continue")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <p className="inline-flex items-center gap-1.5 text-[11px] text-stone-400">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    {t("cart.priceNote")}
                  </p>
                </div>
              </div>

              <aside className="space-y-4 lg:sticky lg:top-28">
                <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card">
                  <h2 className="font-display text-xl font-semibold text-forest-900">{t("cart.orderSummary")}</h2>
                  <div className="mt-5 space-y-3 text-sm">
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
                        {formatMoney(subtotal + delivery, settings.currency)}
                      </span>
                    </div>
                  </div>

                  {freeMinimum > 0 && (
                    <div className="mt-4 rounded-xl bg-leaf-50 px-3.5 py-3 text-[11px] leading-5 text-leaf-800">
                      <p className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {remainingForFree > 0
                          ? `Add ${formatMoney(remainingForFree, settings.currency)} more to qualify for free delivery.`
                          : t("cart.freeDelivery")}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 grid gap-2">
                    {hasInvalidWholesale ? (
                      <button
                        type="button"
                        disabled
                        className="btn-primary w-full"
                        title={t("cart.belowMinimum")}
                      >
                        {t("cart.checkout")}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <Link to="/checkout" className="btn-primary w-full">
                        {t("cart.checkout")}
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsApp(
                          buildCartMessage(items, settings, language),
                          settings.whatsapp,
                        )
                      }
                      className="btn-whatsapp w-full"
                    >
                      <WhatsAppIcon className="h-4 w-4" />
                      {t("cart.whatsapp")}
                    </button>
                  </div>

                  <p className="mt-4 flex items-start gap-1.5 text-[10px] leading-4 text-stone-400">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    {t("cart.priceNote")}
                  </p>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-[#F7F4EC] p-4">
                  <p className="flex items-center gap-2 text-xs font-bold text-forest-900">
                    <Truck className="h-4 w-4 text-leaf-600" />
                    {settings.location}
                  </p>
                  <p className="mt-1.5 text-[11px] leading-5 text-stone-500">{settings.delivery_info}</p>
                </div>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
