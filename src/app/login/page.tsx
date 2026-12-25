import { redirect } from "next/navigation";
import { ClipboardList, FlaskConical, Pill, Stethoscope } from "lucide-react";
import { getCurrentStaff } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/utils";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect(ROLE_HOME[staff.role] ?? "/op");
  }

  return (
    <div className="grid min-h-screen w-full lg:grid-cols-[1.08fr_1fr] bg-background">
      {/* Left Brand Panel — quiet, crisp, zero slop */}
      <div className="hidden lg:flex flex-col justify-between border-r border-border bg-card/60 px-14 py-12">
        <img
          src="/brand/logo-horizontal.png"
          alt="Swetha Hospitals"
          className="h-10 w-fit object-contain"
        />

        <div className="max-w-md">
          <img
            src="/brand/logo-compact.png"
            alt="Swetha Hospitals — A Better Place To Get Better"
            className="mb-10 w-56 h-auto object-contain"
          />
          <h1 className="text-2xl font-semibold tracking-tight text-brand-ink leading-snug">
            Connected OP, Diagnostics, and Pharmacy.
          </h1>
          <p className="mt-2.5 text-sm text-brand-graphite leading-relaxed">
            One sequential patient reference number carries every visit from registration and lab reporting through final medicine billing.
          </p>

          <div className="mt-8 space-y-3 border-t border-border pt-6">
            <div className="flex items-center gap-3 text-sm text-foreground">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-brand-teal">
                <ClipboardList className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-medium leading-tight">OP Reception</p>
                <p className="text-xs text-muted-foreground">Auto Ref No, consultation bills, test orders & report prints</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-foreground">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-brand-teal">
                <FlaskConical className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-medium leading-tight">Laboratory</p>
                <p className="text-xs text-muted-foreground">Live incoming queue and instant multi-photo report uploads</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-foreground">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-brand-teal">
                <Stethoscope className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-medium leading-tight">Doctor Consultation</p>
                <p className="text-xs text-muted-foreground">Live patient queue, prescriptions (Rx), lab reports &amp; IP rounds</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm text-foreground">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border bg-card text-brand-orange">
                <Pill className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <div>
                <p className="font-medium leading-tight">Pharmacy</p>
                <p className="text-xs text-muted-foreground">Fast alphabetical lookup, stock tracking & GST-inclusive billing</p>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Swetha Hospitals · Internal Staff Portal
        </p>
      </div>

      {/* Right Login Card */}
      <div className="flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-[360px]">
          <div className="mb-8 flex justify-center lg:hidden">
            <img
              src="/brand/logo-compact.png"
              alt="Swetha Hospitals"
              className="w-40 h-auto object-contain"
            />
          </div>

          <div className="mb-6">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Staff sign in
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              You will be directed to your assigned department automatically.
            </p>
          </div>

          <div className="rounded-lg border border-border bg-card p-6">
            <LoginForm />
          </div>

          <p className="mt-5 text-center text-[11px] text-muted-foreground">
            Protected by role-based access control.
          </p>
        </div>
      </div>
    </div>
  );
}
