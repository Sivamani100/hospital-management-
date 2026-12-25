"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  HeartHandshake,
  Loader2,
  MessageCircle,
  Phone,
  PhoneCall,
  PlugZap,
  Search,
  Send,
  Settings2,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RefNoPill } from "@/components/status-badge";
import { KpiCard } from "@/components/shared/kpi-card";
import { usePrefs } from "@/components/theme-provider";
import { t } from "@/lib/i18n/dictionaries";
import { cn, formatDate, formatDateTime, type StaffRole } from "@/lib/utils";
import type {
  MessagingIntegrationState,
  OutreachCampaignRecord,
  OutreachPatientRow,
} from "@/lib/queries/outreach";

interface TemplatePreset {
  id: string;
  label: string;
  type: "course_reminder" | "greeting" | "report_ready" | "appointment" | "health_camp";
  segment: "all" | "course_due" | "lab_ready" | "appointment";
  title: string;
  text: string;
}

const TEMPLATES: TemplatePreset[] = [
  {
    id: "course_end",
    label: "Medicine Course Ending Follow-Up",
    type: "course_reminder",
    segment: "course_due",
    title: "Course Completion & Health Checkup Reminder",
    text: "Namaste {name} (Ref #{ref_no}), your prescribed medicine course at {hospital} is almost complete. For your better health and full recovery, please visit {doctor} for a follow-up checkup. Call {hospital_phone} to confirm your slot.",
  },
  {
    id: "greeting",
    label: "Warm Health & Festival Greetings",
    type: "greeting",
    segment: "all",
    title: "Warm Greetings from Swetha Hospitals",
    text: "Warm greetings from {hospital} to you and your family, {name} (Ref #{ref_no})! Wishing you good health and happiness always. Our OP, Lab & Pharmacy desks are open for your care. Helpline: {hospital_phone}.",
  },
  {
    id: "report_ready",
    label: "Lab Reports Ready Alert",
    type: "report_ready",
    segment: "lab_ready",
    title: "Diagnostic Lab Reports Ready",
    text: "Hello {name} (Ref #{ref_no}), your laboratory test reports are ready at {hospital}. Kindly collect your printed report at OP Reception and consult {doctor}.",
  },
  {
    id: "appt_remind",
    label: "Upcoming Appointment Reminder",
    type: "appointment",
    segment: "appointment",
    title: "Appointment Reminder",
    text: "Reminder from {hospital}: Dear {name} (Ref #{ref_no}), your consultation with {doctor} is scheduled. Please arrive 15 minutes early with your Ref No.",
  },
  {
    id: "health_camp",
    label: "Preventive Health Checkup Drive",
    type: "health_camp",
    segment: "all",
    title: "Preventive Health Screening Drive",
    text: "Dear {name} (Ref #{ref_no}), {hospital} invites you for a Preventive Health Checkup (BP, Sugar, CBC & Doctor Consultation). Call {hospital_phone} or reply to book your visit.",
  },
];

function formatWaPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

const LOCAL_CAMPAIGNS_KEY = "sh_outreach_campaigns_local_v1";

