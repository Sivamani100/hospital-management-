import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="Account Locked" title="Too many sign-in attempts" description="For security, sign-in is temporarily paused. Wait 15 minutes or ask your Hospital Administrator to unlock your account." primaryHref="/contact" primaryLabel="Contact Admin" />;
}
