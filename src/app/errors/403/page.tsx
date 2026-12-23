import { StatusCardPage } from "@/components/shared/status-card-page";
export default function Page() {
  return <StatusCardPage code="403 Forbidden" title="You do not have access" description="Your current department role cannot open this screen. Ask an Administrator if you need additional permissions." primaryHref="/" primaryLabel="Go to My Portal" />;
}
