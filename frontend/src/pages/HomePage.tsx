import { useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bean,
  Beef,
  Bird,
  CheckCircle2,
  Clock3,
  Handshake,
  HeartHandshake,
  Leaf,
  MapPin,
  MessageCircle,
  Phone,
  Quote,
  ShieldCheck,
  ShoppingBasket,
  Sprout,
  Truck,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useFetch } from "@/hooks/useFetch";
import type { Category, Product, Testimonial } from "@/types";
import { useSEO } from "@/lib/seo";
import { SmartImage } from "@/components/ui/SmartImage";
import { ProductCard } from "@/components/ui/ProductCard";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { DEFAULT_CATEGORY_IMAGES } from "@/lib/constants";
import { buildGeneralEnquiry, openWhatsApp } from "@/lib/whatsapp";
import { cn } from "@/lib/format";

const benefits = [
  { icon: ShieldCheck, title: "why.quality", text: "why.qualityText" },
  { icon: Sprout, title: "why.fresh", text: "why.freshText" },
  { icon: ShoppingBasket, title: "why.retail", text: "why.retailText" },
  { icon: Handshake, title: "why.service", text: "why.serviceText" },
  { icon: MessageCircle, title: "why.whatsapp", text: "why.whatsappText" },
  { icon: MapPin, title: "why.local", text: "why.localText" },
];

const steps = [
  { number: "01", title: "how.step1", text: "how.step1Text", icon: ShoppingBasket },
  { number: "02", title: "how.step2", text: "how.step2Text", icon: Bean },
  { number: "03", title: "how.step3", text: "how.step3Text", icon: MessageCircle },
  { number: "04", title: "how.step4", text: "how.step4Text", icon: CheckCircle2 },
];

const categoryIcons: Record<string, typeof Leaf> = {
  "fresh-vegetables": Leaf,
  cattle: Beef,
  goats: Sprout,
  poultry: Bird,
};

