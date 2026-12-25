"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Copy,
  FlaskConical,
  History,
  Loader2,
  Lock,
  Pill,
  Plus,
  Printer,
  RotateCcw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LabStatusBadge,
  PaymentStatusBadge,
  RefNoPill,
  VisitStatusBadge,
} from "@/components/status-badge";
import { useBillDrawer } from "@/components/shared/bill-drawer";
import { calcBmi } from "@/lib/constants";
import {
  cn,
  formatDate,
  formatDateTime,
  formatINR,
  GENDER_LABELS,
  getISTDateStr,
} from "@/lib/utils";
import {
  parseStructuredLabResults,
  type DischargeSummary,
  type Doctor,
  type IpAdmission,
  type LabOrderItem,
  type LabReport,
  type LabTest,
  type Medicine,
  type Patient,
  type PatientAllergy,
  type PatientVitals,
  type PrescriptionWithItems,
  type Visit,
} from "@/types/hospital";

interface RxDraftItem {
  localKey: string;
  medicine_id: string | null;
  medicine_name: string;
  dosage_form: string;
  strength: string;
  dose_regimen: string;
  timing: string;
  duration_days: number;
  quantity: number;
  instructions: string;
}

const REGIMEN_OPTIONS = [
  "1-0-1",
  "1-1-1",
  "1-0-0",
  "0-0-1",
  "0-1-0",
  "1-1-1-1",
  "SOS",
  "Stat",
  "1 tab OD",
  "5 ml BD",
  "5 ml TDS",
];

const TIMING_OPTIONS = [
  "After Food",
  "Before Food",
  "With Food",
  "Empty Stomach",
  "At Bedtime",
  "As Needed (SOS)",
];

const CLINICAL_PRESETS: {
  label: string;
  diagnosis: string;
  advice: string;
  items: Omit<RxDraftItem, "localKey">[];
}[] = [
  {
    label: "Viral Fever",
    diagnosis: "Acute Viral Pyrexia",
    advice: "Adequate hydration, tepid sponging if fever > 101°F, soft diet & rest.",
    items: [
      { medicine_id: null, medicine_name: "Dolo 650", dosage_form: "TAB", strength: "650 mg", dose_regimen: "1-1-1", timing: "After Food", duration_days: 3, quantity: 9, instructions: "For fever / body ache" },
      { medicine_id: null, medicine_name: "Pan 40", dosage_form: "TAB", strength: "40 mg", dose_regimen: "1-0-0", timing: "Before Food", duration_days: 5, quantity: 5, instructions: "Empty stomach morning" },
    ],
  },
  {
    label: "URI / Cough",
    diagnosis: "Acute Upper Respiratory Tract Infection",
    advice: "Warm saline gargles twice daily, steam inhalation, avoid cold water.",
    items: [
      { medicine_id: null, medicine_name: "Augmentin 625 Duo", dosage_form: "TAB", strength: "625 mg", dose_regimen: "1-0-1", timing: "After Food", duration_days: 5, quantity: 10, instructions: "Complete full 5-day course" },
      { medicine_id: null, medicine_name: "Allegra 120", dosage_form: "TAB", strength: "120 mg", dose_regimen: "0-0-1", timing: "After Food", duration_days: 5, quantity: 5, instructions: "At bedtime" },
      { medicine_id: null, medicine_name: "Ascoril LS Syrup", dosage_form: "SYR", strength: "100 ml", dose_regimen: "5 ml TDS", timing: "After Food", duration_days: 5, quantity: 1, instructions: "10 ml three times daily" },
    ],
  },
  {
    label: "Gastritis",
    diagnosis: "Acute Acid Peptic Disease / Gastritis",
    advice: "Small frequent meals, avoid spicy/oily food & late dinners.",
    items: [
      { medicine_id: null, medicine_name: "Pan-D", dosage_form: "CAP", strength: "40/30 mg", dose_regimen: "1-0-0", timing: "Before Food", duration_days: 10, quantity: 10, instructions: "30 mins before breakfast" },
      { medicine_id: null, medicine_name: "Aciloc 150", dosage_form: "TAB", strength: "150 mg", dose_regimen: "0-0-1", timing: "Before Food", duration_days: 7, quantity: 7, instructions: "Before dinner" },
    ],
  },
];

function computeAutoQty(form: string, regimen: string, days: number): number {
  const upperForm = form.toUpperCase();
  if (
    upperForm.includes("SYR") ||
    upperForm.includes("DROP") ||
    upperForm.includes("CREAM") ||
    upperForm.includes("GEL") ||
    upperForm.includes("OINT") ||
    upperForm.includes("INHAL")
  ) {
    return 1;
  }
  const cleanDays = Math.max(1, Math.min(365, days));
  const tripleMatch = regimen.match(/^(\d+)-(\d+)-(\d+)(?:-(\d+))?$/);
  if (tripleMatch) {
    const perDay =
      Number(tripleMatch[1]) +
      Number(tripleMatch[2]) +
      Number(tripleMatch[3]) +
      Number(tripleMatch[4] ?? 0);
    return Math.max(1, perDay * cleanDays);
  }
  if (/BD/i.test(regimen)) return cleanDays * 2;
  if (/TDS|TID/i.test(regimen)) return cleanDays * 3;
  if (/QID/i.test(regimen)) return cleanDays * 4;
  if (/SOS|STAT/i.test(regimen)) return Math.min(10, Math.max(2, cleanDays));
  return cleanDays;
}

function addDaysIso(days: number): string {
  const today = getISTDateStr();
  const base = new Date(`${today}T00:00:00+05:30`);
  base.setTime(base.getTime() + days * 86_400_000);
  return getISTDateStr(base);
}

