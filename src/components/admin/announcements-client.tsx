"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Megaphone, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateTime } from "@/lib/utils";
import type { Notice } from "@/types/hospital";

export function AnnouncementsClient({ items }: { items: Notice[] }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [body, setBody] = React.useState("");
  const [priority, setPriority] = React.useState<"normal" | "urgent">("normal");
  const [targetRole, setTargetRole] = React.useState("all");
  const [busy, setBusy] = React.useState(false);

  const handlePublish = async (e: React.FormEvent) => {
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
      if (error) { toast.error(error.message); return; }
      toast.success("Announcement published");
      setOpen(false);
      setTitle("");
      setBody("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (n: Notice, active: boolean) => {
    const supabase = createClient();
    const { error } = await supabase.from("notices").update({ is_active: active }).eq("id", n.id);
    if (error) { toast.error(error.message); return; }
    toast.success(active ? "Announcement activated" : "Announcement paused");
    router.refresh();
  };

  const handleDelete = async (id: string) => {
    const supabase = createClient();
    const { error } = await supabase.from("notices").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Announcement deleted");
    router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">Live notices broadcast immediately to targeted staff dashboards.</p>
        <Button size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" /> New Announcement
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {items.map((n) => (
          <Card key={n.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={n.priority === "urgent" ? "orange" : "default"}>{n.priority}</Badge>
                    <Badge variant="outline" className="uppercase text-[10px]">{n.target_role}</Badge>
                    <Badge variant={n.is_active ? "solid" : "outline"}>{n.is_active ? "Live" : "Paused"}</Badge>
                  </div>
                  <p className="text-sm font-semibold">{n.title}</p>
                  <p className="text-xs text-muted-foreground leading-relaxed">{n.body}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(n.id)}
                  className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive cursor-pointer shrink-0"
                  aria-label="Delete"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center justify-between border-t border-border pt-2.5 text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1 tabular-nums">
                  <Megaphone className="h-3 w-3" /> {formatDateTime(n.created_at)}
                </span>
                <Switch checked={n.is_active} onCheckedChange={(v) => handleToggle(n, v)} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent onClose={() => setOpen(false)}>
          <DialogHeader><DialogTitle>Publish Staff Announcement</DialogTitle></DialogHeader>
          <form onSubmit={handlePublish} className="space-y-3.5">
            <div className="space-y-1.5"><Label>Title *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
            <div className="space-y-1.5"><Label>Message</Label><Textarea value={body} onChange={(e) => setBody(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={priority} onChange={(e) => setPriority(e.target.value as "normal" | "urgent")}>
                  <option value="normal">Normal</option>
                  <option value="urgent">Urgent</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Target Role</Label>
                <Select value={targetRole} onChange={(e) => setTargetRole(e.target.value)}>
                  <option value="all">All Staff</option>
                  <option value="op_staff">OP Reception</option>
                  <option value="lab_tech">Laboratory</option>
                  <option value="pharmacist">Pharmacy</option>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Publish</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
