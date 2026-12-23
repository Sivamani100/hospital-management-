import { Badge } from "@/components/ui/badge";

export function PaymentStatusBadge({ status }: { status: string }) {
  if (status === "paid") {
    return (
      <Badge variant="default">
        <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" />
        Paid
      </Badge>
    );
  }
  if (status === "void") {
    return (
      <Badge variant="destructive">
        <span className="h-1.5 w-1.5 rounded-full bg-destructive" />
        Voided
      </Badge>
    );
  }
  return (
    <Badge variant="orange">
      <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
      Pending
    </Badge>
  );
}

export function LabStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "completed":
      return (
        <Badge variant="default">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-teal" />
          Completed
        </Badge>
      );
    case "sent":
      return (
        <Badge variant="orange">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
          Sent to Lab
        </Badge>
      );
    case "in_progress":
      return (
        <Badge variant="secondary">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-teal-mid" />
          In Progress
        </Badge>
      );
    case "cancelled":
      return <Badge variant="destructive">Cancelled</Badge>;
    default:
      return <Badge variant="outline">Draft</Badge>;
  }
}

export function VisitStatusBadge({ status }: { status: string }) {
  switch (status) {
    case "completed":
      return <Badge variant="default">Completed</Badge>;
    case "reports_ready":
      return (
        <Badge variant="solid">
          Reports Ready
        </Badge>
      );
    case "lab_ordered":
      return <Badge variant="orange">At Lab</Badge>;
    case "cancelled":
      return <Badge variant="destructive">Cancelled</Badge>;
    default:
      return <Badge variant="outline">Registered</Badge>;
  }
}

export function BillTypeBadge({ type }: { type: string }) {
  if (type === "op") return <Badge variant="outline">OP Fee</Badge>;
  if (type === "lab") return <Badge variant="default">Lab Bill</Badge>;
  return <Badge variant="secondary">Pharmacy</Badge>;
}

export function RefNoPill({ refNo, className }: { refNo: string; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded border border-border bg-muted/60 px-2 py-0.5 font-mono text-xs font-semibold tracking-wider text-brand-ink tabular-nums ${className ?? ""}`}
    >
      #{refNo}
    </span>
  );
}
