import Link from "next/link";
import { ArrowRight, BedDouble, ClipboardList, FlaskConical, Pill, ShieldCheck } from "lucide-react";
import { PublicChrome } from "@/components/public-chrome";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function WelcomePage() {
  return (
    <PublicChrome>
      <section className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:py-20">
          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-brand-ink leading-[1.15]">
              Connected Outpatient, Lab, and Pharmacy care under one reference number.
            </h1>
            <p className="mt-4 max-w-xl text-sm sm:text-base text-brand-graphite leading-relaxed">
              Swetha Hospitals runs a streamlined digital workflow from registration and consultation through diagnostics, report printing, and pharmacy billing.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild size="xl">
                <Link href="/login">
                  Open Staff Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="xl">
                <Link href="/contact">Contact Reception</Link>
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-center rounded-xl border border-border bg-[#f6f8f8] dark:bg-[#141f1f] p-10">
            <img src="/brand/logo-compact.png" alt="Swetha Hospitals" className="w-64 h-auto object-contain" />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ClipboardList, title: "OP Reception", desc: "Auto 6-digit Ref No, doctor tokens, locked consultation fees, and A4 prescription sheets." },
            { icon: FlaskConical, title: "Diagnostics & Lab", desc: "Live queue sync, sample collection tracking, multi-photo uploads, and single-report prints." },
            { icon: Pill, title: "In-House Pharmacy", desc: "Instant alphabetical search, allergy safety alerts, expiry protection, and GST invoices." },
            { icon: ShieldCheck, title: "Admin & IP Control", desc: "Ward & bed matrix, shift reconciliation, P&L analytics, audit trails, and role-based security." },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title}>
                <CardContent className="p-5 space-y-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md border border-border bg-brand-teal-soft text-brand-teal">
                    <Icon className="h-4 w-4" />
                  </div>
                  <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
                  <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-6">
          <div className="flex items-center gap-3">
            <BedDouble className="h-5 w-5 text-brand-orange shrink-0" />
            <div>
              <p className="text-sm font-semibold text-foreground">24/7 Emergency &amp; Diagnostic Support</p>
              <p className="text-xs text-muted-foreground">Reach hospital reception anytime for appointments, reports, or billing assistance.</p>
            </div>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/help">Open Help Center</Link>
          </Button>
        </div>
      </section>
    </PublicChrome>
  );
}
