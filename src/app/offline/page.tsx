import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="Offline" title="No internet connection" description="Check your hospital Wi-Fi or mobile data. Any completed bills are safely saved on the server." primaryHref="/" primaryLabel="Retry" />;
}
