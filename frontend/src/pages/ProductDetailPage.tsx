import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronRight,
  MessageCircle,
  Minus,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { Product } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useCart } from "@/contexts/CartContext";
import { useSEO } from "@/lib/seo";
import {
  availabilityLabel,
  cn,
  formatMoney,
  getMinimumWholesale,
  getUnitPrice,
  toNumber,
  unitLabel,
} from "@/lib/format";
import { buildProductEnquiry, openWhatsApp } from "@/lib/whatsapp";
import { SmartImage } from "@/components/ui/SmartImage";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { ErrorState, LoadingState } from "@/components/ui/Feedback";
import { ProductCard } from "@/components/ui/ProductCard";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import type { PurchaseType } from "@/types";

export function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { settings } = useSettings();
  const { addItem } = useCart();
  const { data: product, loading, error, refetch } = useFetch<Product>(slug ? `/products/${slug}` : null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [purchaseType, setPurchaseType] = useState<PurchaseType>("retail");
  const [quantity, setQuantity] = useState(1);

  const relatedUrl = useMemo(() => {
    if (!product?.category?.slug) return null;
    return `/products?category=${product.category.slug}&per_page=4&sort=featured`;
  }, [product?.category?.slug]);
  const { data: related } = useFetch<Product[]>(relatedUrl);

  useEffect(() => {
    setSelectedImage(0);
    setQuantity(1);
    setPurchaseType("retail");
  }, [product?.id]);

  useSEO({
    title: product ? `${product.name} — ${availabilityLabel(product.availability)}` : "Product Details",
    description:
      product?.short_description ||
      "View product details, retail and wholesale prices, availability and ordering options from SENGA FRESH FARM.",
    image: product?.primary_image,
    type: "article",
  });

  useEffect(() => {
    if (!product) return;
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "sff-product-schema";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      description: product.short_description || product.description,
      sku: product.sku,
      category: product.category?.name,
      offers: {
        "@type": "Offer",
        priceCurrency: settings.currency,
        price: toNumber(product.retail_price),
        availability:
          product.availability === "out_of_stock"
            ? "https://schema.org/OutOfStock"
            : "https://schema.org/InStock",
      },
    });
    document.getElementById("sff-product-schema")?.remove();
    document.head.appendChild(script);
    return () => script.remove();
  }, [product, settings.currency]);

  if (loading) {
    return (
      <div className="container-x py-20">
        <LoadingState label={t("common.loading")} />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container-x py-20">
        <div className="card">
          <ErrorState
            title={t("product.notFound")}
            message={t("product.notFoundText")}
            onRetry={refetch}
          />
          <div className="flex justify-center pb-10">
            <Link to="/products" className="btn-primary">
              {t("notFound.products")}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const name = language === "sw" && product.name_sw ? product.name_sw : product.name;
  const description = language === "sw" && product.description_sw ? product.description_sw : product.description;
  const categoryName =
    language === "sw" && product.category?.name_sw ? product.category.name_sw : product.category?.name;
  const images = product.images?.length
    ? product.images
    : [{ image_url: product.primary_image, alt_text: name, is_primary: true, sort_order: 0 }];
  const available = product.availability === "in_stock" || product.availability === "low_stock";
  const wholesaleAvailable =
    product.wholesale_enabled && product.wholesale_price != null && toNumber(product.wholesale_price) > 0;
  const minWholesale = getMinimumWholesale(product);
  const maxQuantity = Math.max(1, Math.floor(toNumber(product.stock_quantity)));
  const unitPrice = getUnitPrice(product, purchaseType);
  const lineTotal = unitPrice * quantity;
  const stockNumber = toNumber(product.stock_quantity);

  const handlePurchaseType = (type: PurchaseType) => {
    setPurchaseType(type);
    if (type === "wholesale" && quantity < minWholesale) setQuantity(minWholesale);
  };

  const handleAdd = () => {
    addItem(product, quantity, purchaseType);
  };

  const handleOrderNow = () => {
    addItem(product, quantity, purchaseType);
    navigate("/checkout");
  };

  const stockBadge =
    product.availability === "in_stock"
      ? "bg-leaf-50 text-leaf-700 ring-leaf-200"
      : product.availability === "low_stock"
        ? "bg-amber-50 text-amber-700 ring-amber-200"
        : "bg-stone-100 text-stone-500 ring-stone-200";

  return (
    <>
      <div className="border-b border-stone-200 bg-[#F3EFE6]">
        <div className="container-x flex items-center gap-1.5 py-3.5 text-[11px] text-stone-500">
          <Link to="/" className="transition hover:text-forest-700">
            {t("product.home")}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link to="/products" className="transition hover:text-forest-700">
            {t("product.products")}
          </Link>
          {product.category && (
            <>
              <ChevronRight className="h-3 w-3" />
              <Link
                to={`/products?category=${product.category.slug}`}
                className="transition hover:text-forest-700"
              >
                {categoryName}
              </Link>
            </>
          )}
          <ChevronRight className="h-3 w-3" />
          <span className="truncate font-semibold text-forest-800">{name}</span>
        </div>
      </div>

      <section className="section-space">
        <div className="container-x">
          <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            {/* Gallery */}
            <div>
              <div className="relative overflow-hidden rounded-[2rem] bg-earth-100 shadow-card">
                <SmartImage
                  src={images[selectedImage]?.image_url}
                  alt={images[selectedImage]?.alt_text || name}
                  eager
                  className="aspect-[4/3]"
                  imgClassName="group-hover:scale-100"
                />
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <span className={cn("badge bg-white/95 ring-1 backdrop-blur", stockBadge)}>
                    {availabilityLabel(product.availability)}
                  </span>
                  {product.is_featured && (
                    <span className="badge bg-forest-700 text-white ring-forest-700">Featured</span>
                  )}
                </div>
              </div>
              {images.length > 1 && (
                <div className="mt-3 flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {images.map((image, index) => (
                    <button
                      key={`${image.image_url}-${index}`}
                      onClick={() => setSelectedImage(index)}
                      className={cn(
                        "shrink-0 overflow-hidden rounded-xl border-2 transition",
                        selectedImage === index
                          ? "border-forest-700 ring-2 ring-forest-700/15"
                          : "border-transparent opacity-70 hover:opacity-100",
                      )}
                      aria-label={`View image ${index + 1}`}
                    >
                      <SmartImage
                        src={image.image_url}
                        alt={image.alt_text || `${name} ${index + 1}`}
                        className="h-20 w-24"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-5 grid grid-cols-3 gap-3">
                {[
                  { icon: BadgeCheck, title: t("product.trust1") },
                  { icon: Truck, title: t("product.trust2") },
                  { icon: MessageCircle, title: t("product.trust3") },
                ].map(({ icon: Icon, title }) => (
                  <div key={title} className="rounded-2xl border border-stone-200 bg-white p-3.5 text-center">
                    <Icon className="mx-auto h-4 w-4 text-leaf-600" />
                    <p className="mt-2 text-[10px] font-semibold leading-4 text-stone-600">{title}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Buy panel */}
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em]">
                <span className="text-leaf-600">{categoryName}</span>
                {product.product_type === "livestock" && (
                  <>
                    <span className="text-stone-300">/</span>
                    <span className="text-earth-600">Livestock</span>
                  </>
                )}
              </div>
              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight tracking-[-0.02em] text-forest-900 sm:text-4xl">
                {name}
              </h1>
              <p className="mt-3 text-sm leading-7 text-stone-500">{product.short_description}</p>

              <div className="mt-6 flex flex-wrap items-end gap-x-3 gap-y-1 border-y border-stone-200 py-5">
                <span className="font-display text-4xl font-semibold text-forest-800">
                  {formatMoney(unitPrice, settings.currency)}
                </span>
                <span className="pb-1 text-xs font-medium text-stone-400">
                  {t("common.per")} {unitLabel(product.unit)} · {purchaseType === "wholesale" ? t("product.wholesale") : t("product.retail")}
                </span>
                {purchaseType === "retail" && wholesaleAvailable && (
                  <span className="ml-auto rounded-full bg-leaf-50 px-3 py-1.5 text-[10px] font-bold text-leaf-700">
                    Wholesale {formatMoney(product.wholesale_price, settings.currency)}
                  </span>
                )}
              </div>

              {wholesaleAvailable && (
                <div className="mt-5">
                  <label className="label">{t("product.purchaseType")}</label>
                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-stone-100 p-1.5">
                    {(["retail", "wholesale"] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => handlePurchaseType(type)}
                        className={cn(
                          "rounded-xl px-4 py-2.5 text-xs font-bold capitalize transition",
                          purchaseType === type
                            ? "bg-white text-forest-900 shadow-sm"
                            : "text-stone-500 hover:text-forest-700",
                        )}
                      >
                        {type === "retail" ? t("product.retail") : t("product.wholesale")}
                      </button>
                    ))}
                  </div>
                  {purchaseType === "wholesale" && (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                      <PackageCheck className="h-3.5 w-3.5" />
                      {t("product.minWholesale", { qty: minWholesale, unit: unitLabel(product.unit) })}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                <div>
                  <label className="label">{t("product.quantity")}</label>
                  <QuantityStepper
                    value={quantity}
                    min={purchaseType === "wholesale" ? minWholesale : 1}
                    max={maxQuantity}
                    onChange={setQuantity}
                    disabled={!available}
                    ariaLabel={t("product.quantity")}
                  />
                  <p className="mt-2 text-[11px] text-stone-400">
                    {stockNumber > 0
                      ? `${stockNumber} ${unitLabel(product.unit)} available`
                      : t("products.outOfStock")}
                  </p>
                </div>
                <div className="rounded-2xl bg-forest-50 px-4 py-3 text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-forest-500">{t("product.lineTotal")}</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-forest-800">
                    {formatMoney(lineTotal, settings.currency)}
                  </p>
                </div>
              </div>

              {purchaseType === "wholesale" && quantity < minWholesale && (
                <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                  {t("cart.belowMinimum")}
                </p>
              )}

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <button
                  onClick={handleAdd}
                  disabled={!available || (purchaseType === "wholesale" && quantity < minWholesale)}
                  className="btn-primary"
                >
                  <ShoppingBag className="h-4 w-4" />
                  {available ? t("product.addToCart") : t("products.outOfStock")}
                </button>
                <button
                  onClick={handleOrderNow}
                  disabled={!available || (purchaseType === "wholesale" && quantity < minWholesale)}
                  className="btn-outline"
                >
                  {t("product.orderNow")}
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  onClick={() => openWhatsApp(buildProductEnquiry(product, quantity, purchaseType, settings, language), settings.whatsapp)}
                  className="btn-whatsapp sm:col-span-2"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  {t("product.whatsapp")}
                </button>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-5 text-stone-400">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {t("product.priceNote")}
              </p>
            </div>
          </div>

          {/* Details */}
          <div className="mt-16 grid gap-10 lg:grid-cols-[1.4fr_0.6fr]">
            <div className="space-y-8">
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
                <h2 className="font-display text-2xl font-semibold text-forest-900">{t("product.description")}</h2>
                <div className="prose-brand mt-4">
                  {description.split("\n").map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>

                {product.product_type === "livestock" && (
                  <div className="mt-8 border-t border-stone-200 pt-7">
                    <h3 className="font-sans text-base font-bold text-forest-900">{t("product.livestockTitle")}</h3>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {[
                        { label: t("product.breed"), value: product.breed },
                        { label: t("product.age"), value: product.age_months != null ? t("product.ageValue", { count: product.age_months }) : "" },
                        { label: t("product.gender"), value: product.gender },
                        { label: t("product.weight"), value: product.weight_kg != null ? `${toNumber(product.weight_kg)} kg` : "" },
                      ]
                        .filter((item) => item.value)
                        .map((item) => (
                          <div key={item.label} className="rounded-xl bg-[#F7F4EC] px-4 py-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{item.label}</p>
                            <p className="mt-1 text-sm font-semibold text-forest-900">{item.value}</p>
                          </div>
                        ))}
                    </div>
                    {product.health_info && (
                      <div className="mt-4 rounded-2xl border border-leaf-100 bg-leaf-50/60 p-4">
                        <p className="flex items-center gap-1.5 text-xs font-bold text-leaf-800">
                          <BadgeCheck className="h-4 w-4" />
                          {t("product.health")}
                        </p>
                        <p className="mt-2 text-xs leading-6 text-leaf-900/80">{product.health_info}</p>
                      </div>
                    )}
                    {(product.livestock_records || []).length > 0 && (
                      <div className="mt-6">
                        <p className="text-xs font-bold text-stone-600">{t("product.verifiedAnimals")}</p>
                        <p className="mt-1 text-[11px] text-stone-400">{t("product.verifiedAnimalsText")}</p>
                        <div className="mt-3 grid gap-2 sm:grid-cols-2">
                          {(product.livestock_records || []).map((animal) => (
                            <div key={animal.id} className="rounded-xl border border-stone-200 p-3">
                              <p className="text-xs font-bold text-forest-900">
                                {t("product.animalTag")}: {animal.tag_number}
                              </p>
                              <p className="mt-1 text-[11px] text-stone-500">
                                {[animal.breed, animal.gender, animal.age_months != null ? `${animal.age_months} months` : ""]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {product.product_type === "produce" && product.harvest_info && (
                  <div className="mt-8 border-t border-stone-200 pt-7">
                    <h3 className="font-sans text-base font-bold text-forest-900">{t("product.harvest")}</h3>
                    <p className="mt-2 text-sm leading-7 text-stone-500">{product.harvest_info}</p>
                  </div>
                )}
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-3xl bg-forest-800 p-6 text-white shadow-card">
                <h3 className="font-display text-xl font-semibold">Order with confidence</h3>
                <ul className="mt-4 space-y-3 text-xs leading-6 text-forest-100">
                  {[
                    "Prices are validated by our team.",
                    "Retail and wholesale quantities supported.",
                    "Delivery or collection is confirmed with you.",
                    "Direct support on WhatsApp and phone.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-leaf-400" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-3xl border border-stone-200 bg-white p-6">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-leaf-600">Need help?</p>
                <p className="mt-2 text-sm font-bold text-forest-900">Speak with our farm team.</p>
                <p className="mt-1.5 text-xs leading-6 text-stone-500">
                  Ask about current availability, individual animals or bulk quantities.
                </p>
                <div className="mt-4 grid gap-2">
                  <a href={`tel:${settings.phone}`} className="btn-outline min-h-10 py-2 text-xs">
                    {settings.phone}
                  </a>
                  <button
                    onClick={() => openWhatsApp(buildProductEnquiry(product, quantity, purchaseType, settings, language), settings.whatsapp)}
                    className="btn-whatsapp min-h-10 py-2 text-xs"
                  >
                    <WhatsAppIcon className="h-3.5 w-3.5" />
                    {t("common.whatsapp")}
                  </button>
                </div>
              </div>
            </aside>
          </div>

          {(related || []).length > 0 && (
            <div className="mt-16 border-t border-stone-200 pt-12">
              <div className="mb-6 flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold text-forest-900">{t("product.related")}</h2>
                <Link to={`/products?category=${product.category?.slug || ""}`} className="link-underline inline-flex items-center gap-1">
                  {t("common.viewAll")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {(related || [])
                  .filter((item) => item.id !== product.id)
                  .slice(0, 4)
                  .map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
              </div>
            </div>
          )}

          <div className="mt-12">
            <Link to="/products" className="inline-flex items-center gap-2 text-xs font-bold text-stone-500 transition hover:text-forest-700">
              <ArrowLeft className="h-3.5 w-3.5" />
              {t("cart.continue")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
