"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck2,
  Loader2,
  Megaphone,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDateTime, ROLE_LABELS, type StaffRole } from "@/lib/utils";
import type { AuditLog, Doctor, Notice, StaffProfile } from "@/types/hospital";

export type AuditRow = AuditLog & {
  staff_profiles: { full_name: string; role: string } | null;
};

export function AdminStaffClient({
  currentAdminId,
  staffList,
  doctors = [],
  notices,
  auditLogs,
}: {
  currentAdminId?: string;
  staffList: StaffProfile[];
  doctors?: Doctor[];
  notices: Notice[];
  auditLogs: AuditRow[];
}) {
  const router = useRouter();
  const [auditFilter, setAuditFilter] = React.useState("");
  const [noticeOpen, setNoticeOpen] = React.useState(false);
  const [deleteNoticeTarget, setDeleteNoticeTarget] = React.useState<Notice | null>(null);
  const [nTitle, setNTitle] = React.useState("");
  const [nBody, setNBody] = React.useState("");
  const [nPriority, setNPriority] = React.useState<"normal" | "urgent">("normal");
  const [nRole, setNRole] = React.useState("all");
  const [busy, setBusy] = React.useState(false);

  const handleToggleStaff = async (s: StaffProfile, nextActive: boolean) => {
    if (currentAdminId && s.id === currentAdminId && !nextActive) {
      toast.error("You cannot deactivate your own currently signed-in Administrator account.");
      return;
    }
    const supabase = createClient();
    const { error } = await supabase
      .from("staff_profiles")
      .update({ is_active: nextActive })
      .eq("id", s.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${s.full_name} marked ${nextActive ? "active" : "inactive"}`);
    router.refresh();
  };

  const handleChangeRole = async (s: StaffProfile, role: StaffRole) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("staff_profiles")
      .update({
        role,
        ...(role !== "doctor" ? { doctor_id: null } : {}),
      })
      .eq("id", s.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`${s.full_name} role updated to ${ROLE_LABELS[role]}`);
    router.refresh();
  };

  const handleLinkDoctor = async (s: StaffProfile, doctorId: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("staff_profiles")
      .update({ doctor_id: doctorId || null })
      .eq("id", s.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Updated linked doctor profile for ${s.full_name}`);
    router.refresh();
  };

  const handleAddNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nTitle.trim()) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("notices").insert({
        title: nTitle.trim(),
        body: nBody.trim(),
        priority: nPriority,
        target_role: nRole,
        is_active: true,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Announcement published");
      setNoticeOpen(false);
      setNTitle("");
      setNBody("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteNotice = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("notices").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Notice removed");
    router.refresh();
  };

  const filteredLogs = auditLogs.filter((l) => {
    const term = auditFilter.trim().toLowerCase();
    if (!term) return true;
    return (
      l.action.toLowerCase().includes(term) ||
      l.entity_type.toLowerCase().includes(term) ||
      l.staff_profiles?.full_name.toLowerCase().includes(term)
    );
  });

  return (
    <Tabs defaultValue="staff">
      <TabsList>
        <TabsTrigger value="staff">
          <Users className="h-3.5 w-3.5" />
          Staff Accounts ({staffList.length})
        </TabsTrigger>
        <TabsTrigger value="notices">
          <Megaphone className="h-3.5 w-3.5" />
          Notice Board ({notices.length})
        </TabsTrigger>
        <TabsTrigger value="audit">
          <ShieldCheck className="h-3.5 w-3.5" />
          Audit Logs ({auditLogs.length})
        </TabsTrigger>
      </TabsList>

      {/* STAFF */}
      <TabsContent value="staff">
        <Card className="overflow-hidden">
          <CardHeader className="pb-3 border-b border-border flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Staff Access Control</CardTitle>
              <p className="text-xs text-muted-foreground mt-1">
                Manage portal login roles and active status. For full workforce attendance, leaves, salary &amp; onboarding, use Staff &amp; Attendance.
              </p>
            </div>
            <Button asChild size="sm" className="shrink-0">
              <Link href="/admin/attendance">
                <CalendarCheck2 className="h-3.5 w-3.5" />
                Attendance &amp; Full Roster
              </Link>
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Staff Member</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead className="text-right">Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staffList.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium text-sm">{s.full_name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{s.email}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap items-center gap-2">
                      <Select
                        value={s.role}
                        onChange={(e) => handleChangeRole(s, e.target.value as StaffRole)}
                        className="h-8 w-36 text-xs"
                      >
                        <option value="admin">Administrator</option>
                        <option value="doctor">Doctor</option>
                        <option value="op_staff">OP Reception</option>
                        <option value="lab_tech">Laboratory</option>
                        <option value="pharmacist">Pharmacy</option>
                      </Select>
                      {s.role === "doctor" && (
                        <Select
                          value={s.doctor_id ?? ""}
                          onChange={(e) => handleLinkDoctor(s, e.target.value)}
                          className="h-8 w-44 text-xs"
                        >
                          <option value="">Link Doctor Profile...</option>
                          {doctors.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </Select>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <a
                        href={`/print/staff/${s.id}`}
                        className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-card px-2 text-[11px] font-medium text-brand-teal hover:bg-brand-teal-soft"
                      >
                        Activity PDF
                      </a>
                      <Switch
                        checked={s.is_active}
                        disabled={Boolean(currentAdminId && s.id === currentAdminId)}
                        onCheckedChange={(v) => handleToggleStaff(s, v)}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* NOTICES */}
      <TabsContent value="notices" className="space-y-4">
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setNoticeOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            New Announcement
          </Button>
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {notices.map((n) => (
            <Card key={n.id}>
              <CardContent className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={n.priority === "urgent" ? "orange" : "default"}>
                      {n.priority}
                    </Badge>
                    <Badge variant="outline" className="uppercase text-[10px]">
                      {n.target_role}
                    </Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground">{n.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{n.body}</p>
                  <p className="text-[10px] text-muted-foreground tabular-nums">
                    {formatDateTime(n.created_at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteNoticeTarget(n)}
                  className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer shrink-0"
                  aria-label="Delete notice"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      </TabsContent>

      {/* AUDIT LOGS */}
      <TabsContent value="audit" className="space-y-4">
        <Input
          value={auditFilter}
          onChange={(e) => setAuditFilter(e.target.value)}
          placeholder="Filter by action, entity, or staff name..."
          className="max-w-sm bg-card"
        />
        <Card className="overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Actor</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead className="hidden lg:table-cell">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.map((l) => (
                <TableRow key={l.id}>
                  <TableCell className="text-[11px] text-muted-foreground tabular-nums whitespace-nowrap">
                    {formatDateTime(l.created_at)}
                  </TableCell>
                  <TableCell className="text-xs font-medium">
                    {l.staff_profiles?.full_name ?? "System"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-mono text-[10px]">
                      {l.action}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {l.entity_type}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell font-mono text-[10px] text-muted-foreground max-w-md truncate">
                    {JSON.stringify(l.details)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </TabsContent>

      {/* Publish Notice Dialog */}
      <Dialog open={noticeOpen} onOpenChange={setNoticeOpen}>
        <DialogContent onClose={() => setNoticeOpen(false)}>
          <DialogHeader><DialogTitle>Publish Staff Notice</DialogTitle></DialogHeader>
          <form onSubmit={handleAddNotice} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={nTitle} onChange={(e) => setNTitle(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label>Message</Label>
              <Textarea value={nBody} onChange={(e) => setNBody(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={nPriority} onChange={(e) => setNPriority(e.target.value as "normal" | "urgent")}>
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Audience</Label>
                <Select value={nRole} onChange={(e) => setNRole(e.target.value)}>
                  <option value="all">All Staff</option>
                  <option value="doctor">Doctors</option>
                  <option value="op_staff">OP Reception</option>
                  <option value="lab_tech">Laboratory</option>
                  <option value="pharmacist">Pharmacy</option>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setNoticeOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Publish
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteNoticeTarget)}
        onOpenChange={(o) => !o && setDeleteNoticeTarget(null)}
        title="Delete announcement?"
        description={
          deleteNoticeTarget
            ? `Remove "${deleteNoticeTarget.title}" from all staff notice boards?`
            : ""
        }
        confirmLabel="Delete Notice"
        destructive
        onConfirm={async () => {
          if (deleteNoticeTarget) await handleDeleteNotice(deleteNoticeTarget.id);
        }}
      />
    </Tabs>
  );
}
