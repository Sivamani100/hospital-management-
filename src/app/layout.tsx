import type { Metadata } from "next";
import "@fontsource-variable/google-sans-flex";
import "@fontsource-variable/google-sans";
import { Toaster } from "sonner";
import { ThemeLangProvider } from "@/components/theme-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Swetha Hospitals — Hospital Management",
    template: "%s · Swetha Hospitals",
  },
  description:
    "Connected OP Reception, Laboratory Diagnostics, Pharmacy Billing, IP Management, and Administration for Swetha Hospitals.",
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
          {children}
          <Toaster
            position="top-right"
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
