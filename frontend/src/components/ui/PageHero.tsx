import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { SmartImage } from "./SmartImage";

interface PageHeroProps {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumb?: Array<{ label: string; to?: string }>;
  image?: string;
  children?: ReactNode;
}

export function PageHero({ eyebrow, title, description, breadcrumb, image, children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden bg-forest-800 text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(216,195,165,0.15),transparent_35%),radial-gradient(circle_at_80%_80%,rgba(62,142,65,0.28),transparent_38%)]" />
      <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
      <div className="absolute -right-8 top-24 h-36 w-36 rounded-full border border-earth-300/15" />
      <div className="container-x relative grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-24">
        <div className="max-w-2xl">
          {breadcrumb && breadcrumb.length > 0 && (
            <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-forest-200">
              {breadcrumb.map((item, index) => (
                <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
                  {item.to ? (
                    <Link to={item.to} className="transition hover:text-white">
                      {item.label}
                    </Link>
                  ) : (
                    <span className="text-earth-200">{item.label}</span>
                  )}
                  {index < breadcrumb.length - 1 && <ChevronRight className="h-3 w-3 text-forest-300" />}
                </span>
              ))}
            </nav>
          )}
          {eyebrow && (
            <span className="eyebrow-light">
              <span className="h-px w-7 bg-earth-300/70" />
              {eyebrow}
            </span>
          )}
          <h1 className="mt-4 font-display text-4xl font-semibold leading-[1.04] tracking-[-0.025em] sm:text-5xl lg:text-[3.5rem]">
            {title}
          </h1>
          {description && <p className="mt-5 max-w-xl text-[15px] leading-7 text-forest-100 sm:text-base">{description}</p>}
          {children && <div className="mt-8">{children}</div>}
        </div>
        {image && (
          <div className="relative hidden lg:block">
            <div className="absolute -inset-4 rounded-[2.5rem] border border-white/10" />
            <SmartImage
              src={image}
              alt=""
              eager
              className="aspect-[5/4] rounded-[2rem] shadow-lift"
              imgClassName="opacity-95"
            />
            <div className="absolute inset-0 rounded-[2rem] bg-gradient-to-t from-forest-950/40 via-transparent to-transparent" />
          </div>
        )}
      </div>
    </section>
  );
}
