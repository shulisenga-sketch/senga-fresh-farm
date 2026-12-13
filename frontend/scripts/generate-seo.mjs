#!/usr/bin/env node
/**
 * Keeps robots.txt and sitemap.xml pointed at the deployed storefront.
 * Set VITE_SITE_URL when building (for example on Render). Without it the
 * checked-in placeholder URLs are left untouched, which is safe for local work.
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const siteUrl = (process.env.VITE_SITE_URL || "").trim().replace(/\/+$/, "");

if (!siteUrl) {
  console.log("[seo] VITE_SITE_URL is not set; keeping placeholder sitemap URLs.");
  process.exit(0);
}

let origin;
try {
  origin = new URL(siteUrl);
} catch {
  console.error(`[seo] VITE_SITE_URL is not a valid URL: ${siteUrl}`);
  process.exit(1);
}
if (!["http:", "https:"].includes(origin.protocol)) {
  console.error("[seo] VITE_SITE_URL must start with http:// or https://");
  process.exit(1);
}

const publicDir = resolve(process.cwd(), "public");
const placeholder = "https://YOUR-FRONTEND.onrender.com";

for (const file of ["robots.txt", "sitemap.xml"]) {
  const path = resolve(publicDir, file);
  const contents = await readFile(path, "utf8");
  await writeFile(path, contents.split(placeholder).join(siteUrl), "utf8");
  console.log(`[seo] Wrote ${file} for ${siteUrl}`);
}
