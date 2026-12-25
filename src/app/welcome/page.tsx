import { createClient } from "@/lib/supabase/server";
import { WelcomeClient } from "@/components/welcome/welcome-client";
import type { PublicShowcaseData } from "@/components/welcome/types";

export const dynamic = "force-dynamic";

const FALLBACK_SHOWCASE: PublicShowcaseData = {
  hospital: {
    hospital_name: "Swetha Hospitals",
    tagline: "A Better Place To Get Better",
    address_line_1: "Plot 42, Main Road, Near Bus Stand",
    address_line_2: "Kukatpally, Hyderabad — PIN 500072",
    address_line_3: "Ph: +91 90000 00000 · 24/7 Emergency & Diagnostics",
    phone: "+91 90000 00000",
    email: "care@swethahospitals.com",
  },
  departments: [],
  doctors: [],
  stats: {
    doctor_count: 4,
    department_count: 6,
    lab_test_count: 43,
    bed_count: 14,
  },
};

export default async function WelcomePage() {
  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)("get_public_hospital_showcase");

  const showcase: PublicShowcaseData =
    !error && data && typeof data === "object"
      ? {
          hospital: data.hospital?.hospital_name ? data.hospital : FALLBACK_SHOWCASE.hospital,
          departments: Array.isArray(data.departments) ? data.departments : [],
          doctors: Array.isArray(data.doctors) ? data.doctors : [],
          stats: data.stats ?? FALLBACK_SHOWCASE.stats,
        }
      : FALLBACK_SHOWCASE;

  return <WelcomeClient data={showcase} />;
}
