export interface FeatureFlagDef {
  key: string;
  label: string;
  description: string;
  defaultEnabled: boolean;
}

export const FEATURE_FLAGS: FeatureFlagDef[] = [
  { key: "maintenance_mode", label: "Maintenance Mode", description: "Blocks non-admin staff with the maintenance screen.", defaultEnabled: false },
  { key: "op_registration", label: "OP New Patient Registration", description: "Allow registering new outpatient visits.", defaultEnabled: true },
  { key: "lab_uploads", label: "Lab Report Photo Uploads", description: "Allow technicians to upload diagnostic photos and PDFs.", defaultEnabled: true },
  { key: "pharmacy_billing", label: "Pharmacy Dispensing & Billing", description: "Allow creating Bill #3 at Pharmacy counter.", defaultEnabled: true },
  { key: "token_display_tv", label: "Waiting Room Token TV Screen", description: "Enable live Realtime /display/tokens screen.", defaultEnabled: true },
  { key: "public_landing", label: "Public Hospital Landing Page", description: "Show /welcome marketing page to logged-out visitors.", defaultEnabled: true },
  { key: "staff_self_signup", label: "Public Staff Self-Signup", description: "Off by default (invite-only recommended for hospitals).", defaultEnabled: false },
  { key: "enforce_admin_2fa", label: "Require 2FA (TOTP) for Admins", description: "Redirects admins without verified TOTP factor to 2FA setup.", defaultEnabled: true },
];
