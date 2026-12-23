import { PublicChrome } from "@/components/public-chrome";

export default function TermsPage() {
  return (
    <PublicChrome>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-4 text-sm text-brand-graphite leading-relaxed">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-ink">Terms of Use</h1>
        <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
        <p>This portal is restricted to authorized Swetha Hospitals personnel. Sharing credentials, bypassing role permissions, or downloading patient records for non-clinical purposes is strictly prohibited.</p>
        <p>All billing edits, voids, refunds, stock adjustments, and report actions are permanently logged with user identity and timestamp.</p>
      </article>
    </PublicChrome>
  );
}
