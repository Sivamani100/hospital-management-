import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/rate-limit";

const AppointmentSchema = z.object({
  doctorId: z.string().uuid("Please choose a valid doctor."),
  patientName: z.string().trim().min(2, "Enter patient name (min 2 chars).").max(100),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^0-9+]/g, ""))
    .refine((v) => v.length >= 10 && v.length <= 15, "Enter a valid 10-digit phone number."),
  scheduledDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid appointment date."),
  scheduledTime: z.string().trim().min(3, "Select a preferred time slot.").max(20),
  reason: z.string().trim().max(400).optional().default(""),
});

export async function POST(request: NextRequest) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const rl = checkRateLimit("public_appointment", ip, 8, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many booking attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = AppointmentSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Please check your booking details.";
    return NextResponse.json({ error: firstIssue }, { status: 400 });
  }

  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.rpc as any)("submit_public_appointment", {
    p_doctor_id: parsed.data.doctorId,
    p_patient_name: parsed.data.patientName,
    p_phone: parsed.data.phone,
    p_scheduled_date: parsed.data.scheduledDate,
    p_scheduled_time: parsed.data.scheduledTime,
    p_reason: parsed.data.reason ?? "",
  });

  if (error) {
    const status = error.code === "42901" ? 429 : error.code === "23505" ? 409 : 400;
    return NextResponse.json(
      { error: error.message || "Could not schedule appointment right now." },
      { status }
    );
  }

  return NextResponse.json({ ok: true, booking: data }, { status: 201 });
}
