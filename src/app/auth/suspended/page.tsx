import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="Account Suspended" title="Access is temporarily paused" description="Your Swetha Hospitals staff account has been suspended. Please speak with the Administrator for reactivation details." primaryHref="/login" primaryLabel="Return to Login" />;
}