export function HomePage() {
  const { t, language } = useLanguage();
  const { settings } = useSettings();
  const { data: categories, loading: categoriesLoading } = useFetch<Category[]>("/categories");
  const { data: featured, loading: featuredLoading } = useFetch<Product[]>("/featured-products?limit=8");
  const { data: testimonials } = useFetch<Testimonial[]>("/testimonials");

  useSEO({
    title: "SENGA FRESH FARM | Fresh from Our Farms, Straight to You",
    description:
      "Fresh vegetables, cattle, goats and poultry from Chamwino, Dodoma, Tanzania. Shop retail or wholesale online, or order through WhatsApp.",
    image: "/og-image.svg",
  });

  useEffect(() => {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "sff-organization-schema";
    script.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "LocalBusiness",
      name: settings.business_name,
      description: settings.description,
      telephone: settings.phone,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Chamwino",
        addressRegion: "Dodoma",
        addressCountry: "TZ",
      },
      slogan: settings.tagline,
      url: window.location.origin,
      image: `${window.location.origin}/og-image.svg`,
    });
    document.getElementById("sff-organization-schema")?.remove();
    document.head.appendChild(script);
    return () => script.remove();
  }, [settings]);

  const heroCategories = [
    { label: "Fresh vegetables", image: DEFAULT_CATEGORY_IMAGES.vegetables },
    { label: "Cattle & goats", image: DEFAULT_CATEGORY_IMAGES.cattle },
    { label: "Poultry", image: DEFAULT_CATEGORY_IMAGES.poultry },
  ];

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-forest-950">
        <div className="absolute inset-0">
          <SmartImage
            src={settings.hero_image_url || DEFAULT_CATEGORY_IMAGES.vegetables}
            alt="Fresh farm produce — illustrative photograph"
            eager
            className="h-full w-full"
            imgClassName="scale-[1.02] object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-forest-950/95 via-forest-900/78 to-forest-950/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-forest-950/65 via-transparent to-forest-950/20" />
        </div>
        <div className="absolute inset-0 bg-hero-pattern" />

        <div className="container-x relative flex min-h-[670px] flex-col justify-center pb-12 pt-16 sm:min-h-[700px] sm:pt-20 lg:min-h-[720px]">
          <div className="max-w-3xl animate-fade-up">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-earth-200 backdrop-blur-md sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-leaf-400" />
              {t("hero.eyebrow")}
            </div>

            <h1 className="mt-7 font-display text-[2.65rem] font-semibold leading-[1.02] tracking-[-0.03em] text-white sm:text-6xl lg:text-[4.4rem]">
              {t("hero.title1")}
              <span className="mt-2 block text-earth-300">{t("hero.title2")}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-7 text-forest-100/90 sm:text-lg sm:leading-8">
              {t("hero.description")}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/products" className="btn-secondary group">
                {t("hero.explore")}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </Link>
              <Link to="/checkout" className="btn-primary border border-white/10 bg-white/10 backdrop-blur-md hover:bg-white/20">
                {t("hero.order")}
              </Link>
              <Link
                to="/contact"
                className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-white/85 transition hover:text-white"
              >
                {t("hero.contact")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="mt-12 grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-3 lg:mt-16">
            {[
              { icon: Leaf, title: "hero.trust1", sub: "hero.trust1sub" },
              { icon: ShoppingBasket, title: "hero.trust2", sub: "hero.trust2sub" },
              { icon: Truck, title: "hero.trust3", sub: "hero.trust3sub" },
            ].map(({ icon: Icon, title, sub }) => (
              <div
                key={title}
                className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3.5 backdrop-blur-md"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-leaf-500/20 text-leaf-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{t(title)}</p>
                  <p className="mt-0.5 text-[10px] text-forest-200">{t(sub)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Floating enquiry card */}
        <div className="container-x relative -mt-2 hidden justify-end pb-8 lg:flex">
          <button
            onClick={() => openWhatsApp(buildGeneralEnquiry(settings, language), settings.whatsapp)}
            className="group flex max-w-sm items-center gap-4 rounded-3xl border border-white/10 bg-cream/95 p-5 text-left shadow-lift backdrop-blur transition hover:-translate-y-1"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#1FA855] text-white shadow-md">
              <WhatsAppIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-forest-900">{t("hero.cardTitle")}</p>
              <p className="mt-1 text-[11px] leading-5 text-stone-500">{t("hero.cardText")}</p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-forest-700 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      {/* Categories */}
      <section className="section-space">
        <div className="container-x">
          <SectionHeading
            eyebrow={t("home.categoriesLabel")}
            title={t("home.categoriesTitle")}
            description={t("home.categoriesText")}
            action={
              <Link to="/products" className="link-underline inline-flex items-center gap-1.5">
                {t("common.viewAll")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categoriesLoading
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="skeleton aspect-[4/5] rounded-3xl" />
                ))
              : (categories || []).slice(0, 4).map((category, index) => {
                  const Icon = categoryIcons[category.slug] || Leaf;
                  return (
                    <Link
                      key={category.id}
                      to={`/products?category=${category.slug}`}
                      className="group relative overflow-hidden rounded-[1.7rem] bg-forest-900 shadow-card animate-fade-up"
                      style={{ animationDelay: `${index * 70}ms` }}
                    >
                      <SmartImage
                        src={category.image_url}
                        alt={category.name}
                        className="aspect-[4/5]"
                        imgClassName="opacity-90 transition duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-950/25 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-5">
                        <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-earth-200 backdrop-blur">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="font-sans text-lg font-bold leading-6 text-white">
                          {language === "sw" && category.name_sw ? category.name_sw : category.name}
                        </h3>
                        <div className="mt-2 flex items-center justify-between text-[11px] text-forest-200">
                          <span>
                            {category.product_count}{" "}
                            {category.product_count === 1 ? "product" : "products"}
                          </span>
                          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-white/20 transition group-hover:bg-earth-300 group-hover:text-forest-900">
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
          </div>
        </div>
      </section>

      {/* Featured products */}
      <section className="bg-[#F2EEE4] py-16 sm:py-20 lg:py-24">
        <div className="container-x">
          <SectionHeading
            eyebrow={t("home.featuredLabel")}
            title={t("home.featuredTitle")}
            description={t("home.featuredText")}
            action={
              <Link to="/products" className="btn-outline min-h-10 px-5 py-2.5 text-xs">
                {t("nav.products")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          {featuredLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="skeleton aspect-[4/5] rounded-[1.7rem]" />
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {(featured || []).slice(0, 8).map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
          <div className="mt-9 flex justify-center">
            <Link to="/products" className="btn-primary">
              {t("hero.explore")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="section-space overflow-hidden">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <div className="relative">
            <div className="absolute -left-5 -top-5 h-full w-full rounded-[2.2rem] border border-earth-300/50" />
            <SmartImage
              src={settings.about_image_url || DEFAULT_CATEGORY_IMAGES.vegetables}
              alt="SENGA FRESH FARM agricultural produce — illustrative photograph"
              className="relative aspect-[4/3] rounded-[2rem] shadow-soft"
            />
            <div className="absolute -bottom-6 -right-3 max-w-[220px] rounded-2xl border border-stone-200 bg-white p-4 shadow-lift sm:-right-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-leaf-50 text-leaf-600">
                  <HeartHandshake className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-forest-900">Retail & wholesale</p>
                  <p className="text-[10px] text-stone-500">For homes and businesses</p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <SectionHeading
              eyebrow={t("home.aboutLabel")}
              title={t("home.aboutTitle")}
              className="mb-0"
            />
            <p className="mt-5 text-[15px] leading-8 text-stone-600">
              {settings.about_story || settings.description}
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                { icon: BadgeCheck, text: "Honest, transparent product listings" },
                { icon: Leaf, text: "Fresh produce and livestock activities" },
                { icon: Handshake, text: "Personal retail and wholesale service" },
                { icon: MapPin, text: settings.location },
              ].map(({ icon: Icon, text }) => (
                <div key={text} className="flex items-start gap-2.5">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                  <span className="text-[13px] leading-6 text-stone-600">{text}</span>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/about" className="btn-primary">
                {t("common.learnMore")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a href={`tel:${settings.phone}`} className="btn-outline">
                <Phone className="h-4 w-4" />
                {settings.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Why choose */}
      <section className="relative overflow-hidden bg-forest-900 py-16 text-white sm:py-20 lg:py-24">
        <div className="absolute inset-0 bg-grain opacity-20" />
        <div className="absolute -left-32 bottom-0 h-96 w-96 rounded-full bg-leaf-600/10 blur-3xl" />
        <div className="container-x relative">
          <SectionHeading
            eyebrow={t("home.whyLabel")}
            title={t("home.whyTitle")}
            description={t("home.whyText")}
            light
            align="center"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {benefits.map(({ icon: Icon, title, text }, index) => (
              <div
                key={title}
                className="group rounded-2xl border border-white/10 bg-white/[0.045] p-6 transition duration-300 hover:-translate-y-1 hover:border-earth-300/30 hover:bg-white/[0.075]"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-earth-300/10 text-earth-200 transition group-hover:bg-earth-300 group-hover:text-forest-900">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-sans text-base font-bold text-white">{t(title)}</h3>
                <p className="mt-2 text-[13px] leading-6 text-forest-200">{t(text)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Activities */}
      <section className="section-space">
        <div className="container-x">
          <SectionHeading
            eyebrow={t("home.activitiesLabel")}
            title={t("home.activitiesTitle")}
            description={t("home.activitiesText")}
          />
          <div className="grid gap-5 lg:grid-cols-3">
            {[
              {
                key: "vegetables",
                title: "activities.vegetables",
                text: "activities.vegetablesText",
                image: DEFAULT_CATEGORY_IMAGES.vegetables,
                href: "/products?category=fresh-vegetables",
              },
              {
                key: "livestock",
                title: "activities.livestock",
                text: "activities.livestockText",
                image: DEFAULT_CATEGORY_IMAGES.cattle,
                href: "/products?category=cattle",
              },
              {
                key: "poultry",
                title: "activities.poultry",
                text: "activities.poultryText",
                image: DEFAULT_CATEGORY_IMAGES.poultry,
                href: "/products?category=poultry",
              },
            ].map((activity, index) => (
              <Link
                key={activity.key}
                to={activity.href}
                className={cn(
                  "group relative overflow-hidden rounded-[1.8rem] shadow-card",
                  index === 0 ? "lg:row-span-2" : "",
                )}
              >
                <SmartImage
                  src={activity.image}
                  alt={`${t(activity.title)} — illustrative photograph`}
                  className={index === 0 ? "aspect-[4/5] lg:h-full lg:aspect-auto" : "aspect-[16/9]"}
                  imgClassName="transition duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-forest-950/95 via-forest-950/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-earth-300">
                    SENGA FRESH FARM
                  </p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-white">{t(activity.title)}</h3>
                  <p className="mt-2 max-w-sm text-[13px] leading-6 text-forest-100/85">{t(activity.text)}</p>
                  <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-earth-200">
                    {t("common.viewDetails")}
                    <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Retail & wholesale */}
      <section className="bg-[#EFE9DC] py-16 sm:py-20 lg:py-24">
        <div className="container-x grid items-center gap-10 lg:grid-cols-[1fr_0.9fr]">
          <div>
            <span className="eyebrow">
              <span className="h-px w-7 bg-leaf-500/70" />
              {t("home.tradeLabel")}
            </span>
            <h2 className="display-title mt-4">{t("home.tradeTitle")}</h2>
            <p className="body-copy mt-5 max-w-lg">{t("home.tradeText")}</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/60 bg-white/60 p-5 backdrop-blur">
                <ShoppingBasket className="h-5 w-5 text-leaf-600" />
                <h3 className="mt-3 text-sm font-bold text-forest-900">Retail orders</h3>
                <p className="mt-1.5 text-xs leading-6 text-stone-500">
                  Everyday quantities for households and individual buyers.
                </p>
              </div>
              <div className="rounded-2xl bg-forest-800 p-5 text-white shadow-card">
                <Handshake className="h-5 w-5 text-earth-300" />
                <h3 className="mt-3 text-sm font-bold">Wholesale orders</h3>
                <p className="mt-1.5 text-xs leading-6 text-forest-200">
                  Bulk quantities with clear minimum order requirements per product.
                </p>
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/products" className="btn-primary">
                {t("hero.explore")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                onClick={() => openWhatsApp(buildGeneralEnquiry(settings, language), settings.whatsapp)}
                className="btn-outline"
              >
                <WhatsAppIcon className="h-4 w-4 text-[#1FA855]" />
                {t("contact.whatsapp")}
              </button>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-3 rotate-2 rounded-[2rem] border border-forest-900/10" />
            <div className="relative overflow-hidden rounded-[1.8rem] bg-forest-900 text-white shadow-lift">
              <SmartImage
                src={DEFAULT_CATEGORY_IMAGES.vegetables}
                alt="Fresh vegetables — illustrative photograph"
                className="aspect-[16/10]"
                imgClassName="opacity-60"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/50 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-earth-300">Built for flexibility</p>
                <p className="mt-2 font-display text-2xl font-semibold">
                  Buy for the home or stock your business.
                </p>
                <div className="mt-5 flex flex-wrap gap-4 text-[11px] text-forest-100">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-leaf-400" /> Retail price
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-leaf-400" /> Wholesale price
                  </span>
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-leaf-400" /> Minimum quantities
                  </span>
                </div>
              </div>
              <div className="absolute left-5 top-5 flex gap-2">
                {heroCategories.map((item) => (
                  <SmartImage
                    key={item.label}
                    src={item.image}
                    alt={item.label}
                    className="h-14 w-14 rounded-xl border-2 border-white/30 shadow-md"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How to order */}
      <section className="section-space">
        <div className="container-x">
          <SectionHeading
            eyebrow={t("home.howLabel")}
            title={t("home.howTitle")}
            description={t("home.howText")}
            align="center"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ number, title, text, icon: Icon }) => (
              <div key={number} className="relative rounded-2xl border border-stone-200/80 bg-white p-6 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-forest-50 text-forest-700">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-display text-3xl font-semibold text-earth-600">{number}</span>
                </div>
                <h3 className="mt-5 font-sans text-sm font-bold text-forest-900">{t(title)}</h3>
                <p className="mt-2 text-[12.5px] leading-6 text-stone-500">{t(text)}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex justify-center">
            <Link to="/products" className="btn-primary">
              {t("nav.order")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-y border-stone-200/70 bg-[#F2EEE4] py-16 sm:py-20">
        <div className="container-x">
          <SectionHeading
            eyebrow={t("home.storiesLabel")}
            title={t("home.storiesTitle")}
            align="center"
          />
          {(testimonials || []).length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {(testimonials || []).slice(0, 3).map((item) => (
                <figure key={item.id} className="rounded-3xl border border-stone-200 bg-white p-6 shadow-card">
                  <Quote className="h-7 w-7 text-earth-300" />
                  <blockquote className="mt-4 text-sm leading-7 text-stone-600">
                    {language === "sw" && item.quote_sw ? item.quote_sw : item.quote}
                  </blockquote>
                  <figcaption className="mt-5 border-t border-dashed border-stone-200 pt-4">
                    <p className="text-sm font-bold text-forest-900">{item.customer_name}</p>
                    {item.location && <p className="mt-0.5 text-[11px] text-stone-400">{item.location}</p>}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mx-auto max-w-3xl rounded-[2rem] border border-dashed border-earth-400/50 bg-white/60 p-8 text-center sm:p-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-earth-100 text-earth-600">
                <Quote className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-2xl font-semibold text-forest-900">
                {t("home.storiesEmptyTitle")}
              </h3>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-stone-500">{t("home.storiesEmptyText")}</p>
              <Link to="/contact" className="link-underline mt-5 inline-flex items-center gap-1.5">
                {t("home.ctaButton")}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="section-space">
        <div className="container-x">
          <div className="relative overflow-hidden rounded-[2.2rem] bg-forest-800 px-6 py-10 text-white shadow-lift sm:px-10 sm:py-12 lg:px-14">
            <div className="absolute inset-0 bg-grain opacity-20" />
            <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
            <div className="absolute -bottom-32 right-1/3 h-64 w-64 rounded-full bg-leaf-600/10 blur-3xl" />
            <div className="relative grid gap-10 lg:grid-cols-[1fr_auto] lg:items-center">
              <div>
                <span className="eyebrow-light">
                  <span className="h-px w-7 bg-earth-300/70" />
                  {t("home.contactLabel")}
                </span>
                <h2 className="mt-4 max-w-2xl font-display text-3xl font-semibold leading-tight sm:text-4xl">
                  {t("home.contactTitle")}
                </h2>
                <p className="mt-4 max-w-xl text-sm leading-7 text-forest-100">{t("home.contactText")}</p>
                <div className="mt-7 flex flex-wrap gap-3">
                  <a href={`tel:${settings.phone}`} className="btn-secondary">
                    <Phone className="h-4 w-4" />
                    {settings.phone}
                  </a>
                  <button
                    onClick={() => openWhatsApp(buildGeneralEnquiry(settings, language), settings.whatsapp)}
                    className="btn-whatsapp"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    {t("common.whatsapp")}
                  </button>
                </div>
              </div>
              <div className="grid gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur sm:min-w-64">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-earth-300" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-forest-300">{t("contact.location")}</p>
                    <p className="mt-1 text-xs text-white">{settings.location}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-earth-300" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-forest-300">{t("footer.hours")}</p>
                    <p className="mt-1 text-xs text-white">{settings.working_hours}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
