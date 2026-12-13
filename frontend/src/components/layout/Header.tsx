import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  Menu,
  Phone,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSettings } from "@/contexts/SettingsContext";
import { useCart } from "@/contexts/CartContext";
import { cn } from "@/lib/format";

export function Header() {
  const { t } = useLanguage();
  const { settings } = useSettings();
  const { count, openCart } = useCart();
  const location = useLocation();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  const nav = [
    { to: "/", label: t("nav.home") },
    { to: "/about", label: t("nav.about") },
    { to: "/products", label: t("nav.products") },
    { to: "/contact", label: t("nav.contact") },
  ];

  return (
    <>
      <div className="bg-forest-900 text-forest-100">
        <div className="container-x flex h-9 items-center justify-between gap-4 text-[10.5px] font-medium sm:text-[11px]">
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden h-3 w-px bg-forest-600 sm:block" />
            <span className="truncate">{t("announcement")}</span>
          </div>
          <div className="hidden shrink-0 items-center gap-5 sm:flex">
            <Link to="/track-order" className="inline-flex items-center gap-1.5 text-earth-200 transition hover:text-white">
              <Truck className="h-3 w-3" />
              {t("nav.track")}
            </Link>
            <a
              href={`tel:${settings.phone || "+255784803072"}`}
              className="inline-flex items-center gap-1.5 transition hover:text-white"
            >
              <Phone className="h-3 w-3" />
              {settings.phone || "+255 784 803 072"}
            </a>
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-40 border-b transition-all duration-300",
          scrolled
            ? "border-stone-200/80 bg-cream/95 shadow-[0_8px_30px_-22px_rgba(23,77,50,0.4)] backdrop-blur-xl"
            : "border-transparent bg-cream/85 backdrop-blur-md",
        )}
      >
        <div className="container-x flex h-[72px] items-center justify-between gap-2 sm:h-[78px] sm:gap-4">
          <Link to="/" className="shrink-0">
            {settings.logo_url && settings.logo_url !== "/logo.svg" ? (
              <img src={settings.logo_url} alt={settings.business_name} className="h-11 w-auto max-w-[220px] object-contain" />
            ) : (
              <Logo />
            )}
          </Link>

          <nav className="hidden items-center gap-8 lg:flex" aria-label="Main navigation">
            {nav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "relative py-2 text-[13px] font-bold tracking-wide transition",
                    isActive ? "text-forest-800" : "text-stone-600 hover:text-forest-700",
                    "after:absolute after:-bottom-0.5 after:left-0 after:h-[2px] after:rounded-full after:bg-leaf-500 after:transition-all",
                    isActive ? "after:w-full" : "after:w-0 hover:after:w-full",
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={openCart}
              aria-label={`${t("nav.cart")} (${count})`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white/70 text-forest-800 transition hover:border-forest-300 hover:bg-white"
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-leaf-600 px-1 text-[10px] font-bold text-white ring-2 ring-cream">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
            <Link to="/products" className="btn-primary hidden min-h-10 px-5 py-2.5 text-xs sm:inline-flex">
              {t("nav.order")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white/70 text-forest-800 transition hover:border-forest-300 hover:bg-white lg:hidden"
              aria-label={t("nav.menu")}
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label={t("common.close")}
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 bg-forest-950/50 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 right-0 flex w-[min(88vw,380px)] flex-col bg-cream shadow-lift animate-slide-in">
            <div className="flex h-[78px] items-center justify-between border-b border-stone-200 px-5">
              <Logo compact />
              <button
                onClick={() => setMobileOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-600"
                aria-label={t("common.close")}
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-7">
              <nav className="space-y-1" aria-label="Mobile navigation">
                {nav.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    className={({ isActive }) =>
                      cn(
                        "block rounded-2xl px-4 py-3.5 text-base font-bold transition",
                        isActive ? "bg-forest-700 text-white" : "text-forest-900 hover:bg-white",
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
                <NavLink
                  to="/track-order"
                  className="block rounded-2xl px-4 py-3.5 text-base font-bold text-forest-900 transition hover:bg-white"
                >
                  {t("nav.track")}
                </NavLink>
              </nav>

              <div className="mt-6 space-y-3 border-t border-stone-200 pt-6">
                <Link to="/products" className="btn-primary w-full">
                  {t("nav.order")}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a href={`tel:${settings.phone}`} className="btn-outline w-full">
                  <Phone className="h-4 w-4" />
                  {settings.phone}
                </a>
              </div>

              <div className="mt-8 rounded-2xl bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-leaf-600">
                  <MapPin className="h-4 w-4" />
                  {settings.location}
                </div>
                <p className="mt-2 text-xs leading-6 text-stone-500">{settings.working_hours}</p>
              </div>
            </div>
            <div className="border-t border-stone-200 p-5">
              <LanguageSwitcher />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
