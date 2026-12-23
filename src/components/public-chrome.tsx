import Link from "next/link";
import { Button } from "@/components/ui/button";

export function PublicChrome({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur-xs">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/welcome" className="flex items-center">
            <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-8 w-auto object-contain" />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-muted-foreground">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/features" className="hover:text-foreground">Departments</Link>
            <Link href="/help" className="hover:text-foreground">Help Center</Link>
            <Link href="/faq" className="hover:text-foreground">FAQ</Link>
            <Link href="/contact" className="hover:text-foreground">Contact</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Button asChild size="sm">
              <Link href="/login">Staff Login</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-7 w-auto object-contain" />
            <p className="mt-2 text-xs text-muted-foreground">A Better Place To Get Better · OP, Diagnostics &amp; Pharmacy</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <Link href="/about" className="hover:text-foreground">About</Link>
            <Link href="/features" className="hover:text-foreground">Features</Link>
            <Link href="/contact" className="hover:text-foreground">Contact</Link>
            <Link href="/help" className="hover:text-foreground">Help</Link>
            <Link href="/privacy" className="hover:text-foreground">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-foreground">Terms</Link>
            <Link href="/refund-policy" className="hover:text-foreground">Refund Policy</Link>
            <Link href="/account/delete-request" className="hover:text-foreground">Delete Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
