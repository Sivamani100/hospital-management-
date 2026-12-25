import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const scriptSrc = isDev
  ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
  : "script-src 'self' 'unsafe-inline'";

function buildSecurityHeaders(options: { allowSameOriginFrame: boolean }) {
  const frameDirective = options.allowSameOriginFrame
    ? "frame-ancestors 'self'"
    : "frame-ancestors 'none'";

  return [
    {
      key: "X-Frame-Options",
      value: options.allowSameOriginFrame ? "SAMEORIGIN" : "DENY",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-DNS-Prefetch-Control", value: "off" },
    { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    {
      key: "Strict-Transport-Security",
      value: "max-age=63072000; includeSubDomains; preload",
    },
    {
      key: "Content-Security-Policy",
      value: [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https://*.supabase.co",
        "font-src 'self' data:",
        "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
        "frame-src 'self' https://*.supabase.co blob:",
        "object-src 'self' https://*.supabase.co blob:",
        frameDirective,
        "base-uri 'self'",
        "form-action 'self'",
        ...(process.env.VERCEL === "1" ? ["upgrade-insecure-requests"] : []),
      ].join("; "),
    },
  ];
}

const strictSecurityHeaders = buildSecurityHeaders({ allowSameOriginFrame: false });
const printFrameHeaders = buildSecurityHeaders({ allowSameOriginFrame: true });

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "192.168.56.1",
    "10.192.40.224",
    "127.0.0.1",
  ],
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/((?!print(?:/|$)).*)",
        headers: strictSecurityHeaders,
      },
      {
        source: "/print/:path*",
        headers: printFrameHeaders,
      },
    ];
  },
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
