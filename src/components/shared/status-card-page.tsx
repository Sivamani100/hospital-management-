import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export function StatusCardPage({
  code,
  title,
  description,
  primaryHref = "/login",
  primaryLabel = "Go to Sign In",
  secondaryHref = "/help",
  secondaryLabel = "Help Center",
}: {
  code: string;
  title: string;
  description: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-8 object-contain" />
        </div>
        <Card>
          <CardContent className="p-7 text-center space-y-4">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-brand-orange">
              {code}
            </p>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
              <Button asChild size="sm">
                <Link href={primaryHref}>{primaryLabel}</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href={secondaryHref}>{secondaryLabel}</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