export function DoctorConsultClient({
  doctorId,
  visit,
  currentRx,
  pastRx,
  vitals,
  allergies,
  labOrders,
  labReports,
  labCatalog,
  pastVisits,
  pharmacySales,
  ipAdmissions,
  followups,
}: {
  doctorId: string;
  visit: Visit & { patients: Patient; doctors: Doctor };
  currentRx: PrescriptionWithItems | null;
  pastRx: PrescriptionWithItems[];
  vitals: PatientVitals[];
  allergies: PatientAllergy[];
  labOrders: {
    id: string;
    order_number: string;
    visit_id: string | null;
    status: string;
    payment_status: string;
    clinical_notes: string | null;
    created_at: string;
    lab_order_items: LabOrderItem[];
  }[];
  labReports: LabReport[];
  labCatalog: LabTest[];
  pastVisits: {
    id: string;
    visit_number: string;
    visit_date: string;
    status: string;
    token_no: number | null;
    chief_complaint: string | null;
    doctor_id: string;
    created_at: string;
    doctors: { name: string; specialization: string } | null;
  }[];
  pharmacySales: {
    id: string;
    sale_number: string;
    visit_id: string | null;
    prescribing_doctor: string | null;
    created_at: string;
    pharmacy_sale_items: {
      id: string;
      medicine_id: string | null;
      medicine_name_snapshot: string;
      form_snapshot: string;
      strength_snapshot: string;
      quantity: number;
      line_total: number;
    }[];
  }[];
  ipAdmissions: (IpAdmission & {
    doctors: { name: string } | null;
    discharge_summaries: DischargeSummary | DischargeSummary[] | null;
  })[];
  followups: {
    id: string;
    due_date: string;
    reason: string | null;
    status: string;
    created_at: string;
  }[];
}) {
  const router = useRouter();
  const { openPdfSheet } = useBillDrawer();
  const patient = visit.patients;
  const activeAllergies = allergies.filter((a) => a.is_active);
  const latestVital = vitals[0] ?? null;
  const previousVisitsCount = pastVisits.filter((pv) => pv.id !== visit.id).length;

  // Prescription Editor State
  const [rxId, setRxId] = React.useState<string | null>(currentRx?.id ?? null);
  const [rxNumber, setRxNumber] = React.useState<string | null>(currentRx?.rx_number ?? null);
  const [chiefComplaint, setChiefComplaint] = React.useState(visit.chief_complaint ?? "");
  const [diagnosis, setDiagnosis] = React.useState(currentRx?.diagnosis ?? "");
  const [clinicalNotes, setClinicalNotes] = React.useState(currentRx?.clinical_notes ?? "");
  const [labAdvice, setLabAdvice] = React.useState(currentRx?.lab_advice ?? "");
  const [advice, setAdvice] = React.useState(currentRx?.advice ?? "");
  const [followUpDate, setFollowUpDate] = React.useState(currentRx?.follow_up_date ?? "");
  const [followUpNotes, setFollowUpNotes] = React.useState(currentRx?.follow_up_notes ?? "");
  const [items, setItems] = React.useState<RxDraftItem[]>(() =>
    (currentRx?.prescription_items ?? []).map((it, idx) => ({
      localKey: `init-${it.id}-${idx}`,
      medicine_id: it.medicine_id,
      medicine_name: it.medicine_name,
      dosage_form: it.dosage_form,
      strength: it.strength,
      dose_regimen: it.dose_regimen,
      timing: it.timing,
      duration_days: it.duration_days,
      quantity: it.quantity,
      instructions: it.instructions ?? "",
    }))
  );

  const [savingMode, setSavingMode] = React.useState<"draft" | "active" | null>(null);
  const [reopeningVisit, setReopeningVisit] = React.useState(false);
  const [amendMode, setAmendMode] = React.useState(false);

  const handleReopenVisit = async () => {
    setReopeningVisit(true);
    try {
      const supabase = createClient();
      const targetStatus = labReports.length > 0 ? "reports_ready" : "registered";
      const { error } = await supabase
        .from("visits")
        .update({ status: targetStatus })
        .eq("id", visit.id);
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Visit reopened — patient is back in your active queue");
      router.refresh();
    } finally {
      setReopeningVisit(false);
    }
  };

  // FAQ-style open/close accordion for right-side visits list
  const [openVisitIds, setOpenVisitIds] = React.useState<Record<string, boolean>>(() => {
    const firstNonCurrent = pastVisits.find((pv) => pv.id !== visit.id);
    if (firstNonCurrent) return { [firstNonCurrent.id]: true };
    return pastVisits[0] ? { [pastVisits[0].id]: true } : {};
  });

  const allRightVisitsOpen =
    pastVisits.length > 0 && pastVisits.every((pv) => Boolean(openVisitIds[pv.id]));

  const toggleRightVisit = (id: string) =>
    setOpenVisitIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const toggleAllRightVisits = () => {
    if (allRightVisitsOpen) {
      setOpenVisitIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const pv of pastVisits) next[pv.id] = true;
      setOpenVisitIds(next);
    }
  };

  const isPrescriptionIssued = Boolean(
    currentRx && (currentRx.status === "active" || currentRx.status === "dispensed")
  );
  const isReadOnlyRx = isPrescriptionIssued && !amendMode;

  // Medicine Live Catalog Search
  const [medQuery, setMedQuery] = React.useState("");
  const [medResults, setMedResults] = React.useState<Medicine[]>([]);
  const [medLoading, setMedLoading] = React.useState(false);
  const [medDropdownOpen, setMedDropdownOpen] = React.useState(false);
  const medSearchRef = React.useRef<HTMLDivElement>(null);

  // Custom Medicine Modal
  const [customMedOpen, setCustomMedOpen] = React.useState(false);
  const [customMedName, setCustomMedName] = React.useState("");
  const [customMedForm, setCustomMedForm] = React.useState("TAB");
  const [customMedStrength, setCustomMedStrength] = React.useState("");

  // Lab Order Drawer/Builder inside Labs section
  const [orderLabOpen, setOrderLabOpen] = React.useState(false);
  const [labSearch, setLabSearch] = React.useState("");
  const [selectedTestIds, setSelectedTestIds] = React.useState<string[]>([]);
  const [sendingLabs, setSendingLabs] = React.useState(false);

  // Record Vitals Modal
  const [vitalsOpen, setVitalsOpen] = React.useState(false);
  const [vBpSys, setVBpSys] = React.useState("");
  const [vBpDia, setVBpDia] = React.useState("");
  const [vPulse, setVPulse] = React.useState("");
  const [vTemp, setVTemp] = React.useState("");
  const [vSpo2, setVSpo2] = React.useState("");
  const [vWeight, setVWeight] = React.useState("");
  const [vSugar, setVSugar] = React.useState("");
  const [savingVitals, setSavingVitals] = React.useState(false);

  // Add Allergy Modal
  const [allergyOpen, setAllergyOpen] = React.useState(false);
  const [allergyName, setAllergyName] = React.useState("");
  const [allergySeverity, setAllergySeverity] = React.useState<"mild" | "moderate" | "severe">("moderate");
  const [allergyReaction, setAllergyReaction] = React.useState("");
  const [savingAllergy, setSavingAllergy] = React.useState(false);

  const rxByVisitId = React.useMemo(() => {
    const map = new Map<string, PrescriptionWithItems>();
    if (currentRx) map.set(currentRx.visit_id, currentRx);
    for (const prx of pastRx) {
      if (!map.has(prx.visit_id)) map.set(prx.visit_id, prx);
    }
    return map;
  }, [currentRx, pastRx]);

  const visitIdSet = React.useMemo(
    () => new Set(pastVisits.map((pv) => pv.id)),
    [pastVisits]
  );

  const salesByVisitId = React.useMemo(() => {
    const map = new Map<string, typeof pharmacySales>();
    for (const s of pharmacySales) {
      if (!s.visit_id) continue;
      const list = map.get(s.visit_id) ?? [];
      list.push(s);
      map.set(s.visit_id, list);
    }
    return map;
  }, [pharmacySales]);

  const unlinkedSales = React.useMemo(
    () => pharmacySales.filter((s) => !s.visit_id || !visitIdSet.has(s.visit_id)),
    [pharmacySales, visitIdSet]
  );

  const labOrdersByVisitId = React.useMemo(() => {
    const map = new Map<string, typeof labOrders>();
    for (const lo of labOrders) {
      if (!lo.visit_id) continue;
      const list = map.get(lo.visit_id) ?? [];
      list.push(lo);
      map.set(lo.visit_id, list);
    }
    return map;
  }, [labOrders]);

  const reportsByOrderId = React.useMemo(() => {
    const map = new Map<string, typeof labReports>();
    for (const rep of labReports) {
      if (!rep.lab_order_id) continue;
      const list = map.get(rep.lab_order_id) ?? [];
      list.push(rep);
      map.set(rep.lab_order_id, list);
    }
    return map;
  }, [labReports]);

  const latestPriorRx = pastRx[0] ?? null;
  const latestSale = pharmacySales[0] ?? null;
  const previousVisit = pastVisits.find((pv) => pv.id !== visit.id) ?? null;
  const latestLabReport = labReports[0] ?? null;
  const hasPreviousHistory =
    previousVisitsCount > 0 ||
    pastRx.length > 0 ||
    pharmacySales.length > 0 ||
    labReports.length > 0 ||
    ipAdmissions.length > 0;

  React.useEffect(() => {
    const onOut = (e: MouseEvent) => {
      if (medSearchRef.current && !medSearchRef.current.contains(e.target as Node)) {
        setMedDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onOut);
    return () => document.removeEventListener("mousedown", onOut);
  }, []);

  React.useEffect(() => {
    const q = medQuery.trim();
    const timer = setTimeout(async () => {
      setMedLoading(true);
      try {
        const supabase = createClient();
        const { data } = await supabase.rpc("search_medicines", { p_query: q });
        setMedResults((data ?? []) as Medicine[]);
      } finally {
        setMedLoading(false);
      }
    }, q ? 120 : 0);
    return () => clearTimeout(timer);
  }, [medQuery]);

  const addMedicineFromCatalog = (med: Medicine) => {
    setItems((prev) => [
      ...prev,
      {
        localKey: `med-${med.id}-${Date.now()}-${prev.length}`,
        medicine_id: med.id,
        medicine_name: med.name,
        dosage_form: med.form,
        strength: med.strength,
        dose_regimen: med.form.toUpperCase().includes("SYR") ? "5 ml BD" : "1-0-1",
        timing: "After Food",
        duration_days: 5,
        quantity: computeAutoQty(med.form, med.form.toUpperCase().includes("SYR") ? "5 ml BD" : "1-0-1", 5),
        instructions: "",
      },
    ]);
    setMedQuery("");
    setMedDropdownOpen(false);
    toast.success(`Added ${med.name}`);
  };

  const handleAddCustomMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customMedName.trim()) return;
    setItems((prev) => [
      ...prev,
      {
        localKey: `custom-${Date.now()}-${prev.length}`,
        medicine_id: null,
        medicine_name: customMedName.trim(),
        dosage_form: customMedForm,
        strength: customMedStrength.trim(),
        dose_regimen: customMedForm === "SYR" ? "5 ml BD" : "1-0-1",
        timing: "After Food",
        duration_days: 5,
        quantity: computeAutoQty(customMedForm, "1-0-1", 5),
        instructions: "",
      },
    ]);
    setCustomMedName("");
    setCustomMedStrength("");
    setCustomMedOpen(false);
  };

  const updateItem = (localKey: string, patch: Partial<RxDraftItem>) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.localKey !== localKey) return it;
        const next = { ...it, ...patch };
        if (
          (patch.dose_regimen !== undefined || patch.duration_days !== undefined) &&
          patch.quantity === undefined
        ) {
          next.quantity = computeAutoQty(next.dosage_form, next.dose_regimen, next.duration_days);
        }
        return next;
      })
    );
  };

  const moveItem = (index: number, dir: -1 | 1) => {
    setItems((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[index];
      copy[index] = copy[target];
      copy[target] = tmp;
      return copy;
    });
  };

  const applyPreset = (preset: (typeof CLINICAL_PRESETS)[number]) => {
    if (!diagnosis.trim()) setDiagnosis(preset.diagnosis);
    if (!advice.trim()) setAdvice(preset.advice);
    setItems((prev) => [
      ...prev,
      ...preset.items.map((pi, i) => ({
        ...pi,
        localKey: `preset-${Date.now()}-${i}`,
      })),
    ]);
    toast.success(`Loaded "${preset.label}" medicines (you can edit or remove any item)`);
  };

  const copyPastPrescription = (past: PrescriptionWithItems) => {
    if (past.diagnosis && !diagnosis.trim()) setDiagnosis(past.diagnosis);
    if (past.advice && !advice.trim()) setAdvice(past.advice);
    const copied = past.prescription_items.map((it, idx) => ({
      localKey: `copy-${Date.now()}-${idx}`,
      medicine_id: it.medicine_id,
      medicine_name: it.medicine_name,
      dosage_form: it.dosage_form,
      strength: it.strength,
      dose_regimen: it.dose_regimen,
      timing: it.timing,
      duration_days: it.duration_days,
      quantity: it.quantity,
      instructions: it.instructions ?? "",
    }));
    setItems((prev) => [...prev, ...copied]);
    toast.success(`Copied ${copied.length} medicine(s) from ${past.rx_number}`);
  };

  const copyPharmacySaleMeds = (
    saleNo: string,
    saleItems: {
      medicine_id: string | null;
      medicine_name_snapshot: string;
      form_snapshot: string;
      strength_snapshot: string;
      quantity: number;
    }[]
  ) => {
    const copied: RxDraftItem[] = saleItems.map((it, idx) => ({
      localKey: `sale-copy-${Date.now()}-${idx}`,
      medicine_id: it.medicine_id,
      medicine_name: it.medicine_name_snapshot,
      dosage_form: it.form_snapshot,
      strength: it.strength_snapshot,
      dose_regimen: it.form_snapshot.toUpperCase().includes("SYR") ? "5 ml BD" : "1-0-1",
      timing: "After Food",
      duration_days: 5,
      quantity: Math.max(1, it.quantity),
      instructions: `Repeat from ${saleNo}`,
    }));
    setItems((prev) => [...prev, ...copied]);
    toast.success(`Copied ${copied.length} previously dispensed medicine(s) into current Rx`);
  };

  const handleSavePrescription = async (
    targetStatus: "draft" | "active",
    markVisitCompleted: boolean
  ) => {
    if (targetStatus === "active" && !diagnosis.trim() && items.length === 0 && !labAdvice.trim()) {
      toast.error("Enter a diagnosis, add at least one medicine, or write lab advice before finalizing");
      return;
    }

    setSavingMode(targetStatus);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.rpc("doctor_save_prescription", {
        p_visit_id: visit.id,
        p_prescription_id: rxId ?? undefined,
        p_chief_complaint: chiefComplaint.trim() || undefined,
        p_diagnosis: diagnosis.trim() || undefined,
        p_clinical_notes: clinicalNotes.trim() || undefined,
        p_lab_advice: labAdvice.trim() || undefined,
        p_advice: advice.trim() || undefined,
        p_follow_up_date: followUpDate || undefined,
        p_follow_up_notes: followUpNotes.trim() || undefined,
        p_status: targetStatus,
        p_visit_status: markVisitCompleted ? "completed" : undefined,
        p_items: items.map((it) => ({
          medicine_id: it.medicine_id,
          medicine_name: it.medicine_name,
          dosage_form: it.dosage_form,
          strength: it.strength,
          dose_regimen: it.dose_regimen,
          timing: it.timing,
          duration_days: it.duration_days,
          quantity: it.quantity,
          instructions: it.instructions,
        })) as unknown as import("@/types/database").Json,
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      const saved = (data as { prescription?: { id?: string; rx_number?: string } } | null)?.prescription;
      if (saved?.id) setRxId(saved.id);
      if (saved?.rx_number) setRxNumber(saved.rx_number);
      if (targetStatus === "active") setAmendMode(false);

      toast.success(
        targetStatus === "draft"
          ? "Prescription draft saved"
          : `${saved?.rx_number ?? "Prescription"} saved & active — OP Sheet & Pharmacy updated!`,
        {
          action: {
            label: "Print Rx Sheet PDF",
            onClick: () => openPdfSheet(`/print/op-sheet/${visit.id}`, `OP + Rx Sheet — #${patient.ref_no}`),
          },
        }
      );
      router.refresh();
    } finally {
      setSavingMode(null);
    }
  };

  const handleRequestLabTests = async () => {
    if (selectedTestIds.length === 0) {
      toast.error("Select at least one test to advise");
      return;
    }
    setSendingLabs(true);
    try {
      const supabase = createClient();
      const selectedObjects = labCatalog.filter((t) => selectedTestIds.includes(t.id));
      const { error } = await supabase.rpc("create_lab_order_and_bill", {
        p_patient_id: patient.id,
        p_visit_id: visit.id,
        p_test_ids: selectedTestIds,
        p_discount: 0,
        p_payment_method: "cash",
        p_payment_status: "pending",
        p_send_now: false,
        p_clinical_notes: `Advised by ${visit.doctors.name}${diagnosis.trim() ? ` (${diagnosis.trim()})` : ""}`,
      });
      if (error) {
        toast.error(error.message);
        return;
      }

      const advisedSummary = selectedObjects
        .map((t) => `${t.short_code} (${t.full_name})`)
        .join(", ");
      const mergedAdvice = [labAdvice.trim(), advisedSummary].filter(Boolean).join("; ");
      setLabAdvice(mergedAdvice);
      setSelectedTestIds([]);

      toast.success(
        `Advised ${selectedObjects.length} lab test(s) — pending Lab Bill sent to OP Reception!`
      );
      router.refresh();
    } finally {
      setSendingLabs(false);
    }
  };

  const handleSaveVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingVitals(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("patient_vitals").insert({
        patient_id: patient.id,
        visit_id: visit.id,
        bp_systolic: vBpSys ? Number(vBpSys) : null,
        bp_diastolic: vBpDia ? Number(vBpDia) : null,
        pulse: vPulse ? Number(vPulse) : null,
        temperature: vTemp ? Number(vTemp) : null,
        spo2: vSpo2 ? Number(vSpo2) : null,
        weight_kg: vWeight ? Number(vWeight) : null,
        blood_sugar: vSugar ? Number(vSugar) : null,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success("Patient vitals saved");
      setVitalsOpen(false);
      setVBpSys("");
      setVBpDia("");
      setVPulse("");
      setVTemp("");
      setVSpo2("");
      setVWeight("");
      setVSugar("");
      router.refresh();
    } finally {
      setSavingVitals(false);
    }
  };

  const handleSaveAllergy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allergyName.trim()) return;
    setSavingAllergy(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.from("patient_allergies").insert({
        patient_id: patient.id,
        allergen: allergyName.trim(),
        severity: allergySeverity,
        reaction: allergyReaction.trim(),
        is_active: true,
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      toast.success(`Allergy alert flagged: ${allergyName.trim()}`);
      setAllergyOpen(false);
      setAllergyName("");
      setAllergyReaction("");
      router.refresh();
    } finally {
      setSavingAllergy(false);
    }
  };

  const handleToggleAllergy = async (a: PatientAllergy) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("patient_allergies")
      .update({ is_active: !a.is_active })
      .eq("id", a.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(a.is_active ? "Marked allergy inactive" : "Reactivated allergy alert");
    router.refresh();
  };

  const filteredTests = React.useMemo(() => {
    const q = labSearch.trim().toLowerCase();
    if (!q) return labCatalog.slice(0, 12);
    return labCatalog
      .filter(
        (t) =>
          t.short_code.toLowerCase().includes(q) ||
          t.full_name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
      )
      .slice(0, 15);
  }, [labCatalog, labSearch]);

  return (
    <div className="space-y-5">
      {/* Clean Patient Clinical Header */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                {visit.token_no != null && (
                  <Badge className="bg-brand-orange text-white font-mono text-xs px-2 py-0.5">
                    MR-{visit.token_no}
                  </Badge>
                )}
                <RefNoPill refNo={patient.ref_no} />
                <h2 className="text-lg font-semibold text-foreground">
                  {patient.name}
                </h2>
                <VisitStatusBadge status={visit.status} />
                {rxNumber && (
                  <span className="font-mono text-xs font-medium text-brand-teal">
                    · {rxNumber}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground tabular-nums">
                {GENDER_LABELS[patient.gender] ?? patient.gender} · {patient.age} yrs · Ph {patient.phone} ·{" "}
                {visit.visit_number} · {formatDate(visit.visit_date)}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {visit.status === "completed" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={reopeningVisit}
                  onClick={handleReopenVisit}
                  title="Clicked Complete Visit by mistake? Reopen consultation"
                >
                  {reopeningVisit ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RotateCcw className="h-3.5 w-3.5 text-brand-orange" />
                  )}
                  Reopen Visit
                </Button>
              )}
              <Button size="sm" variant="outline" onClick={() => setVitalsOpen(true)}>
                <Activity className="h-3.5 w-3.5 text-brand-teal" />
                Vitals
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href={`/doctor/patients/${patient.ref_no}`}>
                  <History className="h-3.5 w-3.5 text-brand-teal" />
                  Full History
                </Link>
              </Button>
              <Button asChild size="sm" variant="orange">
                <Link href={`/print/op-sheet/${visit.id}`}>
                  <Printer className="h-3.5 w-3.5" />
                  Print OP + Rx
                </Link>
              </Button>
            </div>
          </div>

          {/* Calm Plain-Text Clinical History Summary */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 border-t border-border/70 text-xs text-muted-foreground tabular-nums">
            <span>
              <strong className="text-foreground">
                {pastVisits.length} OP Visit{pastVisits.length === 1 ? "" : "s"}
              </strong>{" "}
              ({previousVisitsCount > 0 ? `${previousVisitsCount} previous` : "1st visit"})
            </span>
            <span>
              · <strong className="text-foreground">{pastRx.length}</strong> Prior Rx
            </span>
            <span>
              · <strong className="text-foreground">{labReports.length}</strong> Lab Report
              {labReports.length === 1 ? "" : "s"}
            </span>
            <span>
              · <strong className="text-foreground">{pharmacySales.length}</strong> Pharmacy Visit
              {pharmacySales.length === 1 ? "" : "s"}
            </span>
            {ipAdmissions.length > 0 && (
              <span className="text-brand-orange font-medium">
                · {ipAdmissions.length} IP Admission{ipAdmissions.length === 1 ? "" : "s"}
              </span>
            )}
            {followups.filter((f) => f.status === "pending").length > 0 && (
              <span className="text-brand-teal font-medium">
                · {followups.filter((f) => f.status === "pending").length} Pending Follow-up
              </span>
            )}
          </div>

          {activeAllergies.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-orange/45 bg-brand-orange-soft/65 px-3.5 py-2 text-xs text-[#9a2e06]">
              <AlertTriangle className="h-4 w-4 text-brand-orange shrink-0" />
              <span className="font-semibold">Allergy Alert:</span>
              <span>
                {activeAllergies
                  .map((a) => `${a.allergen} (${a.severity}${a.reaction ? `: ${a.reaction}` : ""})`)
                  .join(" · ")}
              </span>
            </div>
          )}

          {latestVital && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground tabular-nums">
              <span className="font-medium text-brand-teal">Latest Vitals:</span>
              <span>
                BP <strong className="text-foreground">{latestVital.bp_systolic ?? "—"}/{latestVital.bp_diastolic ?? "—"}</strong>
              </span>
              <span>
                Pulse <strong className="text-foreground">{latestVital.pulse ?? "—"}</strong>/min
              </span>
              <span>
                Temp <strong className="text-foreground">{latestVital.temperature ?? "—"}</strong>°F
              </span>
              <span>
                SpO2 <strong className="text-foreground">{latestVital.spo2 ?? "—"}</strong>%
              </span>
              {latestVital.weight_kg && (
                <span>
                  Wt <strong className="text-foreground">{latestVital.weight_kg}</strong> kg
                </span>
              )}
              <span className="text-muted-foreground/80">
                ({formatDateTime(latestVital.recorded_at)})
              </span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Always-Visible Previous Prescription & Visit Summary (No Tab Hunting Required) */}
      <Card className={cn(hasPreviousHistory ? "border-brand-teal/30 bg-brand-teal-soft/15" : "bg-muted/15")}>
        <CardContent className="p-4 sm:p-5">
          {!hasPreviousHistory ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                <strong className="text-foreground">New Patient (1st Visit):</strong> No previous prescriptions, visits, or lab reports on record yet.
              </span>
              <Link
                href={`/doctor/patients/${patient.ref_no}`}
                className="font-medium text-brand-teal hover:underline"
              >
                Open Full Chart →
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-[1.35fr_1fr]">
              {/* Left: Exact Previous Prescription / Medicines Given */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Pill className="h-4 w-4 text-brand-teal" />
                    <h3 className="text-sm font-semibold text-foreground">
                      {latestPriorRx
                        ? `Previous Prescription (${latestPriorRx.rx_number})`
                        : latestSale
                          ? `Last Medicines Given (${latestSale.sale_number})`
                          : "Previous Medicines"}
                    </h3>
                  </div>

                  {latestPriorRx ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => copyPastPrescription(latestPriorRx)}
                      className="h-7 px-2.5 text-xs bg-card"
                    >
                      <Copy className="h-3.5 w-3.5 text-brand-teal" />
                      Repeat to Today&apos;s Rx
                    </Button>
                  ) : latestSale ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyPharmacySaleMeds(latestSale.sale_number, latestSale.pharmacy_sale_items)
                      }
                      className="h-7 px-2.5 text-xs bg-card"
                    >
                      <Copy className="h-3.5 w-3.5 text-brand-teal" />
                      Repeat to Today&apos;s Rx
                    </Button>
                  ) : null}
                </div>

                {latestPriorRx ? (
                  <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 text-xs">
                    <p className="text-muted-foreground">
                      {formatDate(latestPriorRx.created_at)}
                      {latestPriorRx.doctors?.name ? ` · ${latestPriorRx.doctors.name}` : ""}
                      {latestPriorRx.diagnosis ? (
                        <>
                          {" · "}
                          <span className="font-medium text-foreground">
                            Dx: {latestPriorRx.diagnosis}
                          </span>
                        </>
                      ) : null}
                    </p>
                    <div className="space-y-1 pt-0.5">
                      {latestPriorRx.prescription_items.map((it, i) => (
                        <p key={it.id} className="text-foreground">
                          <span className="font-medium">
                            {i + 1}. {it.medicine_name}
                          </span>{" "}
                          <span className="text-muted-foreground">
                            {it.strength} — {it.dose_regimen} ({it.timing}, {it.duration_days}d · Qty {it.quantity})
                          </span>
                        </p>
                      ))}
                    </div>
                  </div>
                ) : latestSale ? (
                  <div className="rounded-lg border border-border bg-card p-3 space-y-1.5 text-xs">
                    <p className="text-muted-foreground">
                      Issued from Pharmacy on {formatDateTime(latestSale.created_at)}
                      {latestSale.prescribing_doctor ? ` · ${latestSale.prescribing_doctor}` : ""}
                    </p>
                    <div className="space-y-1 pt-0.5">
                      {latestSale.pharmacy_sale_items.map((m, i) => (
                        <p key={m.id} className="text-foreground">
                          <span className="font-medium">
                            {i + 1}. {m.medicine_name_snapshot}
                          </span>{" "}
                          <span className="text-muted-foreground">
                            {[m.form_snapshot, m.strength_snapshot].filter(Boolean).join(" ")} — Qty {m.quantity}
                          </span>
                        </p>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg border border-border bg-card p-3 text-xs text-muted-foreground">
                    No previous prescriptions or pharmacy dispenses found.
                  </p>
                )}
              </div>

              {/* Right: Previous Visit & Latest Lab Report */}
              <div className="space-y-2.5 text-xs">
                <div className="rounded-lg border border-border bg-card p-3 space-y-1">
                  <p className="font-semibold text-foreground">Previous Visit</p>
                  {previousVisit ? (
                    <>
                      <p className="text-muted-foreground">
                        {formatDate(previousVisit.visit_date)} · {previousVisit.doctors?.name ?? "Doctor"}
                      </p>
                      {previousVisit.chief_complaint && (
                        <p className="text-foreground">
                          Complaint: {previousVisit.chief_complaint}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-muted-foreground">
                      Today is their 1st registered OP visit (earlier records shown on right).
                    </p>
                  )}
                </div>

                <div className="rounded-lg border border-border bg-card p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">Latest Lab Report</p>
                    {latestLabReport ? (
                      <p className="text-muted-foreground truncate">
                        {latestLabReport.title} · {formatDate(latestLabReport.report_date)}
                      </p>
                    ) : (
                      <p className="text-muted-foreground">No lab reports uploaded yet.</p>
                    )}
                  </div>
                  {latestLabReport && (
                    <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs shrink-0">
                      <Link href={`/print/report/${latestLabReport.id}`}>
                        <Printer className="h-3 w-3" /> Report
                      </Link>
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Split Workbench */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr] items-start">
        {/* LEFT COLUMN: Read-Only Issued Prescription OR Write New Consultation */}
        <Card className="border-brand-teal/25">
          <CardHeader className="pb-3 border-b border-border bg-muted/20 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2 text-base">
                  {isReadOnlyRx ? (
                    <Lock className="h-4 w-4 text-brand-teal" />
                  ) : (
                    <ClipboardList className="h-4 w-4 text-brand-teal" />
                  )}
                  {isReadOnlyRx
                    ? `Prescription Issued (${rxNumber ?? currentRx?.rx_number})`
                    : amendMode
                      ? `Correct Prescription (${rxNumber ?? currentRx?.rx_number})`
                      : currentRx
                        ? `Continue Draft (${rxNumber ?? currentRx.rx_number})`
                        : "Consultation & Prescription"}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {isReadOnlyRx
                    ? currentRx?.status === "dispensed"
                      ? "Medicines have already been dispensed by Pharmacy. This record is locked."
                      : "Already given to the patient and synced to OP Sheet & Pharmacy."
                    : "Saved prescriptions sync directly to OP Sheet printing and Pharmacy."}
                </p>
              </div>
              {amendMode && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setAmendMode(false)}
                  className="h-7 text-xs"
                >
                  Cancel Correction
                </Button>
              )}
            </div>
            {!isReadOnlyRx && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground mr-1">Quick fill:</span>
                {CLINICAL_PRESETS.map((p) => (
                  <Button
                    key={p.label}
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => applyPreset(p)}
                    className="h-7 px-2.5 text-xs bg-card"
                  >
                    <Sparkles className="h-3 w-3 text-brand-orange" />
                    {p.label}
                  </Button>
                ))}
              </div>
            )}
          </CardHeader>

          {isReadOnlyRx && currentRx ? (
            <CardContent className="p-4 sm:p-5 space-y-4 text-xs">
              <div className="grid gap-3 rounded-lg border border-border bg-muted/20 p-3.5 sm:grid-cols-2">
                <div>
                  <p className="text-muted-foreground">Chief Complaint</p>
                  <p className="mt-0.5 text-sm font-medium text-foreground">
                    {visit.chief_complaint || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Diagnosis</p>
                  <p className="mt-0.5 text-sm font-semibold text-foreground">
                    {currentRx.diagnosis || "—"}
                  </p>
                </div>
              </div>

              {currentRx.clinical_notes && (
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground mb-1">Clinical Notes</p>
                  <p className="text-foreground whitespace-pre-wrap">{currentRx.clinical_notes}</p>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Prescribed Medicines ({currentRx.prescription_items.length})
                </p>
                {currentRx.prescription_items.length === 0 ? (
                  <p className="text-muted-foreground">No medicines on this prescription.</p>
                ) : (
                  <div className="divide-y divide-border rounded-lg border border-border">
                    {currentRx.prescription_items.map((it, idx) => (
                      <div
                        key={it.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                      >
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {idx + 1}. {it.medicine_name}{" "}
                            <span className="text-xs font-normal text-muted-foreground">
                              {[it.dosage_form, it.strength].filter(Boolean).join(" ")}
                            </span>
                          </p>
                          {it.instructions && (
                            <p className="text-xs text-muted-foreground">{it.instructions}</p>
                          )}
                        </div>
                        <span className="font-mono text-xs text-foreground tabular-nums">
                          {it.dose_regimen} · {it.timing} · {it.duration_days}d · Qty {it.quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {(currentRx.lab_advice || currentRx.advice || currentRx.follow_up_date) && (
                <div className="space-y-1.5 rounded-lg border border-border bg-muted/15 p-3.5">
                  {currentRx.lab_advice && (
                    <p>
                      <span className="font-medium text-muted-foreground">Lab Advice:</span>{" "}
                      {currentRx.lab_advice}
                    </p>
                  )}
                  {currentRx.advice && (
                    <p>
                      <span className="font-medium text-muted-foreground">Care Advice:</span>{" "}
                      {currentRx.advice}
                    </p>
                  )}
                  {currentRx.follow_up_date && (
                    <p className="text-brand-teal font-medium">
                      Follow-up: {formatDate(currentRx.follow_up_date)}
                      {currentRx.follow_up_notes ? ` (${currentRx.follow_up_notes})` : ""}
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                {currentRx.status !== "dispensed" ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setAmendMode(true)}
                    className="text-xs text-muted-foreground"
                  >
                    Need to make a correction?
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Locked (dispensed at Pharmacy)
                  </span>
                )}
                <Button asChild size="sm" variant="orange">
                  <Link href={`/print/op-sheet/${visit.id}`}>
                    <Printer className="h-3.5 w-3.5" />
                    Print OP + Rx Sheet
                  </Link>
                </Button>
              </div>
            </CardContent>
          ) : (
          <CardContent className="p-4 sm:p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="doc-cc">Chief Complaint (C/O)</Label>
                <Input
                  id="doc-cc"
                  value={chiefComplaint}
                  onChange={(e) => setChiefComplaint(e.target.value)}
                  placeholder="Fever x 3 days, cough..."
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="doc-dx">Diagnosis *</Label>
                <Input
                  id="doc-dx"
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="Working / final diagnosis"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="doc-notes">Clinical Examination / Notes</Label>
              <Textarea
                id="doc-notes"
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                placeholder="On exam: vitals stable, chest clear, abdomen soft..."
                className="min-h-[58px]"
              />
            </div>

            {/* Medicine Search & Add */}
            <div className="rounded-xl border border-brand-teal/25 bg-brand-teal-soft/25 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-semibold text-brand-teal flex items-center gap-1.5">
                  <Pill className="h-3.5 w-3.5" />
                  Prescribe Medicines ({items.length})
                </Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setCustomMedOpen(true)}
                  className="h-7 px-2.5 text-xs bg-card"
                >
                  <Plus className="h-3 w-3" /> Add Custom / External Drug
                </Button>
              </div>

              <div ref={medSearchRef} className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={medQuery}
                  onFocus={() => setMedDropdownOpen(true)}
                  onChange={(e) => {
                    setMedQuery(e.target.value);
                    setMedDropdownOpen(true);
                  }}
                  placeholder="Search Pharmacy medicines (e.g. dolo, amox, pan, ascoril)..."
                  className="pl-9 bg-card"
                />
                {medDropdownOpen && (
                  <div className="absolute left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-border bg-card shadow-lg divide-y divide-border">
                    {medLoading ? (
                      <div className="flex items-center gap-2 px-3 py-3 text-xs text-muted-foreground">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Searching medicine catalog...
                      </div>
                    ) : medResults.length === 0 ? (
                      <div className="px-3 py-3 text-xs text-muted-foreground">
                        No matching hospital stock. Use &quot;Add Custom / External Drug&quot; above.
                      </div>
                    ) : (
                      medResults.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => addMedicineFromCatalog(m)}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-muted/60 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {m.name}{" "}
                              <span className="font-normal text-muted-foreground">
                                ({m.form} {m.strength})
                              </span>
                            </p>
                            {m.generic_name && (
                              <p className="text-[11px] text-muted-foreground truncate">
                                {m.generic_name}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-[11px]">
                            <Badge variant={m.stock_qty > 0 ? "outline" : "orange"} className="tabular-nums">
                              {m.stock_qty > 0 ? `Stock: ${m.stock_qty}` : "Out of Stock"}
                            </Badge>
                            <span className="font-mono text-muted-foreground">{formatINR(m.mrp)}</span>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Medicine Rows */}
              {items.length > 0 && (
                <div className="space-y-2.5">
                  {items.map((it, idx) => (
                    <div
                      key={it.localKey}
                      className="rounded-lg border border-border bg-card p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-teal text-white text-[10px] font-bold">
                            {idx + 1}
                          </span>
                          <p className="text-xs sm:text-sm font-semibold text-foreground truncate">
                            {it.medicine_name}{" "}
                            <span className="font-normal text-xs text-muted-foreground">
                              {it.dosage_form} {it.strength}
                            </span>
                          </p>
                          {!it.medicine_id && (
                            <Badge variant="outline" className="text-[10px]">Custom</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveItem(idx, -1)}
                            disabled={idx === 0}
                            className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                            aria-label="Move up"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, 1)}
                            disabled={idx === items.length - 1}
                            className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30 cursor-pointer"
                            aria-label="Move down"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((x) => x.localKey !== it.localKey))}
                            className="p-1 text-muted-foreground hover:text-destructive cursor-pointer"
                            aria-label="Remove medicine"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        <div>
                          <label className="text-[10px] text-muted-foreground">Dose</label>
                          <Select
                            value={REGIMEN_OPTIONS.includes(it.dose_regimen) ? it.dose_regimen : "custom"}
                            onChange={(e) => {
                              if (e.target.value !== "custom") {
                                updateItem(it.localKey, { dose_regimen: e.target.value });
                              }
                            }}
                            className="h-8 text-xs"
                          >
                            {REGIMEN_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                            {!REGIMEN_OPTIONS.includes(it.dose_regimen) && (
                              <option value="custom">{it.dose_regimen}</option>
                            )}
                          </Select>
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground">Timing</label>
                          <Select
                            value={it.timing}
                            onChange={(e) => updateItem(it.localKey, { timing: e.target.value })}
                            className="h-8 text-xs"
                          >
                            {TIMING_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>{opt}</option>
                            ))}
                          </Select>
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground">Days</label>
                          <Input
                            type="number"
                            min={1}
                            max={365}
                            value={it.duration_days}
                            onChange={(e) =>
                              updateItem(it.localKey, {
                                duration_days: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="h-8 text-xs tabular-nums"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-muted-foreground">Total Qty</label>
                          <Input
                            type="number"
                            min={1}
                            value={it.quantity}
                            onChange={(e) =>
                              updateItem(it.localKey, {
                                quantity: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="h-8 text-xs font-semibold tabular-nums"
                          />
                        </div>
                      </div>

                      <Input
                        value={it.instructions}
                        onChange={(e) => updateItem(it.localKey, { instructions: e.target.value })}
                        placeholder="Special instructions (e.g. take with lukewarm water)"
                        className="h-7 text-[11px] bg-muted/20"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="doc-lab-adv">Advised Lab / Investigations Note</Label>
              <Input
                id="doc-lab-adv"
                value={labAdvice}
                onChange={(e) => setLabAdvice(e.target.value)}
                placeholder="e.g. CBC, Urine CUE, Fasting Blood Sugar (or use '+ Order Tests' →)"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="doc-advice">Diet / Care Advice &amp; Red-Flag Instructions</Label>
              <Textarea
                id="doc-advice"
                value={advice}
                onChange={(e) => setAdvice(e.target.value)}
                placeholder="Rest, plenty of oral fluids, avoid self-medication, visit ER if high fever persists..."
                className="min-h-[54px]"
              />
            </div>

            {/* Follow-Up Scheduler */}
            <div className="rounded-lg border border-border bg-muted/20 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label className="text-xs font-semibold flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-brand-teal" />
                  Follow-up Review Date
                </Label>
                <div className="flex flex-wrap gap-1">
                  {[
                    { label: "+3d", days: 3 },
                    { label: "+5d", days: 5 },
                    { label: "+1w", days: 7 },
                    { label: "+2w", days: 14 },
                    { label: "+1m", days: 30 },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setFollowUpDate(addDaysIso(q.days))}
                      className="rounded border border-border bg-card px-2 py-0.5 text-[11px] font-medium hover:bg-muted cursor-pointer"
                    >
                      {q.label}
                    </button>
                  ))}
                  {followUpDate && (
                    <button
                      type="button"
                      onClick={() => setFollowUpDate("")}
                      className="rounded px-2 py-0.5 text-[11px] text-muted-foreground hover:text-destructive cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Input
                  type="date"
                  value={followUpDate}
                  onChange={(e) => setFollowUpDate(e.target.value)}
                  className="h-8 text-xs bg-card"
                />
                <Input
                  value={followUpNotes}
                  onChange={(e) => setFollowUpNotes(e.target.value)}
                  placeholder="Follow-up purpose (e.g. Review CBC & BP)"
                  className="h-8 text-xs bg-card"
                />
              </div>
            </div>

            {/* Bottom Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-border">
              <Button
                type="button"
                variant="outline"
                disabled={savingMode !== null}
                onClick={() => handleSavePrescription("draft", false)}
              >
                {savingMode === "draft" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Draft
              </Button>

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingMode !== null}
                  onClick={() => handleSavePrescription("active", false)}
                >
                  <CheckCircle2 className="h-4 w-4 text-brand-teal" />
                  Save Rx (Keep Visit Open)
                </Button>
                <Button
                  type="button"
                  disabled={savingMode !== null}
                  onClick={() => handleSavePrescription("active", true)}
                >
                  {savingMode === "active" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Save Rx &amp; Complete Visit
                </Button>
              </div>
            </div>
          </CardContent>
          )}
        </Card>

        {/* RIGHT COLUMN: ALL History, Prescriptions, Labs & Vitals Shown Together at Once */}
        <div className="space-y-4">
          {/* 1. FAQ-STYLE ACCORDION VISITS & PRESCRIPTIONS */}
          <Card>
            <CardHeader className="pb-2.5 border-b border-border flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
              <div>
                <CardTitle className="text-sm font-semibold">
                  All Visits &amp; Prescriptions ({pastVisits.length})
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Click any visit to open or close its prescription, medicines &amp; reports.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {pastVisits.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={toggleAllRightVisits}
                    className="h-7 px-2 text-xs"
                  >
                    {allRightVisitsOpen ? "Collapse All" : "Expand All"}
                  </Button>
                )}
                <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                  <Link href={`/doctor/patients/${patient.ref_no}`}>Full Sheet</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                {pastVisits.map((pv, idx) => {
                  const linkedRx = rxByVisitId.get(pv.id);
                  const linkedSales = salesByVisitId.get(pv.id) ?? [];
                  const linkedLabOrders = labOrdersByVisitId.get(pv.id) ?? [];
                  const linkedReports = linkedLabOrders.flatMap(
                    (lo) => reportsByOrderId.get(lo.id) ?? []
                  );
                  const isCurrent = pv.id === visit.id;
                  const isOpen = Boolean(openVisitIds[pv.id]);
                  const isFinalized =
                    Boolean(
                      linkedRx &&
                        (linkedRx.status === "active" || linkedRx.status === "dispensed")
                    ) || pv.status === "completed";
                  const canWriteNewRx =
                    !isCurrent &&
                    !isFinalized &&
                    pv.status !== "cancelled" &&
                    pv.doctor_id === doctorId;

                  const summaryText = linkedRx
                    ? `${linkedRx.rx_number}${linkedRx.diagnosis ? ` · ${linkedRx.diagnosis}` : ""} (${linkedRx.prescription_items.length} meds)`
                    : linkedSales[0]
                      ? `Pharmacy: ${linkedSales[0].pharmacy_sale_items.length} meds`
                      : pv.chief_complaint
                        ? `C/O: ${pv.chief_complaint}`
                        : "No Rx yet";

                  return (
                    <div key={pv.id}>
                      <button
                        type="button"
                        onClick={() => toggleRightVisit(pv.id)}
                        aria-expanded={isOpen}
                        className={cn(
                          "w-full flex items-center justify-between gap-2.5 px-4 py-3 text-left transition-colors hover:bg-muted/35 cursor-pointer",
                          isCurrent && "bg-brand-teal-soft/15",
                          isOpen && !isCurrent && "bg-muted/20"
                        )}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-semibold text-foreground">
                              Visit {pastVisits.length - idx} · {formatDate(pv.visit_date)}
                            </span>
                            {isCurrent && (
                              <Badge className="bg-brand-teal text-white text-[10px]">Today</Badge>
                            )}
                            <VisitStatusBadge status={pv.status} />
                          </div>
                          <p className="text-xs text-muted-foreground truncate">
                            {pv.doctors?.name ?? "Doctor"} · {summaryText}
                          </p>
                        </div>
                        <ChevronDown
                          className={cn(
                            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
                            isOpen && "rotate-180 text-brand-teal"
                          )}
                        />
                      </button>

                      {isOpen && (
                        <div className="border-t border-border/70 bg-muted/10 px-4 py-3 space-y-2.5 text-xs">
                          <p className="text-muted-foreground">
                            {pv.doctors?.name ?? "Doctor"}
                            {pv.doctors?.specialization ? ` · ${pv.doctors.specialization}` : ""}
                          </p>

                          {pv.chief_complaint && (
                            <p className="text-foreground">
                              <span className="text-muted-foreground">Complaint:</span>{" "}
                              {pv.chief_complaint}
                            </p>
                          )}

                          {linkedRx && (
                            <div className="rounded-md border border-border bg-card p-2.5 space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="font-semibold text-foreground">
                                  <span className="text-brand-teal">{linkedRx.rx_number}</span>
                                  {linkedRx.diagnosis ? ` — ${linkedRx.diagnosis}` : ""}
                                </p>
                                {!isCurrent && linkedRx.prescription_items.length > 0 && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyPastPrescription(linkedRx)}
                                    className="h-6 px-2 text-[11px]"
                                  >
                                    <Copy className="h-3 w-3" /> Repeat
                                  </Button>
                                )}
                              </div>
                              {linkedRx.prescription_items.length > 0 && (
                                <ul className="space-y-0.5 text-muted-foreground">
                                  {linkedRx.prescription_items.map((m, mIdx) => (
                                    <li key={m.id} className="text-foreground">
                                      {mIdx + 1}. {m.medicine_name} {m.strength} ({m.dose_regimen} ·{" "}
                                      {m.duration_days}d)
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}

                          {linkedSales.map((sale) => (
                            <div
                              key={sale.id}
                              className="rounded-md border border-border bg-card p-2.5 space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-semibold text-foreground">
                                  Pharmacy Medicines ({sale.sale_number})
                                </span>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    copyPharmacySaleMeds(sale.sale_number, sale.pharmacy_sale_items)
                                  }
                                  className="h-6 px-2 text-[11px]"
                                >
                                  <Copy className="h-3 w-3" /> Repeat
                                </Button>
                              </div>
                              <ul className="space-y-0.5 text-foreground">
                                {sale.pharmacy_sale_items.map((m, mIdx) => (
                                  <li key={m.id}>
                                    {mIdx + 1}. {m.medicine_name_snapshot}{" "}
                                    <span className="text-muted-foreground">
                                      {[m.form_snapshot, m.strength_snapshot].filter(Boolean).join(" ")} · Qty {m.quantity}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))}

                          {(linkedLabOrders.length > 0 || linkedReports.length > 0) && (
                            <div className="rounded-md border border-border bg-card p-2.5 space-y-1">
                              <p className="font-medium text-foreground">Lab Tests &amp; Reports</p>
                              {linkedLabOrders.map((lo) => (
                                <p key={lo.id} className="text-muted-foreground">
                                  {lo.lab_order_items.map((i) => i.test_name_snapshot).join(", ")} ({lo.status})
                                </p>
                              ))}
                              {linkedReports.map((rep) => (
                                <div key={rep.id} className="flex items-center justify-between gap-2 pt-0.5">
                                  <span className="font-medium text-brand-teal">{rep.title}</span>
                                  <Link
                                    href={`/print/report/${rep.id}`}
                                    className="font-medium text-brand-teal hover:underline"
                                  >
                                    View Report →
                                  </Link>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            <Button asChild size="sm" variant="outline" className="h-7 px-2.5 text-xs">
                              <Link href={`/print/op-sheet/${pv.id}`}>
                                <Printer className="h-3 w-3" /> OP Sheet
                              </Link>
                            </Button>
                            {canWriteNewRx && (
                              <Button asChild size="sm" className="h-7 px-2.5 text-xs">
                                <Link href={`/doctor/consult/${pv.id}`}>Write Rx</Link>
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Earlier Pharmacy Dispenses not attached to a visit_id */}
              {unlinkedSales.length > 0 && (
                <div className="border-t border-border p-3.5 space-y-2">
                  <p className="text-xs font-semibold text-foreground">
                    Earlier / Direct Pharmacy Medicines ({unlinkedSales.length})
                  </p>
                  {unlinkedSales.map((s) => (
                    <div key={s.id} className="rounded-lg border border-border p-3 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono font-semibold text-brand-teal">
                            {s.sale_number}
                          </span>
                          <span className="ml-2 text-muted-foreground">
                            {formatDateTime(s.created_at)}
                          </span>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => copyPharmacySaleMeds(s.sale_number, s.pharmacy_sale_items)}
                          className="h-6 px-2 text-[11px]"
                        >
                          <Copy className="h-3 w-3" /> Repeat
                        </Button>
                      </div>
                      <ul className="space-y-0.5 text-foreground">
                        {s.pharmacy_sale_items.map((m, idx) => (
                          <li key={m.id}>
                            {idx + 1}. {m.medicine_name_snapshot}{" "}
                            <span className="text-muted-foreground">
                              {[m.form_snapshot, m.strength_snapshot].filter(Boolean).join(" ")} · Qty {m.quantity}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. ALL LAB REPORTS + ORDER TESTS */}
          <Card>
            <CardHeader className="pb-2.5 border-b border-border flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-brand-orange" />
                Lab Reports &amp; Orders ({labReports.length})
              </CardTitle>
              <Button
                type="button"
                size="sm"
                variant={orderLabOpen ? "default" : "outline"}
                onClick={() => setOrderLabOpen((v) => !v)}
                className="h-7 px-2.5 text-xs"
              >
                <Plus className="h-3 w-3" />
                {orderLabOpen ? "Hide Test Picker" : "Order Tests"}
              </Button>
            </CardHeader>
            <CardContent className="p-3.5 space-y-3">
              {orderLabOpen && (
                <div className="rounded-lg border border-brand-teal/25 bg-brand-teal-soft/15 p-3 space-y-2.5">
                  <p className="text-xs font-semibold text-foreground">
                    Advise / Order New Lab Tests
                  </p>
                  <Input
                    value={labSearch}
                    onChange={(e) => setLabSearch(e.target.value)}
                    placeholder="Search test code or name (CBC, CUE, FBS, LFT)..."
                    className="h-8 text-xs bg-card"
                  />
                  <div className="max-h-36 overflow-y-auto flex flex-wrap gap-1.5">
                    {filteredTests.map((t) => {
                      const selected = selectedTestIds.includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            setSelectedTestIds((prev) =>
                              selected ? prev.filter((x) => x !== t.id) : [...prev, t.id]
                            )
                          }
                          className={cn(
                            "rounded-md border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors",
                            selected
                              ? "bg-brand-teal text-white border-brand-teal"
                              : "bg-card text-foreground border-border hover:bg-muted"
                          )}
                        >
                          {t.short_code} · {t.full_name}
                        </button>
                      );
                    })}
                  </div>
                  {selectedTestIds.length > 0 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={sendingLabs}
                      onClick={handleRequestLabTests}
                      className="w-full"
                    >
                      {sendingLabs ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      Send {selectedTestIds.length} Test Order to OP &amp; Lab
                    </Button>
                  )}
                </div>
              )}

              {labReports.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No lab reports uploaded yet for this patient.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {labReports.map((r) => {
                    const parsedRows = parseStructuredLabResults(r.structured_results);
                    return (
                      <div
                        key={r.id}
                        className={cn(
                          "rounded-lg border p-3 space-y-2 text-xs",
                          r.is_critical
                            ? "border-brand-orange/50 bg-brand-orange-soft/25"
                            : "border-border bg-card"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground">{r.title}</p>
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {formatDateTime(r.report_date)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {r.is_critical && (
                              <Badge variant="orange" className="text-xs">Critical</Badge>
                            )}
                            <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                              <Link href={`/print/report/${r.id}`}>
                                <Printer className="h-3 w-3" /> Report PDF
                              </Link>
                            </Button>
                          </div>
                        </div>
                        {parsedRows.length > 0 && (
                          <div className="space-y-1 rounded border border-border/70 bg-muted/20 p-2">
                            {parsedRows.map((row, i) => (
                              <div key={i} className="flex items-center justify-between gap-2 text-xs">
                                <span className="text-foreground">{row.parameter}</span>
                                <span
                                  className={cn(
                                    "font-mono tabular-nums",
                                    row.flag === "critical"
                                      ? "font-bold text-destructive"
                                      : row.flag !== "normal"
                                        ? "font-semibold text-brand-orange"
                                        : "font-medium text-foreground"
                                  )}
                                >
                                  {row.value} {row.unit}{" "}
                                  {row.flag !== "normal" ? `[${row.flag.toUpperCase()}]` : ""}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                        {r.clinical_summary && (
                          <p className="text-xs text-brand-teal font-medium">
                            {r.clinical_summary}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {labOrders.length > 0 && (
                <div className="pt-2 border-t border-border space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Lab Orders ({labOrders.length})
                  </p>
                  {labOrders.map((lo) => (
                    <div key={lo.id} className="rounded border border-border/70 p-2.5 space-y-1.5 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono font-semibold">
                          {lo.order_number} · {formatDate(lo.created_at)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <LabStatusBadge status={lo.status} />
                          <PaymentStatusBadge status={lo.payment_status} />
                        </div>
                      </div>
                      <p className="text-muted-foreground">
                        {lo.lab_order_items
                          .map((it) => `${it.test_code_snapshot} — ${it.test_name_snapshot}`)
                          .join(", ")}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 3. VITALS, ALLERGIES & IP ADMISSIONS */}
          <Card>
            <CardHeader className="pb-2.5 border-b border-border flex flex-row items-center justify-between space-y-0">
              <CardTitle className="text-sm">Vitals &amp; Allergies</CardTitle>
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={() => setAllergyOpen(true)} className="h-7 px-2 text-xs">
                  <Plus className="h-3 w-3" /> Allergy
                </Button>
                <Button size="sm" variant="outline" onClick={() => setVitalsOpen(true)} className="h-7 px-2 text-xs">
                  <Plus className="h-3 w-3" /> Vitals
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-3.5 space-y-3 text-xs">
              {allergies.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-semibold text-foreground">Allergies</p>
                  {allergies.map((a) => (
                    <div key={a.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
                      <div>
                        <p className="font-semibold text-foreground">
                          {a.allergen}{" "}
                          <Badge variant={a.is_active ? "orange" : "outline"} className="ml-1 text-xs">
                            {a.is_active ? a.severity : "Resolved"}
                          </Badge>
                        </p>
                        {a.reaction && <p className="text-muted-foreground">{a.reaction}</p>}
                      </div>
                      <Button size="sm" variant="ghost" onClick={() => handleToggleAllergy(a)} className="h-7 text-xs">
                        {a.is_active ? "Resolve" : "Reactivate"}
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              {vitals.length === 0 ? (
                <p className="text-muted-foreground">No vitals recorded yet.</p>
              ) : (
                <div className="space-y-1.5">
                  <p className="font-semibold text-foreground">Recent Vitals ({vitals.length})</p>
                  {vitals.map((v) => {
                    const bmi = calcBmi(v.weight_kg, v.height_cm);
                    return (
                      <div key={v.id} className="rounded-md border border-border bg-muted/20 p-2.5 space-y-1 tabular-nums">
                        <p className="text-muted-foreground">{formatDateTime(v.recorded_at)}</p>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                          <span>BP: <strong>{v.bp_systolic ?? "—"}/{v.bp_diastolic ?? "—"}</strong></span>
                          <span>Pulse: <strong>{v.pulse ?? "—"}</strong></span>
                          <span>Temp: <strong>{v.temperature ?? "—"}°F</strong></span>
                          <span>SpO2: <strong>{v.spo2 ?? "—"}%</strong></span>
                          <span>Sugar: <strong>{v.blood_sugar ?? "—"}</strong></span>
                          {bmi && <span>BMI: <strong>{bmi}</strong></span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {ipAdmissions.length > 0 && (
                <div className="pt-2 border-t border-border space-y-2">
                  <p className="font-semibold text-foreground">IP Admissions ({ipAdmissions.length})</p>
                  {ipAdmissions.map((adm) => {
                    const ds = Array.isArray(adm.discharge_summaries)
                      ? adm.discharge_summaries[0]
                      : adm.discharge_summaries;
                    return (
                      <div key={adm.id} className="rounded-lg border border-border p-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-foreground">{adm.ward_room} · {adm.bed_no}</span>
                          <Badge variant={adm.status === "admitted" ? "orange" : "default"} className="text-xs capitalize">
                            {adm.status}
                          </Badge>
                        </div>
                        <p className="text-muted-foreground">
                          Admitted {formatDate(adm.admitted_at)} · {ds?.final_diagnosis || adm.diagnosis || "Observation"}
                        </p>
                        <Button asChild size="sm" variant="outline" className="h-7 px-2 text-xs">
                          <Link href={`/print/discharge/${adm.id}`}>Discharge PDF</Link>
                        </Button>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Custom Drug Modal */}
      <Dialog open={customMedOpen} onOpenChange={setCustomMedOpen}>
        <DialogContent className="sm:max-w-md" onClose={() => setCustomMedOpen(false)}>
          <DialogHeader>
            <DialogTitle>Add Custom / External Medicine</DialogTitle>
            <DialogDescription>
              Use this when prescribing an item outside Pharmacy stock.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddCustomMedicine} className="space-y-3">
            <div className="space-y-1">
              <Label>Medicine Name *</Label>
              <Input value={customMedName} onChange={(e) => setCustomMedName(e.target.value)} placeholder="e.g. Tab. Telma 40" required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Form</Label>
                <Select value={customMedForm} onChange={(e) => setCustomMedForm(e.target.value)}>
                  <option value="TAB">TAB</option>
                  <option value="CAP">CAP</option>
                  <option value="SYR">SYR</option>
                  <option value="INJ">INJ</option>
                  <option value="DROP">DROP</option>
                  <option value="CREAM">CREAM</option>
                  <option value="OINT">OINT</option>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Strength</Label>
                <Input value={customMedStrength} onChange={(e) => setCustomMedStrength(e.target.value)} placeholder="e.g. 40 mg" />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCustomMedOpen(false)}>Cancel</Button>
              <Button type="submit">Add to Rx</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Record Vitals Modal */}
      <Dialog open={vitalsOpen} onOpenChange={setVitalsOpen}>
        <DialogContent className="sm:max-w-md" onClose={() => setVitalsOpen(false)}>
          <DialogHeader>
            <DialogTitle>Record Patient Vitals</DialogTitle>
            <DialogDescription>#{patient.ref_no} · {patient.name}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveVitals} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>BP Systolic</Label><Input type="number" value={vBpSys} onChange={(e) => setVBpSys(e.target.value)} placeholder="120" /></div>
              <div className="space-y-1"><Label>BP Diastolic</Label><Input type="number" value={vBpDia} onChange={(e) => setVBpDia(e.target.value)} placeholder="80" /></div>
              <div className="space-y-1"><Label>Pulse (/min)</Label><Input type="number" value={vPulse} onChange={(e) => setVPulse(e.target.value)} placeholder="76" /></div>
              <div className="space-y-1"><Label>Temp (°F)</Label><Input type="number" step="0.1" value={vTemp} onChange={(e) => setVTemp(e.target.value)} placeholder="98.6" /></div>
              <div className="space-y-1"><Label>SpO2 (%)</Label><Input type="number" value={vSpo2} onChange={(e) => setVSpo2(e.target.value)} placeholder="98" /></div>
              <div className="space-y-1"><Label>Weight (kg)</Label><Input type="number" step="0.1" value={vWeight} onChange={(e) => setVWeight(e.target.value)} placeholder="68" /></div>
            </div>
            <div className="space-y-1"><Label>Blood Sugar (mg/dL)</Label><Input type="number" value={vSugar} onChange={(e) => setVSugar(e.target.value)} placeholder="110" /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setVitalsOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingVitals}>
                {savingVitals && <Loader2 className="h-4 w-4 animate-spin" />} Save Vitals
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Allergy Modal */}
      <Dialog open={allergyOpen} onOpenChange={setAllergyOpen}>
        <DialogContent className="sm:max-w-md" onClose={() => setAllergyOpen(false)}>
          <DialogHeader>
            <DialogTitle>Flag Patient Allergy</DialogTitle>
            <DialogDescription>Displayed prominently on Consultation, OP Sheet &amp; Pharmacy Dispense.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveAllergy} className="space-y-3">
            <div className="space-y-1"><Label>Allergen *</Label><Input value={allergyName} onChange={(e) => setAllergyName(e.target.value)} placeholder="e.g. Penicillin / Sulfa drugs" required /></div>
            <div className="space-y-1">
              <Label>Severity</Label>
              <Select value={allergySeverity} onChange={(e) => setAllergySeverity(e.target.value as "mild" | "moderate" | "severe")}>
                <option value="mild">Mild</option>
                <option value="moderate">Moderate</option>
                <option value="severe">Severe / Anaphylaxis</option>
              </Select>
            </div>
            <div className="space-y-1"><Label>Reaction Notes</Label><Input value={allergyReaction} onChange={(e) => setAllergyReaction(e.target.value)} placeholder="Rash, bronchospasm..." /></div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAllergyOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={savingAllergy}>
                {savingAllergy && <Loader2 className="h-4 w-4 animate-spin" />} Flag Allergy
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
