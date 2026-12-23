import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="Session Expired" title="Please sign in again" description="Your secure login session ended after a period of inactivity. Sign in again to pick up where you left off." primaryHref="/login" primaryLabel="Sign In Again" />;
}
