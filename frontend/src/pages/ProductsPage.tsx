import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  Filter,
  PackageSearch,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { Category, Product } from "@/types";
import { useFetch } from "@/hooks/useFetch";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useSEO } from "@/lib/seo";
import { PageHero } from "@/components/ui/PageHero";
import { ProductCard } from "@/components/ui/ProductCard";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/Feedback";
import { Pagination } from "@/components/ui/Pagination";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { DEFAULT_CATEGORY_IMAGES } from "@/lib/constants";
import { buildGeneralEnquiry, openWhatsApp } from "@/lib/whatsapp";
import { cn } from "@/lib/format";

export function ProductsPage() {
  const { t, language } = useLanguage();
  const { settings } = useSettings();
  const [params, setParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState(params.get("search") || "");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const category = params.get("category") || "";
  const search = params.get("search") || "";
  const sort = params.get("sort") || "featured";
  const inStock = params.get("in_stock") === "true";
  const page = Math.max(1, Number(params.get("page") || 1));

  const { data: categories } = useFetch<Category[]>("/categories");
  const query = useMemo(() => {
    const queryParams = new URLSearchParams();
    queryParams.set("page", String(page));
    queryParams.set("per_page", "12");
    queryParams.set("sort", sort);
    if (category) queryParams.set("category", category);
    if (search) queryParams.set("search", search);
    if (inStock) queryParams.set("in_stock", "true");
    return `/products?${queryParams.toString()}`;
  }, [category, inStock, page, search, sort]);

  const { data: products, meta, loading, error, refetch } = useFetch<Product[]>(query);
  const totalResults = meta?.total ?? products?.length ?? 0;

  useSEO({
    title: "Our Products",
    description:
      "Browse fresh vegetables, cattle, goats and poultry from SENGA FRESH FARM. Compare retail and wholesale prices and order online or through WhatsApp.",
    image: DEFAULT_CATEGORY_IMAGES.vegetables,
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const current = params.get("search") || "";
      if (searchInput.trim() === current.trim()) return;
      const next = new URLSearchParams(params);
      if (searchInput.trim()) next.set("search", searchInput.trim());
      else next.delete("search");
      next.delete("page");
      setParams(next, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchInput, params, setParams]);

  const updateParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };

  const clearFilters = () => {
    setSearchInput("");
    setParams({});
  };

  const activeCategory = categories?.find((item) => item.slug === category);
  const heroImage =
    activeCategory?.image_url || settings.hero_image_url || DEFAULT_CATEGORY_IMAGES.vegetables;
  const activeFilterCount = Number(Boolean(category)) + Number(Boolean(search)) + Number(inStock);

  return (
    <>
      <PageHero
        eyebrow="Our catalogue"
        title={t("products.title")}
        description={t("products.intro")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.products") },
        ]}
        image={heroImage}
      />

      <section className="section-space">
        <div className="container-x">
          <div className="-mt-2 mb-8 rounded-3xl border border-stone-200/90 bg-white p-4 shadow-[0_14px_40px_-28px_rgba(23,77,50,0.35)] sm:p-5">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    type="search"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder={t("products.searchPlaceholder")}
                    aria-label={t("common.search")}
                    className="input pl-11 pr-10"
                  />
                  {searchInput && (
                    <button
                      onClick={() => setSearchInput("")}
                      aria-label={t("common.clear")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-52 sm:flex-none">
                    <SlidersHorizontal className="pointer-events-none absolute left-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <select
                      value={sort}
                      onChange={(event) => updateParam("sort", event.target.value)}
                      aria-label={t("products.sort")}
                      className="select py-3 pl-9 text-sm"
                    >
                      <option value="featured">{t("products.sortFeatured")}</option>
                      <option value="newest">{t("products.sortNewest")}</option>
                      <option value="price_asc">{t("products.sortPriceLow")}</option>
                      <option value="price_desc">{t("products.sortPriceHigh")}</option>
                      <option value="name_asc">{t("products.sortName")}</option>
                    </select>
                  </div>
                  <button
                    onClick={() => setFiltersOpen((value) => !value)}
                    className={cn(
                      "flex h-12 items-center gap-2 rounded-2xl border px-4 text-xs font-bold transition lg:hidden",
                      filtersOpen || activeFilterCount
                        ? "border-forest-300 bg-forest-50 text-forest-800"
                        : "border-stone-300 bg-white text-stone-600",
                    )}
                  >
                    <Filter className="h-3.5 w-3.5" />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forest-700 text-[9px] text-white">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              <div className={cn("lg:block", filtersOpen ? "block" : "hidden")}>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => updateParam("category")}
                    className={cn(
                      "rounded-full border px-4 py-2 text-xs font-bold transition",
                      !category
                        ? "border-forest-700 bg-forest-700 text-white"
                        : "border-stone-200 bg-white text-stone-600 hover:border-forest-300",
                    )}
                  >
                    {t("products.allCategories")}
                  </button>
                  {(categories || []).map((item) => (
                    <button
                      key={item.id}
                      onClick={() => updateParam("category", item.slug)}
                      className={cn(
                        "rounded-full border px-4 py-2 text-xs font-bold transition",
                        category === item.slug
                          ? "border-forest-700 bg-forest-700 text-white"
                          : "border-stone-200 bg-white text-stone-600 hover:border-forest-300",
                      )}
                    >
                      {language === "sw" && item.name_sw ? item.name_sw : item.name}
                    </button>
                  ))}
                  <span className="mx-1 hidden h-5 w-px bg-stone-200 sm:block" />
                  <button
                    onClick={() => updateParam("in_stock", inStock ? undefined : "true")}
                    className={cn(
                      "rounded-full border px-4 py-2 text-xs font-bold transition",
                      inStock
                        ? "border-leaf-500 bg-leaf-50 text-leaf-700"
                        : "border-stone-200 bg-white text-stone-600 hover:border-forest-300",
                    )}
                  >
                    {t("products.inStock")}
                  </button>
                  {activeFilterCount > 0 && (
                    <button
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold text-stone-500 transition hover:text-forest-700"
                    >
                      <X className="h-3 w-3" />
                      {t("common.clear")}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-leaf-600">
                {activeCategory
                  ? language === "sw" && activeCategory.name_sw
                    ? activeCategory.name_sw
                    : activeCategory.name
                  : t("nav.products")}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                {t(totalResults === 1 ? "products.resultsOne" : "products.results", { count: totalResults })}
              </p>
            </div>
            {search && (
              <p className="hidden text-xs text-stone-400 sm:block">
                “{search}” <span className="mx-1">·</span> {totalResults}{" "}
                {totalResults === 1 ? "result" : "results"}
              </p>
            )}
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div key={index} className="skeleton aspect-[4/5] rounded-[1.7rem]" />
              ))}
            </div>
          ) : error ? (
            <div className="card">
              <ErrorState
                title={t("products.loadError")}
                message={error}
                onRetry={refetch}
              />
            </div>
          ) : (products || []).length === 0 ? (
            <div className="card">
              <EmptyState
                title={t("products.empty")}
                message={t("products.emptyText")}
                icon={<PackageSearch className="h-7 w-7" />}
                action={
                  <button onClick={clearFilters} className="btn-primary">
                    {t("products.allCategories")}
                  </button>
                }
              />
            </div>
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {(products || []).map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
              <Pagination
                page={meta?.page || 1}
                totalPages={meta?.total_pages || 1}
                onPage={(next) => {
                  updateParam("page", String(next));
                  window.scrollTo({ top: 260, behavior: "smooth" });
                }}
                className="mt-12"
              />
            </>
          )}

          <div className="mt-14 flex flex-col items-center justify-between gap-4 rounded-3xl bg-forest-800 px-6 py-7 text-white shadow-card sm:flex-row sm:px-8">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-earth-300">Buying in bulk?</p>
              <h2 className="mt-1.5 font-display text-2xl font-semibold">Ask us about wholesale quantities.</h2>
              <p className="mt-1.5 text-xs leading-6 text-forest-200">
                Our team can confirm current stock, minimum quantities and delivery arrangements.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                onClick={() => openWhatsApp(buildGeneralEnquiry(settings, language), settings.whatsapp)}
                className="btn-whatsapp"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {t("common.whatsapp")}
              </button>
              <Link to="/contact" className="btn-outline-light">
                {t("nav.contact")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
