import { Link } from "react-router-dom";
import { ArrowRight, Home, PackageSearch } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";

export function NotFoundPage() {
  const { t } = useLanguage();
  useSEO({ title: t("notFound.title"), noIndex: true });

  return (
    <section className="section-space">
      <div className="container-x">
        <div className="mx-auto max-w-xl rounded-[2rem] border border-stone-200 bg-white px-6 py-14 text-center shadow-card sm:px-10">
          <p className="font-display text-7xl font-semibold text-forest-200">404</p>
          <div className="mx-auto mt-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-earth-100 text-earth-600">
            <PackageSearch className="h-6 w-6" />
          </div>
          <h1 className="mt-5 font-display text-3xl font-semibold text-forest-900">{t("notFound.title")}</h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-stone-500">{t("notFound.text")}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-2">
            <Link to="/" className="btn-primary">
              <Home className="h-4 w-4" />
              {t("notFound.home")}
            </Link>
            <Link to="/products" className="btn-outline">
              {t("notFound.products")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
