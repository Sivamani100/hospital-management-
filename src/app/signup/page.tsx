import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function SignupPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <img src="/brand/logo-horizontal.png" alt="Swetha Hospitals" className="h-8 object-contain" />
        </div>
        <Card>
          <CardContent className="p-6 space-y-4 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-brand-teal-soft text-brand-teal">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold">Invite-only staff access</h1>
              <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                For patient privacy and clinical security, public self-signup is disabled. Ask your Swetha Hospitals Administrator to invite your account and assign your department role.
              </p>
            </div>
            <div className="flex flex-col gap-2 pt-1">
              <Button asChild className="w-full">
                <Link href="/login">
                  <ArrowLeft className="h-4 w-4" />
                  Back to Sign In
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="w-full">
                <Link href="/contact">Contact Reception</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
