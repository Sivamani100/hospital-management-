"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { ROLE_HOME, type StaffRole } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export interface LoginState {
  error?: string;
}

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials" };
  }

  // Rate limit by client IP and by hashed email (never logs raw credentials or IP)
  const hdrs = await headers();
  const ip = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || hdrs.get("x-real-ip") || "unknown";
  const ipLimit = checkRateLimit("login-ip", ip, 25, 10 * 60_000);
  const acctLimit = checkRateLimit("login-acct", parsed.data.email, 8, 10 * 60_000);
  if (!ipLimit.allowed || !acctLimit.allowed) {
    const wait = Math.max(ipLimit.retryAfterSeconds, acctLimit.retryAfterSeconds);
    return {
      error: `Too many sign-in attempts. Please wait ${Math.ceil(wait / 60)} minute(s) and try again.`,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: "Invalid email or password. Contact admin if locked out." };
  }

  const { data: profile } = await supabase
    .from("staff_profiles")
    .select("role, is_active")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    return { error: "This staff account is inactive or has no assigned role." };
  }

  // Enforce TOTP 2FA verification when an authenticator factor is enrolled
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
    revalidatePath("/", "layout");
    redirect("/login/2fa");
  }

  revalidatePath("/", "layout");
  redirect(ROLE_HOME[profile.role as StaffRole] ?? "/op");
}
