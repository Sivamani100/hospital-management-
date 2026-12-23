import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="429 Rate Limited" title="Too many requests" description="Please wait a few seconds before trying again." primaryHref="/" primaryLabel="Try Again" />;
}
