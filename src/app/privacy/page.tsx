import { PublicChrome } from "@/components/public-chrome";

export default function PrivacyPage() {
  return (
    <PublicChrome>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-4 text-sm text-brand-graphite leading-relaxed">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-ink">Privacy Policy</h1>
        <p className="text-xs text-muted-foreground">Last updated: December 2026</p>
        <p>Swetha Hospitals collects only the patient and staff data necessary to deliver medical care, diagnostics, pharmacy billing, and statutory hospital records.</p>
        <h2 className="text-base font-semibold text-foreground pt-2">Data Protection &amp; Access</h2>
        <p>All records are stored in encrypted PostgreSQL databases and private object storage with role-based Row Level Security (RLS). Diagnostic reports are shared only via time-limited signed links.</p>
        <h2 className="text-base font-semibold text-foreground pt-2">Retention &amp; Requests</h2>
        <p>Financial bills and medical audit logs are retained as required by applicable healthcare regulations and are never hard-deleted. Staff may submit an account deletion request at /account/delete-request.</p>
      </article>
    </PublicChrome>
  );
}
