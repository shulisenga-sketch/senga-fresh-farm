import { Link } from "react-router-dom";
import { ArrowUpRight, ShoppingBag, Star } from "lucide-react";
import type { Product } from "@/types";
import { useLanguage } from "@/contexts/LanguageContext";
import { useCart } from "@/contexts/CartContext";
import { availabilityLabel, cn, formatMoney, getUnitPrice, toNumber, unitLabel } from "@/lib/format";
import { SmartImage } from "./SmartImage";

export function ProductCard({ product }: { product: Product }) {
  const { language, t } = useLanguage();
  const { addItem } = useCart();
  const available = product.availability === "in_stock" || product.availability === "low_stock";
  const categoryName = language === "sw" && product.category?.name_sw ? product.category.name_sw : product.category?.name;
  const name = language === "sw" && product.name_sw ? product.name_sw : product.name;
  const image = product.primary_image || product.images?.[0]?.image_url;

  const availabilityClass =
    product.availability === "in_stock"
      ? "bg-leaf-50 text-leaf-700 ring-leaf-200"
      : product.availability === "low_stock"
        ? "bg-amber-50 text-amber-700 ring-amber-200"
        : "bg-stone-100 text-stone-500 ring-stone-200";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.45rem] border border-stone-200/80 bg-white shadow-[0_12px_38px_-30px_rgba(23,77,50,0.42)] transition duration-300 hover:-translate-y-1 hover:border-forest-200 hover:shadow-[0_18px_44px_-24px_rgba(23,77,50,0.32)]">
      <div className="relative">
        <Link to={`/products/${product.slug}`} aria-label={`${t("common.viewDetails")}: ${name}`}>
          <SmartImage
            src={image}
            alt={product.images?.[0]?.alt_text || name}
            className="aspect-[4/3] bg-stone-100"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/30 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
        </Link>
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className={cn("badge bg-white/95 backdrop-blur", availabilityClass)}>
            {availabilityLabel(product.availability)}
          </span>
          {product.is_featured && (
            <span className="badge bg-forest-700/95 text-white ring-forest-700/20 backdrop-blur">
              <Star className="h-2.5 w-2.5 fill-current" />
              {t("products.featuredBadge")}
            </span>
          )}
        </div>
        {product.wholesale_enabled && (
          <span className="absolute bottom-4 right-4 rounded-full border border-white/70 bg-earth-300/95 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-forest-900 shadow-sm backdrop-blur">
            {t("products.wholesale")}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-leaf-600">{categoryName}</p>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
            {t("common.per")} {unitLabel(product.unit)}
          </span>
        </div>
        <h3 className="mt-2 font-sans text-[17px] font-bold leading-6 text-forest-900">
          <Link to={`/products/${product.slug}`} className="transition hover:text-leaf-600">
            {name}
          </Link>
        </h3>
        <p className="mt-2 line-clamp-2 text-[13px] leading-6 text-stone-500">{product.short_description}</p>

        <div className="mt-4 flex items-end justify-between gap-2 border-t border-dashed border-stone-200 pt-4">
          <div>
            <p className="font-display text-2xl font-semibold text-forest-800">
              {formatMoney(getUnitPrice(product, "retail"))}
            </p>
            <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-stone-400">
              {t("product.retail")} · {t("common.per")} {unitLabel(product.unit)}
            </p>
          </div>
          {product.wholesale_enabled && product.wholesale_price != null && (
            <div className="text-right">
              <p className="text-sm font-bold text-leaf-700">
                {formatMoney(getUnitPrice(product, "wholesale"))}
              </p>
              <p className="text-[10px] text-stone-400">
                {t("products.minWholesale", {
                  qty: toNumber(product.min_wholesale_qty),
                  unit: unitLabel(product.unit),
                })}
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex items-center gap-2">
          <button
            type="button"
            disabled={!available}
            onClick={() => addItem(product, 1, "retail")}
            className="btn-primary min-h-10 flex-1 px-4 py-2.5 text-xs"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {available ? t("products.addToCart") : t("products.outOfStock")}
          </button>
          <Link
            to={`/products/${product.slug}`}
            aria-label={`${t("common.viewDetails")}: ${name}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-stone-200 text-forest-700 transition hover:border-forest-300 hover:bg-forest-50"
          >
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
