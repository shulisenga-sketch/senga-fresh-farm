import { useEffect, useState } from "react";
import { DEFAULT_PRODUCT_IMAGE } from "@/lib/constants";
import { cn } from "@/lib/format";

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

function optimiseUrl(url?: string) {
  if (!url) return DEFAULT_PRODUCT_IMAGE;
  if (url.includes("ayomsfoods.com") || url.includes("nigerian-fresh-quality-crops")) {
    return "/images/fresh-vegetables.svg";
  }
  if (url.includes("tanganyikafoodresources.co.tz")) {
    return "/images/cattle.svg";
  }
  if (url.includes("blogspot.com") || url.includes("Goat-Farming")) {
    return "/images/goats.svg";
  }
  if (url.includes("volga-vet.com")) {
    return "/images/poultry.svg";
  }
  if (url.includes("thepasarfresh.com")) {
    return "/images/farm-life.svg";
  }
  try {
    const parsed = new URL(url, window.location.origin);
    if (
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") &&
      parsed.port === "8080" &&
      parsed.pathname.startsWith("/uploads/")
    ) {
      return parsed.pathname;
    }
  } catch {
    // Keep the original value when it is not a valid URL.
  }
  if (url.includes("res.cloudinary.com") && url.includes("/upload/") && !url.includes("/upload/f_auto")) {
    return url.replace("/upload/", "/upload/f_auto,q_auto,c_limit,w_1200/");
  }
  return url;
}

export function SmartImage({ src, alt, className, imgClassName, eager }: SmartImageProps) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const source = failed ? DEFAULT_PRODUCT_IMAGE : optimiseUrl(src);
  return (
    <div className={cn("overflow-hidden bg-earth-100", className)}>
      <img
        src={source}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onError={() => setFailed(true)}
        className={cn(
          "h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.035]",
          imgClassName,
        )}
      />
    </div>
  );
}
