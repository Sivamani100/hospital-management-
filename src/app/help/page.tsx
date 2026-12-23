import Link from "next/link";
import { BookOpen, ClipboardList, FlaskConical, Pill, ShieldCheck } from "lucide-react";
import { PublicChrome } from "@/components/public-chrome";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function HelpCenterPage() {
  const guides = [
    { icon: ClipboardList, title: "OP Registration & 3-Bill Circle", body: "Register patient → select doctor (Bill #1) → print OP sheet → add tests via shortcut (Bill #2) → click Send to Lab." },
    { icon: FlaskConical, title: "Lab Queue & Photo Uploads", body: "Open active order → click Sample Collected → click Completed → upload report photos or take camera photo → flag critical values if urgent." },
    { icon: Pill, title: "Pharmacy Search & GRN Stock", body: "Search Ref No → check Allergy Alert banner → type 2 letters (e.g. 'do') → add qty → Print Bill #3. Use Stock & GRN to receive supplier stock." },
    { icon: ShieldCheck, title: "Keyboard Shortcuts & Security", body: "Ctrl+K opens quick patient search. Arrow keys + Enter select tests/medicines. Enable TOTP 2FA under Account → Security." },
  ];

  return (
    <PublicChrome>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink flex items-center gap-2">
              <BookOpen className="h-6 w-6 text-brand-teal" />
              Help Center &amp; Staff SOP Guides
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">Quick step-by-step operating instructions for every counter.</p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/support">Open Support Ticket</Link>
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {guides.map((g) => {
            const Icon = g.icon;
            return (
              <Card key={g.title}>
                <CardContent className="p-5 space-y-2">
                  <div className="flex items-center gap-2 text-brand-teal font-semibold text-sm">
                    <Icon className="h-4 w-4" />
                    {g.title}
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{g.body}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </PublicChrome>
  );
}
