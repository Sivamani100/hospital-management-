import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BedDouble, FileDown, FileText, FlaskConical, Pill, Printer, ReceiptText, Stethoscope } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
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
import { BillTypeBadge, PaymentStatusBadge, RefNoPill } from "@/components/status-badge";
import { formatDate, formatDateTime, formatINRStrict, GENDER_LABELS } from "@/lib/utils";
import type { LabReport, Patient, PatientAllergy, PatientVitals } from "@/types/hospital";

export const dynamic = "force-dynamic";

export default async function AdminPatientChartPage({
  params,
}: {
  params: Promise<{ refNo: string }>;
}) {
  const { refNo } = await params;
  const cleanRef = decodeURIComponent(refNo).trim();
  const { staff, notices, navCounts } = await requireStaff(["admin"]);
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patients")
    .select("*")
    .eq("ref_no", cleanRef)
    .maybeSingle();

  if (!patient) notFound();
  const p = patient as Patient;

  const [visitsRes, billsRes, labOrdersRes, reportsRes, salesRes, ipRes, vitalsRes, allergiesRes] =
    await Promise.all([
      supabase.from("visits").select("id, visit_number, visit_date, token_no, status, created_at, doctors(name, consultation_fee)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("bills").select("id, bill_number, bill_type, grand_total, refunded_amount, payment_method, payment_status, created_at").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("lab_orders").select("id, order_number, status, payment_status, created_at, lab_order_items(id, test_name_snapshot)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("lab_reports").select("*").eq("patient_id", p.id).order("report_date", { ascending: false }),
      supabase.from("pharmacy_sales").select("id, sale_number, prescribing_doctor, created_at, pharmacy_sale_items(id, medicine_name_snapshot, quantity, line_total)").eq("patient_id", p.id).order("created_at", { ascending: false }),
      supabase.from("ip_admissions").select("id, ward_room, bed_no, status, diagnosis, admitted_at, discharged_at, doctors(name)").eq("patient_id", p.id).order("admitted_at", { ascending: false }),
      supabase.from("patient_vitals").select("*").eq("patient_id", p.id).order("recorded_at", { ascending: false }).limit(10),
      supabase.from("patient_allergies").select("*").eq("patient_id", p.id).order("created_at", { ascending: false }),
    ]);

  const bills = billsRes.data ?? [];
  const visits = (visitsRes.data ?? []) as unknown as {
    id: string;
    visit_number: string;
    visit_date: string;
    token_no: number | null;
    status: string;
    created_at: string;
    doctors: { name: string; consultation_fee: number } | null;
  }[];
  const orders = (labOrdersRes.data ?? []) as unknown as {
    id: string;
    order_number: string;
    status: string;
    payment_status: string;
    created_at: string;
    lab_order_items: { id: string; test_name_snapshot: string }[];
  }[];
  const reports = (reportsRes.data ?? []) as LabReport[];
  const sales = (salesRes.data ?? []) as unknown as {
    id: string;
    sale_number: string;
    prescribing_doctor: string | null;
    created_at: string;
    pharmacy_sale_items: { id: string; medicine_name_snapshot: string; quantity: number; line_total: number }[];
  }[];
  const admissions = (ipRes.data ?? []) as unknown as {
    id: string;
    ward_room: string;
    bed_no: string;
    status: string;
    diagnosis: string | null;
    admitted_at: string;
    discharged_at: string | null;
    doctors: { name: string } | null;
  }[];
  const vitals = (vitalsRes.data ?? []) as PatientVitals[];
  const allergies = (allergiesRes.data ?? []) as PatientAllergy[];

  const totalPaid = bills
    .filter((b) => b.payment_status === "paid")
    .reduce((s, b) => s + Number(b.grand_total) - Number(b.refunded_amount ?? 0), 0);
  const totalPending = bills
    .filter((b) => b.payment_status === "pending")
    .reduce((s, b) => s + Number(b.grand_total), 0);

  return (
    <AppShell
      navCounts={navCounts}
      staff={staff}
      notices={notices}
      title={`Audit Chart #${p.ref_no}`}
      backHref="/admin/patients"
      actions={
        <div className="flex items-center gap-2">
          <Button asChild variant="orange" size="sm">
            <Link href={`/print/patient/${p.ref_no}`}>
              <FileDown className="h-3.5 w-3.5" />
              Full Case PDF
            </Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/admin/patients">
              <ArrowLeft className="h-3.5 w-3.5" />
              Ledger
            </Link>
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Patient Header */}
        <Card>
          <CardContent className="p-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <RefNoPill refNo={p.ref_no} />
                <Badge variant="outline">Admin Read-Only Audit View</Badge>
              </div>
              <h2 className="text-xl font-semibold tracking-tight">{p.name}</h2>
              <p className="text-xs text-muted-foreground tabular-nums">
                {p.age} yrs · {GENDER_LABELS[p.gender]} · Phone: {p.phone} · Registered {formatDate(p.created_at)}
              </p>
              {p.address && <p className="text-xs text-muted-foreground">{p.address}</p>}
              {allergies.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {allergies.map((a) => (
                    <Badge key={a.id} variant="orange">
                      Allergy: {a.allergen} ({a.severity})
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:min-w-[340px]">
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-[11px] text-muted-foreground">Net Paid</p>
                <p className="mt-1 text-lg font-semibold text-brand-teal tabular-nums">{formatINRStrict(totalPaid)}</p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3">
                <p className="text-[11px] text-muted-foreground">Pending Due</p>
                <p className="mt-1 text-lg font-semibold text-brand-orange tabular-nums">{formatINRStrict(totalPending)}</p>
              </div>
              <div className="rounded-md border border-border bg-muted/30 p-3 col-span-2 sm:col-span-1">
                <p className="text-[11px] text-muted-foreground">Records</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{bills.length} bills</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="bills">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="bills"><ReceiptText className="h-3.5 w-3.5" /> Bills ({bills.length})</TabsTrigger>
            <TabsTrigger value="visits"><Stethoscope className="h-3.5 w-3.5" /> OP Visits ({visits.length})</TabsTrigger>
            <TabsTrigger value="lab"><FlaskConical className="h-3.5 w-3.5" /> Lab &amp; Reports ({orders.length}/{reports.length})</TabsTrigger>
            <TabsTrigger value="pharmacy"><Pill className="h-3.5 w-3.5" /> Pharmacy ({sales.length})</TabsTrigger>
            <TabsTrigger value="ip"><BedDouble className="h-3.5 w-3.5" /> IP &amp; Vitals ({admissions.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="bills">
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Bill No</TableHead>
                    <TableHead>Dept</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Print</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bills.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">No bills recorded.</TableCell></TableRow>
                  ) : bills.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell><Link href={`/print/bill/${b.id}`} className="font-mono text-xs font-semibold text-brand-teal hover:underline">{b.bill_number}</Link></TableCell>
                      <TableCell><BillTypeBadge type={b.bill_type} /></TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(b.created_at)}</TableCell>
                      <TableCell>
                        <PaymentStatusBadge status={b.payment_status} />
                        {Number(b.refunded_amount) > 0 && (
                          <p className="text-[10px] text-brand-orange tabular-nums">Ref: {formatINRStrict(b.refunded_amount)}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right text-xs font-semibold tabular-nums">{formatINRStrict(b.grand_total)}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/print/bill/${b.id}`}><Printer className="h-3.5 w-3.5" /> Print</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="visits">
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Visit No</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>MR No</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">OP Sheet</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visits.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">No OP visits recorded.</TableCell></TableRow>
                  ) : visits.map((v) => (
                    <TableRow key={v.id}>
                      <TableCell className="font-mono text-xs font-semibold">{v.visit_number}</TableCell>
                      <TableCell className="text-xs">{v.doctors?.name ?? "—"}</TableCell>
                      <TableCell className="text-xs tabular-nums">{v.token_no != null ? `MR-${v.token_no}` : "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(v.created_at)}</TableCell>
                      <TableCell><Badge variant="outline">{v.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/print/op-sheet/${v.id}`}><Printer className="h-3.5 w-3.5" /> Sheet</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="lab" className="space-y-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 border-b border-border"><CardTitle>Lab Orders ({orders.length})</CardTitle></CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order No</TableHead>
                    <TableHead>Tests</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="py-8 text-center text-xs text-muted-foreground">No lab orders.</TableCell></TableRow>
                  ) : orders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell className="font-mono text-xs font-semibold">{o.order_number}</TableCell>
                      <TableCell className="text-xs">{o.lab_order_items.map((i) => i.test_name_snapshot).join(", ") || "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(o.created_at)}</TableCell>
                      <TableCell><Badge variant={o.status === "completed" ? "default" : "orange"}>{o.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader className="pb-2 border-b border-border"><CardTitle>Uploaded Lab Reports ({reports.length})</CardTitle></CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>File</TableHead>
                    <TableHead>Title</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Print</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {reports.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="py-8 text-center text-xs text-muted-foreground">No uploaded reports yet.</TableCell></TableRow>
                  ) : reports.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="font-mono text-xs truncate max-w-[180px]">{r.file_name ?? "Digital Sheet"}</TableCell>
                      <TableCell className="text-xs font-medium">
                        {r.title}
                        {r.is_critical && <Badge variant="orange" className="ml-2 text-[10px]">Critical</Badge>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(r.report_date)}</TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/print/report/${r.id}`}><FileText className="h-3.5 w-3.5" /> View / Print</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="pharmacy">
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sale No</TableHead>
                    <TableHead>Medicines Dispensed</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="py-8 text-center text-xs text-muted-foreground">No pharmacy sales recorded.</TableCell></TableRow>
                  ) : sales.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-mono text-xs font-semibold">{s.sale_number}</TableCell>
                      <TableCell className="text-xs">
                        {s.pharmacy_sale_items.map((it) => `${it.medicine_name_snapshot} ×${it.quantity}`).join(", ")}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(s.created_at)}</TableCell>
                      <TableCell className="text-right text-xs font-semibold tabular-nums">
                        {formatINRStrict(s.pharmacy_sale_items.reduce((sum, it) => sum + Number(it.line_total), 0))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </TabsContent>

          <TabsContent value="ip" className="space-y-4">
            <Card className="overflow-hidden">
              <CardHeader className="pb-2 border-b border-border"><CardTitle>Inpatient Admissions ({admissions.length})</CardTitle></CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ward / Bed</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Admitted</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Summary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {admissions.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="py-8 text-center text-xs text-muted-foreground">No IP admissions.</TableCell></TableRow>
                  ) : admissions.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="text-xs font-medium">{a.ward_room} · <span className="font-mono">{a.bed_no}</span></TableCell>
                      <TableCell className="text-xs">{a.doctors?.name ?? "—"}</TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(a.admitted_at)}</TableCell>
                      <TableCell><Badge variant={a.status === "admitted" ? "orange" : "outline"}>{a.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/print/discharge/${a.id}`}><Printer className="h-3.5 w-3.5" /> Summary</Link>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            {vitals.length > 0 && (
              <Card className="overflow-hidden">
                <CardHeader className="pb-2 border-b border-border"><CardTitle>Recent Vitals ({vitals.length})</CardTitle></CardHeader>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Recorded</TableHead>
                      <TableHead>BP</TableHead>
                      <TableHead>Pulse</TableHead>
                      <TableHead>SpO2</TableHead>
                      <TableHead>Temp</TableHead>
                      <TableHead>Weight</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vitals.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="text-xs text-muted-foreground tabular-nums">{formatDateTime(v.recorded_at)}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.bp_systolic && v.bp_diastolic ? `${v.bp_systolic}/${v.bp_diastolic}` : "—"}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.pulse ? `${v.pulse} bpm` : "—"}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.spo2 ? `${v.spo2}%` : "—"}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.temperature ? `${v.temperature} °F` : "—"}</TableCell>
                        <TableCell className="text-xs tabular-nums">{v.weight_kg ? `${v.weight_kg} kg` : "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
