"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Megaphone, MessageSquareText, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { usePrefs } from "@/components/theme-provider";
import { formatDateTime, ROLE_LABELS, type StaffRole } from "@/lib/utils";
import type { Notice } from "@/types/hospital";

function useAckList(storageKey: string): [string[], (id: string) => void] {
  const subscribe = React.useCallback(
    (onStoreChange: () => void) => {
      const handler = () => onStoreChange();
      window.addEventListener("storage", handler);
      window.addEventListener(`swetha-ack-${storageKey}`, handler);
      return () => {
        window.removeEventListener("storage", handler);
        window.removeEventListener(`swetha-ack-${storageKey}`, handler);
      };
    },
    [storageKey]
  );

  const getSnapshot = React.useCallback(() => {
    try {
      return window.localStorage.getItem(storageKey) ?? "[]";
    } catch {
      return "[]";
    }
  }, [storageKey]);

  const raw = React.useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const ackIds = React.useMemo(() => {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
    } catch {
      return [];
    }
  }, [raw]);

  const toggle = React.useCallback(
    (id: string) => {
      const next = ackIds.includes(id) ? ackIds.filter((x) => x !== id) : [...ackIds, id];
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(next));
        window.dispatchEvent(new Event(`swetha-ack-${storageKey}`));
      } catch {
        // Ignore storage restrictions
      }
    },
    [ackIds, storageKey]
  );

  return [ackIds, toggle];
}

export function MessagesClient({
  role,
  staffId,
  hospitalPhone,
  items,
}: {
  role: StaffRole;
  staffId: string;
  hospitalPhone: string;
  items: Notice[];
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [filter, setFilter] = React.useState<"all" | "urgent" | "dept">("all");
  const [ackIds, toggleAck] = useAckList(`swetha_ack_notices_${staffId}`);
  const [composeOpen, setComposeOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [priority, setPriority] = React.useState<"normal" | "urgent">("normal");
  const [targetRole, setTargetRole] = React.useState("all");
  const [busy, setBusy] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<Notice | null>(null);

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("notices").insert({
        title: title.trim(),
        body: body.trim(),
        priority,
        target_role: targetRole,
        is_active: true,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Bulletin posted to target department");
      setComposeOpen(false);
      setTitle("");
      setBody("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("notices").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Bulletin removed");
    router.refresh();
  };

  const visible = items.filter((n) => {
    if (filter === "urgent") return n.priority === "urgent";
    if (filter === "dept") return n.target_role === role;
    return true;
  });

  return (
    <div className="space-y-5 w-full">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-md border border-border bg-muted/50 p-1 text-xs">
          {(
            [
              ["all", `${lang === "te" ? "అన్నీ" : "All"} (${items.length})`],
              ["urgent", lang === "te" ? "అత్యవసరం" : "Urgent"],
              ["dept", role === "admin" ? (lang === "te" ? "అడ్మిన్ మాత్రమే" : "Admin Only") : `${ROLE_LABELS[role]}`],
            ] as const
          ).map(([k, lbl]) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilter(k)}
              className={`rounded px-3 py-1.5 font-medium cursor-pointer ${
                filter === k ? "bg-card text-foreground border border-border" : "text-muted-foreground"
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {role === "admin" ? (
          <Button size="sm" onClick={() => setComposeOpen(true)} className="w-full sm:w-auto">
            <Plus className="h-3.5 w-3.5" />
            {lang === "te" ? "కొత్త బ్రాడ్‌కాస్ట్ సందేశం" : "New Broadcast Message"}
          </Button>
        ) : (
          <p className="text-xs text-muted-foreground">
            Need to escalate? Call Admin Desk: <strong className="text-foreground tabular-nums">{hospitalPhone}</strong>
          </p>
        )}
      </div>

      {visible.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center py-12 text-center">
            <MessageSquareText className="h-8 w-8 text-muted-foreground/45 mb-2" />
            <p className="text-sm font-medium">No bulletins in this channel</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Hospital announcements and urgent shift handovers appear here in real time.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3.5 lg:grid-cols-2">
          {visible.map((n) => {
            const acked = ackIds.includes(n.id);
            return (
              <Card key={n.id} className={n.priority === "urgent" ? "border-brand-orange/40" : ""}>
                <CardHeader className="pb-2 flex flex-row items-start justify-between gap-3 space-y-0">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={n.priority === "urgent" ? "orange" : "default"}>
                        {n.priority === "urgent" ? "Urgent Alert" : "Bulletin"}
                      </Badge>
                      <Badge variant="outline" className="uppercase text-[10px]">
                        {n.target_role === "all" ? "All Departments" : n.target_role.replace("_", " ")}
                      </Badge>
                      {!n.is_active && <Badge variant="outline">Archived</Badge>}
                    </div>
                    <CardTitle className="text-sm sm:text-base flex items-center gap-2">
                      <Megaphone className="h-4 w-4 text-brand-teal shrink-0" />
                      {n.title}
                    </CardTitle>
                  </div>
                  {role === "admin" && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(n)}
                      className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer shrink-0"
                      aria-label="Delete bulletin"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {n.body}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                    <span className="tabular-nums">{formatDateTime(n.created_at)}</span>
                    <Button
                      size="sm"
                      variant={acked ? "secondary" : "outline"}
                      onClick={() => toggleAck(n.id)}
                      className="h-8 text-[11px]"
                    >
                      <CheckCircle2 className={`h-3.5 w-3.5 ${acked ? "text-brand-teal" : ""}`} />
                      {acked ? "Acknowledged" : "Acknowledge"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {role === "admin" && (
        <Dialog open={composeOpen} onOpenChange={setComposeOpen}>
          <DialogContent onClose={() => setComposeOpen(false)}>
            <DialogHeader>
              <DialogTitle>Broadcast Department Message</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleBroadcast} className="space-y-3.5">
              <div className="space-y-1.5">
                <Label>Subject / Headline *</Label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Lab reagent stock arrived" required />
              </div>
              <div className="space-y-1.5">
                <Label>Message Details</Label>
                <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Instructions for the target shift or department..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Priority</Label>
                  <Select value={priority} onChange={(e) => setPriority(e.target.value as "normal" | "urgent")}>
                    <option value="normal">Normal</option>
                    <option value="urgent">Urgent</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Target Department</Label>
                  <Select value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
                    <option value="all">All Staff</option>
                    <option value="op_staff">OP Reception</option>
                    <option value="lab_tech">Laboratory</option>
                    <option value="pharmacist">Pharmacy</option>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setComposeOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={busy}>
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  Broadcast Now
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete bulletin?"
        description={deleteTarget ? `Remove "${deleteTarget.title}" from department messages?` : ""}
        confirmLabel="Delete Bulletin"
        destructive
        onConfirm={async () => {
          if (deleteTarget) await handleDelete(deleteTarget.id);
        }}
      />
    </div>
  );
}
