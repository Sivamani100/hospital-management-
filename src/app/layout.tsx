import type { Metadata, Viewport } from "next";
import "@fontsource-variable/google-sans-flex";
import "@fontsource-variable/google-sans";
import { Toaster } from "sonner";
import { ThemeLangProvider } from "@/components/theme-provider";
import { BillDrawerProvider } from "@/components/shared/bill-drawer";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Swetha Hospitals — Hospital Management",
    template: "%s · Swetha Hospitals",
  },
  description:
    "Connected OP Reception, Laboratory Diagnostics, Pharmacy Billing, IP Management, and Administration for Swetha Hospitals.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Swetha HIS",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#17504f" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1212" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full bg-background text-foreground font-sans">
        <ThemeLangProvider>
          <BillDrawerProvider>{children}</BillDrawerProvider>
          <Toaster
            position="top-center"
            richColors={false}
            toastOptions={{
              className:
                "border border-border bg-card text-foreground shadow-sm text-sm rounded-lg",
            }}
          />
        </ThemeLangProvider>
      </body>
    </html>
  );
}
