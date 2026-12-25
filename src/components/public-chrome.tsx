"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, Moon, Phone, Sun, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefs } from "@/components/theme-provider";

const NAV_LINKS = [
  { href: "/welcome", label: "Home" },
  { href: "/welcome#doctors", label: "Find Doctors" },
  { href: "/features", label: "Departments" },
  { href: "/welcome#features", label: "Features" },
  { href: "/about", label: "About" },
  { href: "/welcome#contact", label: "Contact" },
];

export function PublicChrome({
  children,
  onBookClick,
}: {
  children: React.ReactNode;
  onBookClick?: () => void;
}) {
  const { theme, setTheme } = usePrefs();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground overflow-x-clip">
      {/* Sticky Minimal Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-card/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/welcome" className="flex items-center shrink-0">
            <img
              src="/brand/logo-horizontal.png"
              alt="Swetha Hospitals"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-6 text-[13px] font-medium text-muted-foreground"
          >
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition-colors hover:text-brand-teal"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Button
              asChild
              variant="outline"
              size="sm"
              className="hidden sm:inline-flex rounded-full px-4"
            >
              <Link href="/login">Staff Login</Link>
            </Button>

            {onBookClick ? (
              <Button
                type="button"
                size="sm"
                onClick={onBookClick}
                className="rounded-full px-4 font-medium"
              >
                Book Appointment
              </Button>
            ) : (
              <Button asChild size="sm" className="rounded-full px-4 font-medium">
                <Link href="/welcome#book">Book Appointment</Link>
              </Button>
            )}

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-full border border-border bg-background text-foreground cursor-pointer"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Navigation */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-border bg-card px-4 py-4 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg border border-border/60 bg-background px-3 py-2.5 text-sm font-medium text-foreground hover:bg-muted"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="pt-2 flex gap-2">
              <Button asChild variant="outline" className="flex-1 rounded-full">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  Staff Portal Login
                </Link>
              </Button>
              <Button asChild variant="orange" className="flex-1 rounded-full">
                <a href="tel:+919000000000">
                  <Phone className="h-3.5 w-3.5" />
                  24/7 Helpline
                </a>
              </Button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      {/* Photo-Overlay Dark Footer (inspired by reference design, strict brand colors) */}
      <footer className="relative overflow-hidden border-t border-border bg-[#0c2626] text-white">
        <img
          src="/images/landing/hero-team.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top opacity-20"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0d2a2a]/85 via-[#0b2323]/92 to-[#071919]/98"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-14">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
                Hospital
              </p>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <Link href="/about" className="hover:text-white transition-colors">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/welcome#doctors" className="hover:text-white transition-colors">
                    Medical Team
                  </Link>
                </li>
                <li>
                  <Link href="/features" className="hover:text-white transition-colors">
                    Clinical Departments
                  </Link>
                </li>
                <li>
                  <Link href="/welcome#contact" className="hover:text-white transition-colors">
                    Contact &amp; Location
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
                Care Services
              </p>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <Link href="/welcome#doctors" className="hover:text-white transition-colors">
                    Outpatient (OP) Visits
                  </Link>
                </li>
                <li>
                  <Link href="/features" className="hover:text-white transition-colors">
                    Diagnostic Laboratory
                  </Link>
                </li>
                <li>
                  <Link href="/features" className="hover:text-white transition-colors">
                    In-House Pharmacy
                  </Link>
                </li>
                <li>
                  <Link href="/help" className="hover:text-white transition-colors">
                    24/7 Emergency Support
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
                Patient Resources
              </p>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <Link href="/faq" className="hover:text-white transition-colors">
                    Patient FAQs
                  </Link>
                </li>
                <li>
                  <Link href="/help" className="hover:text-white transition-colors">
                    Help Center
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-white transition-colors">
                    Reception Desk
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-white transition-colors">
                    Staff Portal Sign In
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
                Legal &amp; Privacy
              </p>
              <ul className="space-y-2 text-xs text-white/80">
                <li>
                  <Link href="/privacy" className="hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-white transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/refund-policy" className="hover:text-white transition-colors">
                    Billing &amp; Refund Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/account/delete-request"
                    className="hover:text-white transition-colors"
                  >
                    Data &amp; Account Deletion
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex flex-col gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-white px-2.5 py-1.5">
                <img
                  src="/brand/logo-horizontal.png"
                  alt="Swetha Hospitals"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <p className="text-xs text-white/75">
                A Better Place To Get Better · OP, Diagnostics &amp; Pharmacy
              </p>
            </div>
            <p className="text-xs text-white/60">
              © {new Date().getFullYear()} Swetha Hospitals. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
