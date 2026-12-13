import { Link } from "react-router-dom";
import {
  ArrowUp,
  Clock3,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Music2,
  Phone,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useSettings } from "@/contexts/SettingsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useFetch } from "@/hooks/useFetch";
import type { Category } from "@/types";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";

export function Footer() {
  const { settings } = useSettings();
  const { language, t } = useLanguage();
  const { data: categories } = useFetch<Category[]>("/categories");

  const socials = [
    { href: settings.facebook_url, icon: Facebook, label: "Facebook" },
    { href: settings.instagram_url, icon: Instagram, label: "Instagram" },
    { href: settings.tiktok_url, icon: Music2, label: "TikTok" },
  ].filter((item) => item.href);

  return (
    <footer className="relative overflow-hidden bg-forest-950 text-forest-100">
      <div className="absolute inset-0 bg-grain opacity-20" />
      <div className="absolute -right-40 -top-40 h-96 w-96 rounded-full border border-white/5" />
      <div className="container-x relative">
        <div className="grid gap-10 border-b border-white/10 py-14 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.7fr_0.8fr_1.2fr] lg:gap-12 lg:py-16">
          <div>
            <Logo light showTagline />
            <p className="mt-5 max-w-xs text-sm leading-7 text-forest-200">{t("footer.about")}</p>
            <div className="mt-5 flex items-center gap-2">
              {socials.map(({ href, icon: Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-forest-200 transition hover:border-earth-300/50 hover:bg-white/5 hover:text-white"
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
              <a
                href={`https://wa.me/${(settings.whatsapp || "+255784803072").replace(/\D/g, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-forest-200 transition hover:border-[#1FA855]/60 hover:bg-[#1FA855]/10 hover:text-white"
              >
                <WhatsAppIcon className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-earth-300">
              {t("footer.quickLinks")}
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-forest-200">
              {[
                { to: "/", label: t("nav.home") },
                { to: "/about", label: t("nav.about") },
                { to: "/products", label: t("nav.products") },
                { to: "/track-order", label: t("nav.track") },
                { to: "/contact", label: t("nav.contact") },
              ].map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className="transition hover:text-white">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-earth-300">
              {t("footer.categories")}
            </h3>
            <ul className="mt-5 space-y-3 text-sm text-forest-200">
              {(categories || []).map((category) => (
                <li key={category.id}>
                  <Link to={`/products?category=${category.slug}`} className="transition hover:text-white">
                    {language === "sw" && category.name_sw ? category.name_sw : category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/products" className="transition hover:text-white">
                  {t("common.viewAll")}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-sans text-[11px] font-bold uppercase tracking-[0.2em] text-earth-300">
              {t("footer.contact")}
            </h3>
            <ul className="mt-5 space-y-4 text-sm text-forest-200">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-leaf-400" />
                <span>{settings.location}</span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-leaf-400" />
                <a href={`tel:${settings.phone}`} className="transition hover:text-white">
                  {settings.phone}
                </a>
              </li>
              {settings.email && (
                <li className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-leaf-400" />
                  <a href={`mailto:${settings.email}`} className="break-all transition hover:text-white">
                    {settings.email}
                  </a>
                </li>
              )}
              <li className="flex items-start gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-leaf-400" />
                <span>{settings.working_hours}</span>
              </li>
            </ul>
            <Link to="/products" className="mt-6 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-earth-200 transition hover:text-white">
              {t("footer.order")}
              <ArrowUp className="h-3.5 w-3.5 rotate-45" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col gap-4 py-6 text-[11px] leading-5 text-forest-300 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {settings.business_name}. {t("footer.rights")}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to="/privacy" className="transition hover:text-white">
              {t("footer.privacy")}
            </Link>
            <Link to="/admin/login" className="transition hover:text-white">
              {t("footer.admin")}
            </Link>
            <span className="text-forest-400">{t("footer.photos")}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
