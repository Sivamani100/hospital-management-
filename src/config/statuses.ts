export const VISIT_STATUSES = ["registered", "lab_ordered", "reports_ready", "completed", "cancelled"] as const;
export const LAB_ORDER_STATUSES = ["draft", "sent", "in_progress", "completed", "cancelled"] as const;
export const PAYMENT_STATUSES = ["pending", "paid", "void"] as const;
export const PAYMENT_METHODS = ["cash", "upi", "card", "pending"] as const;
export const TICKET_STATUSES = ["open", "in_progress", "waiting", "resolved", "closed"] as const;
export const APPROVAL_STATUSES = ["pending", "approved", "rejected"] as const;
