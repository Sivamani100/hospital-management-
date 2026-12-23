import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://swetha-hospitals.vercel.app";
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/about", "/features", "/contact", "/faq", "/help", "/privacy", "/terms", "/refund-policy"],
        disallow: [
          "/admin/",
          "/op/",
          "/lab/",
          "/pharmacy/",
          "/print/",
          "/display/",
          "/account/",
          "/api/",
          "/notifications",
          "/messages",
          "/shift",
          "/saved",
          "/history",
          "/search",
          "/login",
          "/signup",
          "/forgot-password",
          "/reset-password",
          "/auth/",
        ],
      },
    ],
    sitemap: `${siteUrl.replace(/\/$/, "")}/sitemap.xml`,
  };
}
