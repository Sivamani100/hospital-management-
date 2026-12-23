import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://swetha-hospitals.vercel.app").replace(/\/$/, "");
  const now = new Date();
  const routes = [
    "",
    "/welcome",
    "/about",
    "/features",
    "/contact",
    "/faq",
    "/help",
    "/privacy",
    "/terms",
    "/refund-policy",
  ];
  return routes.map((route) => ({
    url: `${base}${route}`,
    lastModified: now,
    changeFrequency: route === "" ? "weekly" : "monthly",
    priority: route === "" ? 1 : 0.6,
  }));
}
