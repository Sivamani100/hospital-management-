import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const staff = await getCurrentStaff();
  if (!staff) {
    redirect("/welcome");
  }
  redirect(ROLE_HOME[staff.role] ?? "/op");
}
