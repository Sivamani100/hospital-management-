import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="Link Expired" title="This link is no longer valid" description="Password reset and invite links expire automatically and can be used only once. Request a fresh link to continue." primaryHref="/forgot-password" primaryLabel="Request New Link" />;
}
