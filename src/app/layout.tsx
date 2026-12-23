import type { Metadata } from "next";
import "@fontsource-variable/google-sans-flex";
import "@fontsource-variable/google-sans";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Swetha Hospitals — Hospital Management",
    template: "%s · Swetha Hospitals",
  },
  description:
    "OP Reception, Laboratory Diagnostics, and Pharmacy Billing System for Swetha Hospitals — A Better Place To Get Better.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-background text-foreground font-sans">
        {children}
        <Toaster
          position="top-right"
          richColors={false}
          toastOptions={{
            className:
              "border border-border bg-white text-foreground shadow-sm text-sm rounded-lg",
          }}
        />
      </body>
    </html>
  );
}
