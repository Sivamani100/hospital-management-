import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";

const InquirySchema = z.object({
  firstName: z.string().trim().min(2, "Enter your first name.").max(60),
  lastName: z.string().trim().max(60).optional().default(""),
  contact: z.string().trim().min(5, "Enter a valid phone number or email.").max(120),
  service: z.string().trim().min(2).max(100).default("General Consultation"),
  message: z.string().trim().min(5, "Please write a brief message.").max(1200),
  consent: z.boolean().refine((v) => v === true, "Please accept the contact consent checkbox."),
});

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const rl = checkRateLimit("public_inquiry", ip, 6, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many inquiry requests. Please wait a few minutes or call reception." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = InquirySchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Please complete all required fields.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)("submit_public_inquiry", {
    p_first_name: parsed.data.firstName,
    p_last_name: parsed.data.lastName ?? "",
    p_contact: parsed.data.contact,
    p_service: parsed.data.service,
    p_message: parsed.data.message,
  });

  if (error) {
    const status = error.code === "42901" ? 429 : 400;
    return NextResponse.json(
      { error: error.message || "Could not send inquiry right now." },
      { status }
    );
  }

  return NextResponse.json({ ok: true, result: data }, { status: 201 });
}
