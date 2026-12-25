import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const SKIP_AUTH_PREFIXES = [
  "/api/health",
  "/api/cron/",
  "/api/public/",
  "/manifest.webmanifest",
  "/robots.txt",
  "/sitemap.xml",
  "/errors/",
  "/offline",
  "/maintenance",
];

const PUBLIC_PREFIXES = [
  ...SKIP_AUTH_PREFIXES,
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/auth/",
  "/invite/",
  "/welcome",
  "/about",
  "/features",
  "/contact",
  "/faq",
  "/help",
  "/privacy",
  "/terms",
  "/refund-policy",
  "/account/delete-request",
];

export async function updateSession(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (SKIP_AUTH_PREFIXES.some((p) => pathname === p || pathname.startsWith(p))) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
          Object.entries(headers ?? {}).forEach(([key, value]) =>
            supabaseResponse.headers.set(key, value)
          );
        },
      },
    }
  );

  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = Boolean(data?.claims?.sub);

  const isPublic =
    pathname === "/" ||
    PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p));

  if (!isAuthenticated && !isPublic) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return supabaseResponse;
}
