import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  PackageSearch,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSEO } from "@/lib/seo";
import { formatDate, formatMoney } from "@/lib/format";
import { openWhatsApp } from "@/lib/whatsapp";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { LAST_ORDER_KEY } from "./CheckoutPage";

interface LastOrder {
  reference: string;
  phone: string;
  total?: string | number;
  currency?: string;
  created_at?: string;
}

export function OrderSuccessPage() {
  const { settings } = useSettings();
  const { language, t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const order = useMemo<LastOrder | null>(() => {
    try {
      const raw = localStorage.getItem(LAST_ORDER_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as LastOrder;
      return parsed?.reference ? parsed : null;
    } catch {
      return null;
    }
  }, []);

  useSEO({
    title: t("success.title"),
    description: "Your order has been received by SENGA FRESH FARM.",
    noIndex: true,
  });

  const copyReference = async () => {
    if (!order) return;
    try {
      await navigator.clipboard.writeText(order.reference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const whatsappMessage = order
    ? language === "sw"
      ? `Habari ${settings.business_name},\n\nNimeweka oda kwenye tovuti.\nNamba ya oda: ${order.reference}\n\nTafadhali nithibitishie upatikanaji na maelezo ya usafirishaji au kuchukua.`
      : `Hello ${settings.business_name},\n\nI have just placed an order on your website.\nOrder reference: ${order.reference}\n\nPlease confirm availability and delivery or collection details.`
    : "";

  const trackLink = order
    ? `/track-order?reference=${encodeURIComponent(order.reference)}&phone=${encodeURIComponent(order.phone)}`
    : "/track-order";

  return (
    <section className="section-space">
      <div className="container-x">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-leaf-100 text-leaf-700 animate-fade-up">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <p className="eyebrow mt-6 justify-center">
            <span className="h-px w-7 bg-leaf-500/70" />
            {t("success.reference")}
          </p>
          <h1 className="display-title mt-4">{t("success.title")}</h1>
          <p className="body-copy mx-auto mt-4 max-w-xl">{t("success.intro")}</p>
        </div>

        {order ? (
          <div className="mx-auto mt-10 max-w-2xl overflow-hidden rounded-[2rem] border border-stone-200 bg-white shadow-card">
            <div className="bg-forest-800 px-6 py-7 text-center text-white sm:px-10">
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-earth-200">
                {t("success.reference")}
              </p>
              <p className="mt-2 font-display text-3xl font-semibold tracking-wide sm:text-4xl">
                {order.reference}
              </p>
              <button
                type="button"
                onClick={copyReference}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[11px] font-bold text-white transition hover:bg-white/20"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? t("common.copied") : t("success.copy")}
              </button>
            </div>

            <div className="grid gap-4 px-6 py-6 sm:grid-cols-2 sm:px-10">
              <div className="rounded-2xl bg-[#F7F4EC] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{t("common.phone")}</p>
                <p className="mt-1 text-sm font-bold text-forest-900">{order.phone}</p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EC] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{t("common.total")}</p>
                <p className="mt-1 text-sm font-bold text-forest-900">
                  {order.total != null ? formatMoney(order.total, order.currency || settings.currency) : "—"}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EC] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{t("common.date")}</p>
                <p className="mt-1 text-sm font-bold text-forest-900">
                  {formatDate(order.created_at || new Date().toISOString(), language)}
                </p>
              </div>
              <div className="rounded-2xl bg-[#F7F4EC] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{t("common.status")}</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-amber-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  {t("status.pending")}
                </p>
              </div>
            </div>

            <div className="mx-6 mb-6 flex items-start gap-2 rounded-2xl bg-leaf-50 p-4 text-[11px] leading-5 text-leaf-900 sm:mx-10">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-600" />
              {t("success.saveNote")}
            </div>

            <div className="grid gap-2 border-t border-stone-200 bg-[#FAF8F2] px-6 py-6 sm:grid-cols-2 sm:px-10">
              <Link to={trackLink} className="btn-primary">
                <PackageSearch className="h-4 w-4" />
                {t("success.track")}
              </Link>
              <button
                type="button"
                onClick={() => openWhatsApp(whatsappMessage, settings.whatsapp)}
                className="btn-whatsapp"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {t("success.whatsapp")}
              </button>
              <Link to="/products" className="btn-outline sm:col-span-2">
                <ShoppingBag className="h-4 w-4" />
                {t("success.shop")}
              </Link>
            </div>
          </div>
        ) : (
          <div className="mx-auto mt-10 max-w-xl rounded-[2rem] border border-stone-200 bg-white p-8 text-center shadow-card">
            <Truck className="mx-auto h-9 w-9 text-leaf-600" />
            <h2 className="mt-4 font-display text-2xl font-semibold text-forest-900">{t("track.title")}</h2>
            <p className="mt-2 text-sm leading-7 text-stone-500">{t("success.saveNote")}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link to="/track-order" className="btn-primary">
                {t("track.submit")}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/products" className="btn-outline">
                {t("cart.continue")}
              </Link>
            </div>
          </div>
        )}

        <div className="mx-auto mt-8 max-w-2xl text-center">
          <Link to="/" className="link-underline">
            {t("notFound.home")}
          </Link>
        </div>
      </div>
    </section>
  );
}
