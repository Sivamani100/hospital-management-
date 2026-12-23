import { PublicChrome } from "@/components/public-chrome";

export default function RefundPolicyPage() {
  return (
    <PublicChrome>
      <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-4 text-sm text-brand-graphite leading-relaxed">
        <h1 className="text-2xl font-semibold tracking-tight text-brand-ink">Bill Cancellation &amp; Refund Policy</h1>
        <p className="text-xs text-muted-foreground">Swetha Hospitals Financial Governance</p>
        <p><strong>OP Consultation Fees:</strong> Refundable only if the consultation has not yet occurred and approved by an Administrator.</p>
        <p><strong>Laboratory Tests:</strong> Cancelled before sample collection qualify for a full refund against the original bill number and payment method.</p>
        <p><strong>Pharmacy Medicines:</strong> Unopened, intact strips within valid batch/expiry may be returned per hospital policy. Voided bills restore stock automatically in the ledger.</p>
      </article>
    </PublicChrome>
  );
}
