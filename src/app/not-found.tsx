import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <img
        src="/brand/logo-mark.png"
        alt="Swetha Hospitals"
        className="mb-6 h-10 w-auto object-contain"
      />
      <p className="font-mono text-xs font-semibold text-brand-orange">404</p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight text-foreground">
        Record or page not found
      </h1>
      <p className="mt-1.5 max-w-sm text-xs text-muted-foreground">
        Check the patient reference number or return to your portal home.
      </p>
      <Button asChild size="sm" className="mt-5">
        <Link href="/">
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>
      </Button>
    </div>
  );
}