export function OutreachClient({
  role,
  hospitalName,
  hospitalPhone,
  patients,
  initialCampaigns,
  initialIntegration,
  dbReady,
}: {
  role: StaffRole;
  hospitalName: string;
  hospitalPhone: string;
  patients: OutreachPatientRow[];
  initialCampaigns: OutreachCampaignRecord[];
  initialIntegration: MessagingIntegrationState | null;
  dbReady: boolean;
}) {
  const router = useRouter();
  const { lang } = usePrefs();
  const [segment, setSegment] = React.useState<"all" | "course_due" | "lab_ready" | "appointment">("course_due");
  const [search, setSearch] = React.useState("");
  const [selectedIds, setSelectedIds] = React.useState<string[]>(() =>
    patients.filter((p) => p.segments.includes("course_due")).map((p) => p.id)
  );
  const [campaignType, setCampaignType] = React.useState<TemplatePreset["type"]>("course_reminder");
  const [channel, setChannel] = React.useState<"whatsapp" | "phone_call" | "both">("both");
  const [campaignTitle, setCampaignTitle] = React.useState(TEMPLATES[0].title);
  const [messageText, setMessageText] = React.useState(TEMPLATES[0].text);
  const [saving, setSaving] = React.useState(false);

  // Track interactive manual call / WhatsApp dispatch statuses during this session
  const [actionStatus, setActionStatus] = React.useState<Record<string, string>>({});

  // Local fallback campaign store (hydration-safe via useSyncExternalStore when Migration 0010 is pending)
  const subscribeLocal = React.useCallback((cb: () => void) => {
    const h = () => cb();
    window.addEventListener("storage", h);
    window.addEventListener("sh-outreach-local", h);
    return () => {
      window.removeEventListener("storage", h);
      window.removeEventListener("sh-outreach-local", h);
    };
  }, []);
  const getLocalSnap = React.useCallback(() => {
    try {
      return window.localStorage.getItem(LOCAL_CAMPAIGNS_KEY) ?? "[]";
    } catch {
      return "[]";
    }
  }, []);
  const rawLocal = React.useSyncExternalStore(subscribeLocal, getLocalSnap, () => "[]");
  const localCampaigns = React.useMemo<OutreachCampaignRecord[]>(() => {
    if (dbReady) return initialCampaigns;
    try {
      const parsed = JSON.parse(rawLocal);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : initialCampaigns;
    } catch {
      return initialCampaigns;
    }
  }, [dbReady, initialCampaigns, rawLocal]);

  // Future API integration modal (Admin edits Meta WhatsApp + Virtual Phone IDs; OP views status)
  const [configOpen, setConfigOpen] = React.useState(false);
  const [cfg, setCfg] = React.useState<MessagingIntegrationState>(
    initialIntegration ?? {
      whatsapp_provider: "meta_cloud_api",
      whatsapp_business_phone: "",
      whatsapp_phone_number_id: "",
      whatsapp_enabled: false,
      voice_provider: "virtual_number_api",
      virtual_caller_id: "",
      voice_enabled: false,
    }
  );
  const [savingCfg, setSavingCfg] = React.useState(false);

  const filteredPatients = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (segment !== "all" && !p.segments.includes(segment)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.ref_no.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q)
      );
    });
  }, [patients, segment, search]);

  const selectedPatients = React.useMemo(
    () => patients.filter((p) => selectedIds.includes(p.id)),
    [patients, selectedIds]
  );

  const applyTemplate = (preset: TemplatePreset) => {
    setCampaignType(preset.type);
    setSegment(preset.segment);
    setCampaignTitle(preset.title);
    setMessageText(preset.text);
    const matching = patients
      .filter((p) => preset.segment === "all" || p.segments.includes(preset.segment))
      .map((p) => p.id);
    setSelectedIds(matching);
  };

  const personalize = (tpl: string, p: OutreachPatientRow) =>
    tpl
      .replaceAll("{name}", p.name)
      .replaceAll("{ref_no}", p.ref_no)
      .replaceAll("{hospital}", hospitalName)
      .replaceAll("{hospital_phone}", hospitalPhone)
      .replaceAll("{doctor}", p.lastDoctor ?? "your consultant doctor");

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllVisible = () => {
    setSelectedIds(filteredPatients.map((p) => p.id));
  };

  const clearSelection = () => setSelectedIds([]);

  const handleOpenWhatsApp = (p: OutreachPatientRow) => {
    const msg = personalize(messageText, p);
    const url = `https://wa.me/${formatWaPhone(p.phone)}?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    setActionStatus((prev) => ({ ...prev, [p.id]: "WhatsApp Opened" }));
  };

  const handleCallPatient = (p: OutreachPatientRow) => {
    setActionStatus((prev) => ({ ...prev, [p.id]: "Call Initiated" }));
    window.location.href = `tel:${p.phone}`;
  };

  const handleSaveCampaign = async () => {
    if (selectedPatients.length === 0) {
      toast.error("Select at least one patient first");
      return;
    }
    setSaving(true);
    try {
      const record: OutreachCampaignRecord = {
        id: `camp-${Date.now()}`,
        title: campaignTitle.trim() || "Patient Outreach",
        campaign_type: campaignType,
        channel,
        audience_segment: segment,
        message_template: messageText,
        recipient_count: selectedPatients.length,
        status: cfg.whatsapp_enabled || cfg.voice_enabled ? "queued_api" : "logged",
        created_at: new Date().toISOString(),
      };

      if (dbReady) {
        const supabase = createClient();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabase as any).from("outreach_campaigns").insert({
          title: record.title,
          campaign_type: record.campaign_type,
          channel: record.channel,
          audience_segment: record.audience_segment,
          message_template: record.message_template,
          recipient_count: record.recipient_count,
          recipients: selectedPatients.slice(0, 100).map((p) => ({
            ref_no: p.ref_no,
            name: p.name,
            phone: p.phone,
          })),
          status: record.status,
        });
        if (error) {
          toast.error(error.message);
          return;
        }
        router.refresh();
      } else {
        const next = [record, ...localCampaigns].slice(0, 30);
        try {
          window.localStorage.setItem(LOCAL_CAMPAIGNS_KEY, JSON.stringify(next));
          window.dispatchEvent(new Event("sh-outreach-local"));
        } catch {
          // Ignore storage error
        }
      }

      toast.success(
        `Campaign "${record.title}" prepared for ${selectedPatients.length} patient(s). Use WhatsApp / Call buttons below or connect Meta/Virtual Number API keys later for automated bulk send.`
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCfg(true);
    try {
      if (dbReady) {
        const supabase = createClient();
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabase as any)
          .from("messaging_integrations")
          .upsert({ id: 1, ...cfg, updated_at: new Date().toISOString() });
        if (error) {
          toast.error(error.message);
          return;
        }
        router.refresh();
      }
      toast.success("Messaging & Virtual Phone configuration saved (add API secret keys in Vercel env when activating live automation)");
      setConfigOpen(false);
    } finally {
      setSavingCfg(false);
    }
  };

  const courseDueCount = patients.filter((p) => p.segments.includes("course_due")).length;
  const labReadyCount = patients.filter((p) => p.segments.includes("lab_ready")).length;
  const apptCount = patients.filter((p) => p.segments.includes("appointment")).length;

  return (
    <div className="space-y-5">
      {/* Honest API Integration Readiness Banner */}
      <div className="flex flex-col gap-3 rounded-xl border border-brand-orange/35 bg-brand-orange-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-orange text-white">
            <PlugZap className="h-4.5 w-4.5" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-foreground">
                Meta WhatsApp API &amp; Virtual Phone Number Ready
              </p>
              <Badge variant={cfg.whatsapp_enabled || cfg.voice_enabled ? "default" : "orange"}>
                {cfg.whatsapp_enabled || cfg.voice_enabled
                  ? "Provider Configured (Awaiting Live Webhook/Keys)"
                  : "Manual Launch Mode (Instant wa.me & tel: Active)"}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Launch real WhatsApp messages &amp; phone calls right now with 1 click per patient, or prepare &amp; log bulk patient campaigns. Connect your Meta WhatsApp Cloud API token and Virtual Number credentials in Vercel environment variables later for automated one-tap bulk dispatch.
            </p>
          </div>
        </div>

        <Button
          size="sm"
          variant="outline"
          className="shrink-0 bg-card"
          onClick={() => setConfigOpen(true)}
        >
          <Settings2 className="h-3.5 w-3.5 text-brand-teal" />
          {role === "admin" ? "API Settings" : "Integration Status"}
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label={lang === "te" ? "మొత్తం రోగులు" : "Total Patients"} value={patients.length} icon={Users} tone="teal" />
        <KpiCard label={lang === "te" ? "కోర్సు ముగుస్తున్నవారు" : "Course Ending / Pharmacy"} value={courseDueCount} icon={HeartHandshake} tone="orange" />
        <KpiCard label={lang === "te" ? "సిద్ధమైన ల్యాబ్ రిపోర్ట్స్" : "Lab Reports Ready"} value={labReadyCount} icon={Sparkles} tone="teal" />
        <KpiCard label={lang === "te" ? "అపాయింట్‌మెంట్లు" : "Scheduled Appointments"} value={apptCount} icon={PhoneCall} tone="orange" />
      </div>

      <Tabs defaultValue="composer">
        <TabsList>
          <TabsTrigger value="composer">
            <Send className="h-3.5 w-3.5" />
            Bulk Campaign &amp; Dialer ({selectedPatients.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Logged Campaigns ({localCampaigns.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="composer" className="space-y-5">
          {/* Quick Presets */}
          <Card>
            <CardHeader className="pb-2 border-b border-border">
              <CardTitle className="text-sm">1. Choose Greeting or Clinical Alert Template</CardTitle>
            </CardHeader>
            <CardContent className="p-4 flex flex-wrap gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className={cn(
                    "rounded-md border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                    campaignType === tpl.type
                      ? "border-brand-teal bg-brand-teal-soft text-brand-teal dark:text-[#7ad1d0]"
                      : "border-border bg-card text-foreground hover:bg-muted"
                  )}
                >
                  {tpl.label}
                </button>
              ))}
            </CardContent>
          </Card>

          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] items-start">
            {/* Left: Audience Picker + Actionable Call/WhatsApp List */}
            <Card className="overflow-hidden">
              <CardHeader className="pb-3 border-b border-border space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-sm">2. Target Patients ({filteredPatients.length})</CardTitle>
                  <div className="flex items-center gap-1.5">
                    <Button type="button" size="sm" variant="outline" onClick={selectAllVisible}>
                      Select Visible ({filteredPatients.length})
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={clearSelection}>
                      Clear
                    </Button>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Filter by name, Ref No, or phone..."
                      className="pl-9 bg-card"
                    />
                  </div>
                  <Select
                    value={segment}
                    onChange={(e) => setSegment(e.target.value as typeof segment)}
                    className="sm:w-52"
                  >
                    <option value="course_due">Course Ending / Pharmacy ({courseDueCount})</option>
                    <option value="all">All Hospital Patients ({patients.length})</option>
                    <option value="lab_ready">Lab Reports Ready ({labReadyCount})</option>
                    <option value="appointment">Scheduled Appointments ({apptCount})</option>
                  </Select>
                </div>
              </CardHeader>

              <div className="max-h-[460px] overflow-y-auto divide-y divide-border">
                {filteredPatients.length === 0 ? (
                  <p className="p-8 text-center text-xs text-muted-foreground">
                    No patients match this segment or filter.
                  </p>
                ) : (
                  filteredPatients.map((p) => {
                    const checked = selectedIds.includes(p.id);
                    const doneNote = actionStatus[p.id];
                    return (
                      <div
                        key={p.id}
                        className={cn(
                          "flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center sm:justify-between",
                          checked && "bg-brand-teal-soft/30"
                        )}
                      >
                        <label className="flex items-start gap-3 min-w-0 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleSelect(p.id)}
                            className="mt-1 h-4 w-4 accent-[#17504f]"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <RefNoPill refNo={p.ref_no} />
                              <span className="text-sm font-semibold truncate">{p.name}</span>
                              {doneNote && (
                                <Badge variant="default" className="text-[10px]">
                                  {doneNote}
                                </Badge>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                              Ph: <strong className="text-foreground font-mono">{p.phone}</strong>
                              {p.lastDoctor ? ` · ${p.lastDoctor}` : ""}
                              {p.recentPharmacyDate ? ` · Meds ${formatDate(p.recentPharmacyDate)}` : ""}
                            </p>
                          </div>
                        </label>

                        <div className="flex items-center gap-1.5 shrink-0 pl-7 sm:pl-0">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenWhatsApp(p)}
                            title="Send WhatsApp Message"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-brand-teal" />
                            {t(lang, "whatsapp")}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="orange"
                            onClick={() => handleCallPatient(p)}
                            title="Call Patient Directly"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {t(lang, "call_now")}
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>

            {/* Right: Message Composer & Campaign Launcher */}
            <Card className="lg:sticky lg:top-[76px]">
              <CardHeader className="pb-3 border-b border-border bg-muted/30">
                <CardTitle className="text-sm">3. Message Composer &amp; Bulk Queue</CardTitle>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                <div className="space-y-1.5">
                  <Label>Campaign Title</Label>
                  <Input value={campaignTitle} onChange={(e) => setCampaignTitle(e.target.value)} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Category</Label>
                    <Select
                      value={campaignType}
                      onChange={(e) => setCampaignType(e.target.value as TemplatePreset["type"])}
                    >
                      <option value="course_reminder">Course Follow-Up</option>
                      <option value="greeting">Festival / Greeting</option>
                      <option value="report_ready">Lab Report Ready</option>
                      <option value="appointment">Appointment</option>
                      <option value="health_camp">Health Camp</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Channel</Label>
                    <Select
                      value={channel}
                      onChange={(e) => setChannel(e.target.value as typeof channel)}
                    >
                      <option value="both">WhatsApp + Phone Call</option>
                      <option value="whatsapp">WhatsApp Only</option>
                      <option value="phone_call">Phone Calls Only</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Message Template</Label>
                  <Textarea
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="min-h-[115px] text-xs leading-relaxed"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Variables: <code className="font-mono">{"{name}"}</code>,{" "}
                    <code className="font-mono">{"{ref_no}"}</code>,{" "}
                    <code className="font-mono">{"{doctor}"}</code>,{" "}
                    <code className="font-mono">{"{hospital}"}</code>,{" "}
                    <code className="font-mono">{"{hospital_phone}"}</code>
                  </p>
                </div>

                {selectedPatients[0] && (
                  <div className="rounded-lg border border-brand-teal/25 bg-brand-teal-soft/50 p-3 space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-brand-teal">
                      Live Preview ({selectedPatients[0].name})
                    </p>
                    <p className="text-xs text-foreground leading-relaxed">
                      {personalize(messageText, selectedPatients[0])}
                    </p>
                  </div>
                )}

                <div className="space-y-2 pt-1">
                  <Button
                    type="button"
                    size="lg"
                    className="w-full"
                    disabled={saving || selectedPatients.length === 0}
                    onClick={handleSaveCampaign}
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                    Prepare &amp; Log Bulk Campaign ({selectedPatients.length})
                  </Button>
                  {selectedPatients[0] && (
                    <Button
                      type="button"
                      variant="orange"
                      className="w-full"
                      onClick={() => handleOpenWhatsApp(selectedPatients[0])}
                    >
                      <ExternalLink className="h-4 w-4" />
                      Launch First WhatsApp Now ({selectedPatients[0].name})
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card className="overflow-hidden">
            {localCampaigns.length === 0 ? (
              <CardContent className="p-10 text-center text-xs text-muted-foreground">
                No campaigns logged yet. Select patients and click &ldquo;Prepare &amp; Log Bulk Campaign&rdquo; to create an audit-tracked outreach log.
              </CardContent>
            ) : (
              <div className="divide-y divide-border">
                {localCampaigns.map((c) => (
                  <div key={c.id} className="p-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">{c.campaign_type.replace("_", " ")}</Badge>
                        <Badge variant="orange">{c.channel.replace("_", " ")}</Badge>
                        <span className="text-sm font-semibold">{c.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-2">{c.message_template}</p>
                    </div>
                    <div className="text-right shrink-0 text-xs tabular-nums">
                      <p className="font-semibold text-brand-teal">{c.recipient_count} recipients</p>
                      <p className="text-[11px] text-muted-foreground">{formatDateTime(c.created_at)}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>

      {/* Future Meta WhatsApp + Virtual Phone Integration Settings Modal */}
      <Dialog open={configOpen} onOpenChange={setConfigOpen}>
        <DialogContent className="sm:max-w-lg" onClose={() => setConfigOpen(false)}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <PlugZap className="h-4 w-4 text-brand-orange" />
              WhatsApp (Meta API) &amp; Virtual Phone Setup
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveIntegration} className="space-y-4 text-xs">
            <p className="text-muted-foreground leading-relaxed">
              Configure your future Meta WhatsApp Cloud API phone ID and Virtual Number caller ID here. Store secret API tokens (<code className="font-mono">META_WA_ACCESS_TOKEN</code>, <code className="font-mono">VOICE_API_SECRET</code>) strictly in Vercel environment variables—never in client code.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>WhatsApp Business Phone</Label>
                <Input
                  value={cfg.whatsapp_business_phone}
                  disabled={role !== "admin"}
                  onChange={(e) => setCfg((p) => ({ ...p, whatsapp_business_phone: e.target.value }))}
                  placeholder="+91 90000 00000"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Meta Phone Number ID</Label>
                <Input
                  value={cfg.whatsapp_phone_number_id}
                  disabled={role !== "admin"}
                  onChange={(e) => setCfg((p) => ({ ...p, whatsapp_phone_number_id: e.target.value }))}
                  placeholder="e.g. 1092837465"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Virtual Call Provider</Label>
                <Select
                  value={cfg.voice_provider}
                  disabled={role !== "admin"}
                  onChange={(e) => setCfg((p) => ({ ...p, voice_provider: e.target.value }))}
                >
                  <option value="virtual_number_api">Virtual Number / Cloud IVR</option>
                  <option value="exotel">Exotel India</option>
                  <option value="twilio">Twilio Voice</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Virtual Caller ID</Label>
                <Input
                  value={cfg.virtual_caller_id}
                  disabled={role !== "admin"}
                  onChange={(e) => setCfg((p) => ({ ...p, virtual_caller_id: e.target.value }))}
                  placeholder="040-XXXX-XXXX"
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setConfigOpen(false)}>Close</Button>
              {role === "admin" && (
                <Button type="submit" disabled={savingCfg}>
                  {savingCfg && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Provider IDs
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
