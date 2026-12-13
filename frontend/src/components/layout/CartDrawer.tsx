import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  cn,
  computeDeliveryFee,
  formatMoney,
  getMinimumWholesale,
  getUnitPrice,
  toNumber,
  unitLabel,
} from "@/lib/format";
import { SmartImage } from "@/components/ui/SmartImage";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { buildCartMessage, openWhatsApp } from "@/lib/whatsapp";
import { isWholesaleValid } from "@/lib/cart";

export function CartDrawer() {
  const { items, isOpen, closeCart, subtotal, updateQuantity, removeItem, setPurchaseType, hasInvalidWholesale } =
    useCart();
  const { settings } = useSettings();
  const { language, t } = useLanguage();

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeCart();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, closeCart]);

  if (!isOpen) return null;
  const delivery = computeDeliveryFee(subtotal, "delivery", settings);

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        aria-label={t("common.close")}
        className="absolute inset-0 bg-forest-950/45 backdrop-blur-sm animate-fade-in"
        onClick={closeCart}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t("cart.title")}
        className="absolute inset-y-0 right-0 flex w-full max-w-[440px] flex-col bg-cream shadow-lift animate-slide-in"
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-50 text-forest-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-sans text-base font-bold text-forest-900">{t("cart.title")}</h2>
              <p className="text-[11px] text-stone-500">
                {items.length} {items.length === 1 ? t("cart.item").toLowerCase() : `${t("cart.item").toLowerCase()}s`}
              </p>
            </div>
          </div>
          <button
            onClick={closeCart}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-500 transition hover:text-ink"
            aria-label={t("common.close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-earth-100 text-earth-600">
              <ShoppingBag className="h-8 w-8" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-semibold text-forest-900">{t("cart.emptyTitle")}</h3>
            <p className="mt-2 text-sm leading-6 text-stone-500">{t("cart.emptyText")}</p>
            <Link to="/products" onClick={closeCart} className="btn-primary mt-6">
              {t("cart.continue")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
              {items.map((item) => {
                const min = getMinimumWholesale(item.product);
                const invalid = !isWholesaleValid(item);
                return (
                  <div key={item.key} className="rounded-2xl border border-stone-200 bg-white p-3.5">
                    <div className="flex gap-3.5">
                      <Link to={`/products/${item.product.slug}`} onClick={closeCart} className="shrink-0">
                        <SmartImage
                          src={item.product.primary_image || item.product.images?.[0]?.image_url}
                          alt={item.product.name}
                          className="h-20 w-20 rounded-xl"
                        />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to={`/products/${item.product.slug}`}
                            onClick={closeCart}
                            className="line-clamp-2 text-sm font-bold leading-5 text-forest-900 transition hover:text-leaf-600"
                          >
                            {language === "sw" && item.product.name_sw ? item.product.name_sw : item.product.name}
                          </Link>
                          <button
                            onClick={() => removeItem(item.key)}
                            aria-label={`${t("cart.remove")} ${item.product.name}`}
                            className="rounded-lg p-1 text-stone-400 transition hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-[11px] text-stone-400">
                          {formatMoney(getUnitPrice(item.product, item.purchaseType), settings.currency)} /{" "}
                          {unitLabel(item.product.unit)}
                        </p>

                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          <div className="inline-flex rounded-full bg-stone-100 p-0.5">
                            {(["retail", "wholesale"] as const).map((type) => (
                              <button
                                key={type}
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
                          <QuantityStepper
                            compact
                            value={item.quantity}
                            onChange={(value) => updateQuantity(item.key, value)}
                            min={1}
                            max={Math.max(1, Math.floor(toNumber(item.product.stock_quantity)))}
                            ariaLabel={`${t("common.quantity")} ${item.product.name}`}
                          />
                        </div>
                        {item.purchaseType === "wholesale" && (
                          <p className={cn("mt-2 text-[10px] leading-4", invalid ? "font-semibold text-amber-700" : "text-stone-400")}>
                            {invalid
                              ? t("cart.belowMinimum")
                              : t("cart.minWholesale", { qty: min, unit: unitLabel(item.product.unit) })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-dashed border-stone-200 pt-2.5 text-xs">
                      <span className="text-stone-500">
                        {t("common.quantity")}: {item.quantity} {unitLabel(item.product.unit)}
                      </span>
                      <span className="font-bold text-forest-800">
                        {formatMoney(
                          getUnitPrice(item.product, item.purchaseType) * item.quantity,
                          settings.currency,
                        )}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border-t border-stone-200 bg-white px-5 py-5">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-stone-500">
                  <span>{t("cart.subtotal")}</span>
                  <span className="font-semibold text-ink">{formatMoney(subtotal, settings.currency)}</span>
                </div>
                <div className="flex justify-between text-stone-500">
                  <span>{t("cart.delivery")}</span>
                  <span className="font-semibold text-ink">
                    {delivery > 0 ? formatMoney(delivery, settings.currency) : t("common.none")}
                  </span>
                </div>
                <div className="flex justify-between border-t border-dashed border-stone-200 pt-3 text-base">
                  <span className="font-bold text-forest-900">{t("cart.total")}</span>
                  <span className="font-display text-xl font-semibold text-forest-800">
                    {formatMoney(subtotal + delivery, settings.currency)}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-[10px] leading-4 text-stone-400">{t("cart.priceNote")}</p>
              <div className="mt-4 grid gap-2">
                <Link
                  to="/checkout"
                  onClick={closeCart}
                  aria-disabled={hasInvalidWholesale}
                  className={cn("btn-primary w-full", hasInvalidWholesale && "pointer-events-none opacity-50")}
                >
                  {t("cart.checkout")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <button
                  onClick={() => openWhatsApp(buildCartMessage(items, settings, language), settings.whatsapp)}
                  className="btn-outline w-full"
                >
                  <WhatsAppIcon className="h-4 w-4 text-[#1FA855]" />
                  {t("cart.whatsapp")}
                </button>
              </div>
              <Link
                to="/cart"
                onClick={closeCart}
                className="mt-3 block text-center text-[11px] font-semibold text-stone-500 underline-offset-4 transition hover:text-forest-700 hover:underline"
              >
                {t("cart.title")}
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
