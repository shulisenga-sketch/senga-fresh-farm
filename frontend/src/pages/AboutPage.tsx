import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Eye,
  Handshake,
  HeartHandshake,
  Leaf,
  MapPin,
  Target,
} from "lucide-react";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { SmartImage } from "@/components/ui/SmartImage";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import { DEFAULT_CATEGORY_IMAGES } from "@/lib/constants";

export function AboutPage() {
  const { settings } = useSettings();
  const { t } = useLanguage();
  useSEO({
    title: "About Our Farm",
    description:
      "Learn about SENGA FRESH FARM, an agricultural and livestock business in Chamwino, Dodoma, Tanzania, supplying fresh vegetables, cattle, goats and poultry.",
    image: settings.about_image_url || "/og-image.svg",
  });

  const values = (settings.core_values || "")
    .split("·")
    .map((value) => value.trim())
    .filter(Boolean);

  return (
    <>
      <PageHero
        eyebrow="Our story"
        title={t("about.title")}
        description={t("about.intro")}
        breadcrumb={[
          { label: t("nav.home"), to: "/" },
          { label: t("nav.about") },
        ]}
        image={settings.about_image_url || DEFAULT_CATEGORY_IMAGES.vegetables}
      >
        <div className="flex flex-wrap gap-3">
          <Link to="/products" className="btn-secondary">
            {t("about.cta")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/contact" className="btn-outline-light">
            {t("nav.contact")}
          </Link>
        </div>
      </PageHero>

      <section className="section-space">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <span className="eyebrow">
              <span className="h-px w-7 bg-leaf-500/70" />
              {t("about.storyLabel")}
            </span>
            <h2 className="display-title mt-4">{t("about.storyTitle")}</h2>
            <div className="prose-brand mt-6">
              <p>{settings.about_story || settings.description}</p>
              <p>
                We operate from Chamwino, Dodoma, where our agricultural and livestock activities meet the needs of
                local households, food vendors and wholesale buyers. The business is built around direct communication,
                transparent product information and a commitment to quality.
              </p>
            </div>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {[
                "Fresh produce from our farming activities",
                "Cattle, goats and poultry",
                "Retail and wholesale quantities",
                "Direct ordering online and on WhatsApp",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
                  <span className="text-[13px] leading-6 text-stone-600">{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="relative">
            <SmartImage
              src={settings.about_image_url || DEFAULT_CATEGORY_IMAGES.vegetables}
              alt="Farm produce — illustrative photograph"
              className="aspect-[4/3] rounded-[2rem] shadow-soft"
            />
            <div className="absolute -bottom-6 left-5 flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-lift">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-forest-50 text-forest-700">
                <MapPin className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-forest-900">{settings.location}</p>
                <p className="text-[10px] text-stone-500">Proudly local</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F2EEE4] py-16 sm:py-20">
        <div className="container-x">
          <div className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[2rem] border border-stone-200 bg-white p-7 shadow-card sm:p-9">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-leaf-50 text-leaf-600">
                <Target className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold text-forest-900">{t("about.mission")}</h2>
              <p className="mt-3 text-sm leading-7 text-stone-600">{settings.mission}</p>
            </div>
            <div className="rounded-[2rem] bg-forest-800 p-7 text-white shadow-card sm:p-9">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-earth-300">
                <Eye className="h-5 w-5" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold">{t("about.vision")}</h2>
              <p className="mt-3 text-sm leading-7 text-forest-100">{settings.vision}</p>
            </div>
          </div>

          <div className="mt-14">
            <SectionHeading
              eyebrow="What guides us"
              title={t("about.values")}
              description="The principles behind how we farm, care for livestock and serve our customers."
              align="center"
            />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(values.length > 0
                ? values
                : ["Integrity", "Quality", "Care for animals and land", "Customer focus", "Community"]
              ).map((value, index) => {
                const icons = [BadgeCheck, Leaf, HeartHandshake, Handshake, MapPin, CheckCircle2];
                const Icon = icons[index % icons.length];
                return (
                  <div key={value} className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
                    <Icon className="h-5 w-5 text-leaf-600" />
                    <p className="mt-3 text-sm font-bold text-forest-900">{value}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="container-x">
          <SectionHeading
            eyebrow="From the field"
            title={t("about.activities")}
            description="Our work spans crop production, livestock and poultry, with direct service to our customers."
          />
          <div className="grid gap-5 lg:grid-cols-3">
            {[
              {
                title: "Fresh vegetables",
                text: "Our vegetable activities cover fresh produce for households, food vendors and wholesale buyers. Availability changes with the harvest, so our team confirms current stock before dispatch.",
                image: DEFAULT_CATEGORY_IMAGES.vegetables,
              },
              {
                title: "Cattle & goats",
                text: "Our livestock activities include cattle and goats. Individual animal details, weight and verified health information are confirmed directly with the buyer before a purchase is agreed.",
                image: DEFAULT_CATEGORY_IMAGES.goats,
              },
              {
                title: "Poultry",
                text: "Our poultry activities supply chickens for retail and wholesale customers. Preparation, collection and delivery arrangements are confirmed by our team.",
                image: DEFAULT_CATEGORY_IMAGES.poultry,
              },
            ].map((item) => (
              <article key={item.title} className="overflow-hidden rounded-[1.7rem] border border-stone-200 bg-white shadow-card">
                <SmartImage src={item.image} alt={`${item.title} — illustrative photograph`} className="aspect-[16/10]" />
                <div className="p-6">
                  <h3 className="font-display text-xl font-semibold text-forest-900">{item.title}</h3>
                  <p className="mt-2.5 text-[13px] leading-6 text-stone-500">{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-forest-900 py-16 text-white sm:py-20">
        <div className="container-x grid gap-10 lg:grid-cols-2">
          <div>
            <span className="eyebrow-light">
              <span className="h-px w-7 bg-earth-300/70" />
              Quality & care
            </span>
            <h2 className="display-title-light mt-4">{t("about.qualityTitle")}</h2>
            <p className="body-copy-light mt-5">{t("about.qualityText")}</p>
          </div>
          <div>
            <span className="eyebrow-light">
              <span className="h-px w-7 bg-earth-300/70" />
              Customers first
            </span>
            <h2 className="display-title-light mt-4">{t("about.customerTitle")}</h2>
            <p className="body-copy-light mt-5">{t("about.customerText")}</p>
          </div>
        </div>
      </section>

      <section className="section-space">
        <div className="container-x flex flex-col items-center rounded-[2rem] border border-stone-200 bg-white px-6 py-10 text-center shadow-card sm:px-10 sm:py-12">
          <Leaf className="h-8 w-8 text-leaf-600" />
          <h2 className="mt-4 font-display text-3xl font-semibold text-forest-900">Ready to order from the farm?</h2>
          <p className="mt-3 max-w-xl text-sm leading-7 text-stone-500">
            Browse our current catalogue or speak directly with our team about your requirements.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/products" className="btn-primary">
              {t("about.cta")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/contact" className="btn-outline">
              {t("nav.contact")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
