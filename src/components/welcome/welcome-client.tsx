"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FlaskConical,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Pill,
  Quote,
  Search,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PublicChrome } from "@/components/public-chrome";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, formatINR, getISTDateStr } from "@/lib/utils";
import type { PublicDoctor, PublicShowcaseData } from "@/components/welcome/types";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIME_SLOTS = [
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "17:30",
  "18:00",
  "18:30",
  "19:00",
];

const TESTIMONIALS = [
  {
    id: "t1",
    dept: "OP & General Medicine",
    quote:
      "My father's 6-digit reference number brought up every previous receipt and lab report in seconds. Registration and consultation took under 10 minutes.",
    author: "Ramesh K.",
    role: "Outpatient Family · Ref #000104",
    initials: "RK",
    rating: 5,
  },
  {
    id: "t2",
    dept: "Diagnostics & Lab",
    quote:
      "Sample collection was smooth and our blood & urine reports synced directly back to the reception desk for crystal-clear A4 printing without extra waiting.",
    author: "Lakshmi N.",
    role: "Diagnostic Visit · Kukatpally",
    initials: "LN",
    rating: 5,
  },
  {
    id: "t3",
    dept: "Pediatrics & Pharmacy",
    quote:
      "Dr. Rajeshwari patiently explained everything, and the in-house pharmacy immediately flagged my child's drug allergy before dispensing.",
    author: "Swapna M.",
    role: "Pediatrics Care · Hyderabad",
    initials: "SM",
    rating: 5,
  },
  {
    id: "t4",
    dept: "Cardiology Clinic",
    quote:
      "Transparent fixed consultation fees, punctual morning MR Numbers, and clean digital billing made our cardiac follow-up completely stress-free.",
    author: "Venkateswara R.",
    role: "Cardiology Patient",
    initials: "VR",
    rating: 5,
  },
  {
    id: "t5",
    dept: "General Surgery",
    quote:
      "From pre-op lab panels to post-op pharmacy refills, every department worked off the same file without repeating paperwork.",
    author: "Anitha P.",
    role: "Surgical Follow-up",
    initials: "AP",
    rating: 5,
  },
  {
    id: "t6",
    dept: "24/7 Reception Support",
    quote:
      "Booked an early morning slot online and received our MR Number right at the counter. Spotless wards and very courteous clinical staff.",
    author: "Srinivas G.",
    role: "Family Care Visitor",
    initials: "SG",
    rating: 5,
  },
];

function getDoctorImage(doc: PublicDoctor): string {
  const name = doc.name.toLowerCase();
  const spec = (doc.specialization + " " + (doc.department_name ?? "")).toLowerCase();
  if (name.includes("krishna")) return "/images/landing/doctor-krishna.jpg";
  if (name.includes("kavitha")) return "/images/landing/doctor-kavitha.jpg";
  if (name.includes("rajeshwari")) return "/images/landing/doctor-rajeshwari.jpg";
  if (name.includes("suresh")) return "/images/landing/doctor-suresh.jpg";
  if (spec.includes("pediatr") || spec.includes("gyne")) return "/images/landing/doctor-rajeshwari.jpg";
  if (spec.includes("cardio")) return "/images/landing/doctor-suresh.jpg";
  if (spec.includes("surg")) return "/images/landing/doctor-kavitha.jpg";
  return "/images/landing/doctor-krishna.jpg";
}

function summarizeSchedule(doc: PublicDoctor): string {
  if (!doc.schedules || doc.schedules.length === 0) {
    return "Mon–Sat · 09:30 – 13:30";
  }
  const days = doc.schedules.map((s) => DAY_NAMES[s.day_of_week] ?? "").filter(Boolean);
  const first = doc.schedules[0];
  const dayRange =
    days.length >= 2 ? `${days[0]}–${days[days.length - 1]}` : days[0] || "Mon–Sat";
  return `${dayRange} · ${first.start_time} – ${first.end_time}`;
}

export function WelcomeClient({ data }: { data: PublicShowcaseData }) {
  const { hospital, departments, doctors, stats } = data;

  // Doctor filtering + pagination
  const [selectedDept, setSelectedDept] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [doctorPage, setDoctorPage] = React.useState(1);
  const PAGE_SIZE = 6;

  // Modals
  const [detailDoctor, setDetailDoctor] = React.useState<PublicDoctor | null>(null);
  const [bookingOpen, setBookingOpen] = React.useState(false);
  const [bookingDoctorId, setBookingDoctorId] = React.useState<string>(doctors[0]?.id ?? "");
  const [apptName, setApptName] = React.useState("");
  const [apptPhone, setApptPhone] = React.useState("");
  const [apptDate, setApptDate] = React.useState(() => getISTDateStr());
  const [apptTime, setApptTime] = React.useState("10:00");
  const [apptReason, setApptReason] = React.useState("");
  const [bookingSaving, setBookingSaving] = React.useState(false);
  const [bookingError, setBookingError] = React.useState<string | null>(null);
  const [bookingConfirmed, setBookingConfirmed] = React.useState<{
    doctor_name: string;
    department_name: string;
    consultation_fee: number;
    scheduled_date: string;
    scheduled_time: string;
  } | null>(null);

  // Interactive phone preview state
  const [previewDayIdx, setPreviewDayIdx] = React.useState(1);
  const previewDoctor = doctors[0] ?? null;

  // Testimonial carousel page
  const [testimonialSlide, setTestimonialSlide] = React.useState(0);

  // Contact inquiry form state
  const [firstName, setFirstName] = React.useState("");
  const [lastName, setLastName] = React.useState("");
  const [serviceChoice, setServiceChoice] = React.useState(
    departments[0]?.name ?? "General Consultation"
  );
  const [contactInput, setContactInput] = React.useState("");
  const [inquiryMessage, setInquiryMessage] = React.useState("");
  const [consentChecked, setConsentChecked] = React.useState(true);
  const [inquirySending, setInquirySending] = React.useState(false);
  const [inquiryTicket, setInquiryTicket] = React.useState<string | null>(null);

  // Departments that have doctors (plus clinical categories)
  const categoryOptions = React.useMemo(() => {
    const names = new Set<string>();
    doctors.forEach((d) => {
      if (d.department_name) names.add(d.department_name);
    });
    departments.forEach((dept) => names.add(dept.name));
    return Array.from(names);
  }, [doctors, departments]);

  const filteredDoctors = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      const deptMatch =
        selectedDept === "all" ||
        (doc.department_name ?? "").toLowerCase() === selectedDept.toLowerCase();
      if (!deptMatch) return false;
      if (!q) return true;
      return (
        doc.name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        doc.qualifications.toLowerCase().includes(q) ||
        (doc.department_name ?? "").toLowerCase().includes(q)
      );
    });
  }, [doctors, selectedDept, searchQuery]);

  const totalDoctorPages = Math.max(1, Math.ceil(filteredDoctors.length / PAGE_SIZE));
  const safePage = Math.min(doctorPage, totalDoctorPages);
  const visibleDoctors = filteredDoctors.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const openBookModal = React.useCallback(
    (doctor?: PublicDoctor) => {
      setBookingConfirmed(null);
      setBookingError(null);
      setBookingDoctorId(doctor?.id ?? doctors[0]?.id ?? "");
      setBookingOpen(true);
    },
    [doctors]
  );

  const selectedBookingDoctor = React.useMemo(
    () => doctors.find((d) => d.id === bookingDoctorId) ?? doctors[0] ?? null,
    [doctors, bookingDoctorId]
  );

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (bookingSaving) return;
    setBookingError(null);

    if (!bookingDoctorId) {
      setBookingError("Please choose a doctor.");
      return;
    }

    setBookingSaving(true);
    try {
      const res = await fetch("/api/public/appointment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          doctorId: bookingDoctorId,
          patientName: apptName,
          phone: apptPhone,
          scheduledDate: apptDate,
          scheduledTime: apptTime,
          reason: apptReason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBookingError(json.error || "Could not schedule appointment.");
        return;
      }
      setBookingConfirmed(json.booking);
      toast.success("Appointment request confirmed!");
      setApptReason("");
    } catch {
      setBookingError("Network error while scheduling. Please try again or call reception.");
    } finally {
      setBookingSaving(false);
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inquirySending) return;
    setInquirySending(true);
    try {
      const res = await fetch("/api/public/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName,
          lastName,
          contact: contactInput,
          service: serviceChoice,
          message: inquiryMessage,
          consent: consentChecked,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json.error || "Please check your inquiry details.");
        return;
      }
      const ticketNo = json.result?.ticket_number ?? "INQ-RECEIVED";
      setInquiryTicket(ticketNo);
      toast.success(`Inquiry ${ticketNo} sent to reception!`);
      setFirstName("");
      setLastName("");
      setContactInput("");
      setInquiryMessage("");
    } catch {
      toast.error("Network error sending inquiry. Please call reception directly.");
    } finally {
      setInquirySending(false);
    }
  };

  const maxSlides = Math.ceil(TESTIMONIALS.length / 3);
  const visibleTestimonials = TESTIMONIALS.slice(
    testimonialSlide * 3,
    testimonialSlide * 3 + 3
  );

  return (
    <PublicChrome onBookClick={() => openBookModal()}>
      {/* ================================================================
          SECTION 1: HERO BANNER CARD (Reference-matched rounded sky frame)
      ================================================================ */}
      <section className="mx-auto max-w-6xl px-4 pt-5 pb-8 sm:px-6 sm:pt-7">
        <div
          id="book"
          className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-b from-[#d8edf2] via-[#c7e3ec] to-[#98c2cf] dark:from-[#132c2f] dark:via-[#17363a] dark:to-[#0f2426] min-h-[340px] sm:min-h-[430px] lg:min-h-[480px] flex flex-col justify-between shadow-sm"
        >
          {/* Giant Background Display Wordmark (behind portrait, just like reference) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-5 sm:top-6 flex justify-center px-3 select-none"
          >
            <span className="text-center font-bold uppercase tracking-tight text-white/90 dark:text-white/25 text-[clamp(2.65rem,9.2vw,7.4rem)] leading-[0.9]">
              SWETHA CARE
            </span>
          </div>

          {/* Crisp Studio Team Photography */}
          <img
            src="/images/landing/hero-team.jpg"
            alt="Swetha Hospitals Medical Team"
            className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto h-[84%] sm:h-[90%] w-full object-cover object-top select-none"
          />

          {/* Contrast Gradient Scrim at Bottom Edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0d2d2e]/85 via-[#0f3636]/40 to-transparent"
          />

          {/* Top subtle badge */}
          <div className="relative z-10 flex items-center justify-between p-4 sm:p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-card/85 px-3 py-1 text-[11px] font-semibold text-brand-teal backdrop-blur-sm border border-white/60 dark:border-border">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />
              OP · LAB · PHARMACY · 24/7 CARE
            </span>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/85 dark:bg-card/85 px-3 py-1 text-[11px] font-medium text-foreground hover:bg-white transition-colors backdrop-blur-sm border border-white/60 dark:border-border"
            >
              Staff Desk Login
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          {/* Bottom-left Headline & Bottom-right Pill CTA */}
          <div className="relative z-10 flex flex-col gap-4 p-5 sm:flex-row sm:items-end sm:justify-between sm:p-8">
            <div className="max-w-md space-y-1">
              <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.12] drop-shadow-xs">
                Trusted Medical
                <br />
                Experts Team
              </h1>
              <p className="text-xs sm:text-sm text-white/90">
                {hospital.hospital_name || "Swetha Hospitals"} ·{" "}
                {hospital.tagline || "A Better Place To Get Better"}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                size="lg"
                onClick={() => openBookModal()}
                className="rounded-full bg-white text-brand-teal hover:bg-white/95 shadow-md px-6 font-semibold"
              >
                Schedule Visit
                <Calendar className="h-4 w-4 text-brand-orange" />
              </Button>
              <Button
                asChild
                variant="orange"
                size="lg"
                className="rounded-full px-5 shadow-md sm:hidden"
              >
                <a href={`tel:${hospital.phone || "+919000000000"}`}>
                  <Phone className="h-4 w-4" />
                  Call Desk
                </a>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 2: YOUR TRUSTED MEDICAL TEAM (Live Doctors Directory)
      ================================================================ */}
      <section id="doctors" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-2xl text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink">
            Your Trusted Medical Team
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            Dedicated specialists delivering personalized, transparent outpatient care under a single 6-digit reference number.
          </p>
        </div>

        {/* Category Filter Pills + Live Search */}
        <div className="mt-8 space-y-2.5">
          <p className="text-xs font-medium text-muted-foreground">Doctors Category:</p>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setSelectedDept("all");
                  setDoctorPage(1);
                }}
                className={cn(
                  "shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer border",
                  selectedDept === "all"
                    ? "bg-brand-teal text-white border-brand-teal shadow-xs"
                    : "bg-card text-foreground border-border hover:bg-muted"
                )}
              >
                All Doctors
              </button>
              {categoryOptions.map((dept) => {
                const active = selectedDept === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => {
                      setSelectedDept(dept);
                      setDoctorPage(1);
                    }}
                    className={cn(
                      "shrink-0 rounded-full px-4 py-2 text-xs font-medium transition-colors cursor-pointer border",
                      active
                        ? "bg-brand-teal text-white border-brand-teal shadow-xs"
                        : "bg-card text-foreground border-border hover:bg-muted"
                    )}
                  >
                    {dept}
                  </button>
                );
              })}
            </div>

            <div className="relative w-full lg:w-72 shrink-0">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDoctorPage(1);
                }}
                placeholder="Search Doctors..."
                aria-label="Search doctors"
                className="h-10 rounded-full pl-9 pr-8 bg-card"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setDoctorPage(1);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 3-Column Doctor Grid */}
        {visibleDoctors.length === 0 ? (
          <Card className="mt-8 rounded-2xl">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center gap-3">
              <Stethoscope className="h-9 w-9 text-brand-teal/60" />
              <p className="text-sm font-medium text-foreground">
                No doctors matched your selected category or search.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="rounded-full"
                onClick={() => {
                  setSelectedDept("all");
                  setSearchQuery("");
                }}
              >
                Show All Doctors
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleDoctors.map((doc) => (
              <Card
                key={doc.id}
                className="group rounded-2xl border border-border bg-card shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md flex flex-col"
              >
                <CardContent className="p-5 flex-1 flex flex-col">
                  {/* Top Header Row: Name + Fee Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-foreground truncate">
                        {doc.name}
                      </h3>
                      <p className="text-xs text-muted-foreground truncate">
                        {doc.specialization}
                        {doc.department_name ? ` · ${doc.department_name}` : ""}
                      </p>
                    </div>
                    <Badge
                      variant="outline"
                      className="shrink-0 rounded-full bg-brand-orange-soft border-brand-orange/25 text-brand-orange font-semibold tabular-nums gap-1 px-2.5 py-0.5"
                    >
                      <Star className="h-3 w-3 fill-brand-orange text-brand-orange" />
                      {formatINR(doc.consultation_fee)}
                    </Badge>
                  </div>

                  {/* Studio Doctor Portrait Frame */}
                  <div className="mt-3.5 relative overflow-hidden rounded-xl bg-gradient-to-b from-[#eaf4f6] to-[#d6eaee] dark:from-[#162727] dark:to-[#0f1d1d] aspect-[4/3]">
                    <img
                      src={getDoctorImage(doc)}
                      alt={doc.name}
                      className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>

                  {/* Bio / Qualifications & OP Hours */}
                  <div className="mt-3.5 flex-1 space-y-1.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Qualifications &amp; OP Schedule
                    </p>
                    <p className="text-xs text-brand-graphite leading-relaxed line-clamp-2">
                      {doc.qualifications || doc.specialization} — Consulting in{" "}
                      {doc.department_name || "Outpatient Care"} ({doc.max_daily_tokens} daily tokens).
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-brand-teal pt-0.5">
                      <Clock className="h-3 w-3 shrink-0" />
                      {summarizeSchedule(doc)}
                    </p>
                  </div>

                  {/* Action Buttons */}
                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-full text-xs font-medium"
                      onClick={() => setDetailDoctor(doc)}
                    >
                      View Details
                    </Button>
                    <Button
                      type="button"
                      className="rounded-full text-xs font-medium"
                      onClick={() => openBookModal(doc)}
                    >
                      Book Appointment
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Pagination Controls */}
        {filteredDoctors.length > 0 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setDoctorPage((p) => Math.max(1, p - 1))}
              aria-label="Previous doctor page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground disabled:opacity-40 hover:bg-muted cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalDoctorPages }, (_, idx) => idx + 1).map((pg) => (
              <button
                key={pg}
                type="button"
                onClick={() => setDoctorPage(pg)}
                className={cn(
                  "inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold transition-colors cursor-pointer",
                  pg === safePage
                    ? "bg-brand-teal text-white shadow-xs"
                    : "border border-border bg-card text-muted-foreground hover:bg-muted"
                )}
              >
                {pg}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalDoctorPages}
              onClick={() => setDoctorPage((p) => Math.min(totalDoctorPages, p + 1))}
              aria-label="Next doctor page"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-foreground disabled:opacity-40 hover:bg-muted cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </section>

      {/* ================================================================
          SECTION 3: KEY FEATURES & MOBILE PREVIEW SHOWCASE
      ================================================================ */}
      <section
        id="features"
        className="border-y border-border/70 bg-gradient-to-b from-[#eff6f7] via-[#dcebeb] to-[#f4f9f9] dark:from-[#0f1a1a] dark:via-[#142525] dark:to-[#0d1414]"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            {/* Left Intro + Floating Feature Callouts */}
            <div className="space-y-6">
              <div className="space-y-3">
                <Badge className="rounded-full bg-brand-teal-soft text-brand-teal border border-brand-teal/20 px-3 py-1">
                  Connected Care Platform
                </Badge>
                <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight text-brand-ink leading-tight">
                  Key Features That Make Our Hospital Stand Out
                </h2>
                <p className="text-xs sm:text-sm text-brand-graphite leading-relaxed">
                  Built on real-time Supabase &amp; Next.js workflows — connecting OP reception, diagnostics, pharmacy, and inpatient wards effortlessly.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/70 dark:border-border bg-white/80 dark:bg-card/85 p-4 backdrop-blur-sm shadow-xs">
                  <p className="text-xs font-semibold text-brand-teal">
                    Unified 6-Digit Ref No
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Every patient gets a permanent ID linking OP sheets, lab reports, and pharmacy bills across years.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/70 dark:border-border bg-white/80 dark:bg-card/85 p-4 backdrop-blur-sm shadow-xs">
                  <p className="text-xs font-semibold text-brand-orange">
                    Live Dept Synchronization
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                    Tests billed at OP appear instantly in Lab; verified PDFs/photos return immediately to OP for print.
                  </p>
                </div>
              </div>
            </div>

            {/* Center Interactive Mobile Phone Mockup (exact screenshot inspiration) */}
            <div className="flex justify-center">
              <div className="relative w-full max-w-[300px] rounded-[2.4rem] border-[7px] border-[#102020] bg-card p-4 shadow-2xl">
                {/* Speaker Notch */}
                <div className="mx-auto mb-3 h-4 w-24 rounded-full bg-[#102020]" />

                {/* Screen Content */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                    <span className="text-brand-teal font-semibold">Swetha OP Desk</span>
                    <span className="rounded-full bg-brand-orange-soft px-2 py-0.5 text-[10px] font-semibold text-brand-orange">
                      Live Queue
                    </span>
                  </div>

                  {previewDoctor && (
                    <div className="rounded-2xl border border-border bg-background p-3 flex items-center gap-3">
                      <img
                        src={getDoctorImage(previewDoctor)}
                        alt={previewDoctor.name}
                        className="h-12 w-12 rounded-xl object-cover object-top shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-foreground truncate">
                          {previewDoctor.name}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {previewDoctor.specialization}
                        </p>
                        <p className="text-[11px] font-semibold text-brand-teal tabular-nums mt-0.5">
                          Fee: {formatINR(previewDoctor.consultation_fee)}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Interactive Day Selector Inside Phone Mockup */}
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                      OP Session Days
                    </p>
                    <div className="grid grid-cols-6 gap-1">
                      {["M", "T", "W", "T", "F", "S"].map((d, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setPreviewDayIdx(idx)}
                          className={cn(
                            "rounded-lg py-1.5 text-[11px] font-semibold transition-colors cursor-pointer",
                            previewDayIdx === idx
                              ? "bg-brand-teal text-white"
                              : "bg-muted text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mockup Token Progress */}
                  <div className="rounded-xl bg-brand-teal-soft p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-brand-teal">Morning Session</span>
                      <span className="font-semibold text-brand-ink tabular-nums">
                        09:30 – 13:30
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/80 dark:bg-background">
                      <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-brand-teal to-brand-orange" />
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      Instant 6-digit Ref No &amp; printable A4 OP sheet
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    className="w-full rounded-full"
                    onClick={() => openBookModal(previewDoctor ?? undefined)}
                  >
                    Book OP Slot Now
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Frosted Feature Cards Strip */}
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: SearchCheck,
                title: "Smart Doctor Search",
                desc: "Find consultants by department, live OP timings, qualifications & locked fees.",
              },
              {
                icon: CalendarCheck,
                title: "Instant Appointments",
                desc: "Book OP consultations online in seconds; reception assigns your daily MR Number.",
              },
              {
                icon: FlaskConical,
                title: "24/7 Lab & Diagnostics",
                desc: "Shortcut test codes (CUE, CBC), sample tracking & verified A4 report prints.",
              },
              {
                icon: Pill,
                title: "Safe In-House Pharmacy",
                desc: "Alphabetical drug lookup, allergy safety alerts, expiry guard & GST receipts.",
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="rounded-2xl border border-white/80 dark:border-border bg-white/80 dark:bg-card/85 p-5 backdrop-blur-md shadow-xs space-y-2.5"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-teal-soft text-brand-teal">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-semibold text-foreground">{feat.title}</h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================================================================
          SECTION 4: PATIENT TESTIMONIALS CAROUSEL
      ================================================================ */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-orange">
              Patient Experience
            </p>
            <h2 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight text-brand-ink">
              Trusted by Families Across Every Department
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTestimonialSlide((s) => (s === 0 ? maxSlides - 1 : s - 1))}
              aria-label="Previous testimonials"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card hover:bg-muted cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-xs font-medium text-muted-foreground tabular-nums px-1">
              {testimonialSlide + 1}/{maxSlides}
            </span>
            <button
              type="button"
              onClick={() => setTestimonialSlide((s) => (s + 1) % maxSlides)}
              aria-label="Next testimonials"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card hover:bg-muted cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {visibleTestimonials.map((item) => (
            <Card key={item.id} className="rounded-2xl border border-border bg-card shadow-xs">
              <CardContent className="p-5 flex h-full flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-teal bg-brand-teal-soft px-2.5 py-1 rounded-full">
                      {item.dept}
                    </span>
                    <Quote className="h-4 w-4 text-muted-foreground/50 shrink-0" />
                  </div>
                  <p className="text-xs sm:text-[13px] text-foreground leading-relaxed">
                    &ldquo;{item.quote}&rdquo;
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-teal text-white text-xs font-semibold">
                      {item.initials}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {item.author}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">{item.role}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: item.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-3 w-3 fill-brand-orange text-brand-orange"
                      />
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ================================================================
          SECTION 5: CLINICAL FACILITIES COLLAGE SHOWCASE
      ================================================================ */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto max-w-2xl text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-brand-ink">
            {stats.department_count} Clinical Departments, {stats.lab_test_count}+ Diagnostic Tests &amp; {stats.bed_count} IP Beds
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Connected OP Reception, Automated Diagnostics, Pharmacy, and Inpatient Wards under one hospital campus.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 items-center">
          {[
            {
              img: "/images/landing/facility-reception.jpg",
              label: "OP Reception Desk",
              sub: "6-Digit Ref No & MR Numbers",
              rounded: "rounded-3xl",
            },
            {
              img: "/images/landing/facility-lab.jpg",
              label: "Diagnostic Laboratory",
              sub: `${stats.lab_test_count}+ Verified Tests`,
              rounded: "rounded-full aspect-square",
            },
            {
              img: "/images/landing/hero-team.jpg",
              label: "Specialist Consultants",
              sub: `${stats.doctor_count} Active Doctors`,
              rounded: "rounded-3xl",
            },
            {
              img: "/images/landing/facility-diagnostics.jpg",
              label: "Automated Analyzers",
              sub: "Fast Report Upload",
              rounded: "rounded-full aspect-square",
            },
            {
              img: "/images/landing/doctor-rajeshwari.jpg",
              label: "Family & Child Care",
              sub: "Dedicated Pediatrics",
              rounded: "rounded-3xl col-span-2 sm:col-span-1",
            },
          ].map((tile) => (
            <div
              key={tile.label}
              className={cn(
                "group relative overflow-hidden border border-border bg-card shadow-xs aspect-[4/3]",
                tile.rounded
              )}
            >
              <img
                src={tile.img}
                alt={tile.label}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#081d1d]/80 via-transparent to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3 text-center">
                <p className="text-xs font-semibold text-white">{tile.label}</p>
                <p className="text-[10px] text-white/80">{tile.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================
          SECTION 6: CONTACT US (Giant Headline + Live Inquiry Form)
      ================================================================ */}
      <section
        id="contact"
        className="border-t border-border bg-card/60"
      >
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:py-16">
          <h2 className="text-4xl sm:text-6xl font-semibold tracking-tight text-brand-ink">
            Contact US
          </h2>

          <div className="mt-10 grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
            {/* Left Address & Hours from hospital_settings */}
            <div className="space-y-6 text-sm text-brand-graphite">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-teal">
                  <MapPin className="h-3.5 w-3.5" />
                  Hospital Campus
                </p>
                <p className="font-medium text-foreground">
                  {hospital.hospital_name || "Swetha Hospitals"}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {hospital.address_line_1 || "Plot 42, Main Road, Near Bus Stand"}
                </p>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {hospital.address_line_2 || "Kukatpally, Hyderabad — PIN 500072"}
                </p>
              </div>

              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-orange">
                  <Clock className="h-3.5 w-3.5" />
                  OP &amp; Reception Hours
                </p>
                <p className="text-xs sm:text-sm text-foreground">
                  Monday – Saturday · 09:30 AM – 01:30 PM &amp; 05:30 PM – 08:30 PM
                </p>
                <p className="text-xs text-muted-foreground">
                  Emergency &amp; Diagnostic Support: 24/7 Open
                </p>
              </div>

              <div className="space-y-2 pt-1">
                <a
                  href={`tel:${hospital.phone || "+919000000000"}`}
                  className="flex items-center gap-2 text-sm font-medium text-brand-teal hover:underline"
                >
                  <Phone className="h-4 w-4" />
                  {hospital.phone || "+91 90000 00000"}
                </a>
                <a
                  href={`mailto:${hospital.email || "care@swethahospitals.com"}`}
                  className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-brand-teal"
                >
                  <Mail className="h-4 w-4" />
                  {hospital.email || "care@swethahospitals.com"}
                </a>
              </div>
            </div>

            {/* Right Minimal Inquiry Form */}
            <div>
              {inquiryTicket && (
                <div className="mb-5 flex items-start gap-3 rounded-xl border border-brand-teal/30 bg-brand-teal-soft p-4">
                  <CheckCircle2 className="h-5 w-5 text-brand-teal shrink-0 mt-0.5" />
                  <div className="text-xs sm:text-sm">
                    <p className="font-semibold text-brand-teal">
                      Inquiry Received ({inquiryTicket})
                    </p>
                    <p className="mt-0.5 text-muted-foreground">
                      Our reception desk has been notified and will contact you shortly.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="inq-first">First Name (required)</Label>
                    <Input
                      id="inq-first"
                      required
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      placeholder="First name"
                      className="bg-background"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="inq-last">Last Name</Label>
                    <Input
                      id="inq-last"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      placeholder="Last name"
                      className="bg-background"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inq-service">Department / Service</Label>
                  <Select
                    id="inq-service"
                    value={serviceChoice}
                    onChange={(e) => setServiceChoice(e.target.value)}
                    className="bg-background"
                  >
                    <option value="General Consultation">General Consultation &amp; OP</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.name}
                      </option>
                    ))}
                    <option value="Billing & Insurance">Billing &amp; Receipts</option>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inq-contact">Phone Number or Email (required)</Label>
                  <Input
                    id="inq-contact"
                    required
                    value={contactInput}
                    onChange={(e) => setContactInput(e.target.value)}
                    placeholder="+91 98765 43210 or name@example.com"
                    className="bg-background"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="inq-msg">How can we help?</Label>
                  <Textarea
                    id="inq-msg"
                    required
                    rows={3}
                    value={inquiryMessage}
                    onChange={(e) => setInquiryMessage(e.target.value)}
                    placeholder="Ask about OP timings, lab packages, medicine availability, or callbacks..."
                    className="bg-background"
                  />
                </div>

                <label className="flex items-start gap-2.5 text-xs text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-brand-teal"
                  />
                  <span>
                    I consent to Swetha Hospitals reception contacting me regarding this inquiry.
                  </span>
                </label>

                <Button
                  type="submit"
                  disabled={inquirySending}
                  size="lg"
                  className="rounded-full px-8"
                >
                  {inquirySending ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Submit"
                  )}
                </Button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          DOCTOR DETAILS DIALOG (Bottom-sheet on mobile)
      ================================================================ */}
      <Dialog open={Boolean(detailDoctor)} onOpenChange={(o) => !o && setDetailDoctor(null)}>
        <DialogContent onClose={() => setDetailDoctor(null)} className="sm:max-w-md">
          {detailDoctor && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-3.5 pr-6">
                  <img
                    src={getDoctorImage(detailDoctor)}
                    alt={detailDoctor.name}
                    className="h-16 w-16 rounded-xl object-cover object-top border border-border shrink-0"
                  />
                  <div className="min-w-0">
                    <DialogTitle>{detailDoctor.name}</DialogTitle>
                    <DialogDescription className="mt-0.5">
                      {detailDoctor.specialization}
                      {detailDoctor.department_name ? ` · ${detailDoctor.department_name}` : ""}
                    </DialogDescription>
                    <Badge
                      variant="outline"
                      className="mt-1.5 rounded-full bg-brand-orange-soft text-brand-orange border-brand-orange/25 font-semibold"
                    >
                      Consultation Fee: {formatINR(detailDoctor.consultation_fee)}
                    </Badge>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-2 rounded-xl border border-border bg-background p-3.5 text-xs">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <ShieldCheck className="h-4 w-4 text-brand-teal" />
                  Qualifications &amp; Capacity
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  {detailDoctor.qualifications || detailDoctor.specialization} · Daily OP limit:{" "}
                  <span className="font-medium text-foreground">
                    {detailDoctor.max_daily_tokens} tokens
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-brand-teal" />
                  Weekly OP Timings
                </p>
                <div className="grid grid-cols-2 gap-1.5 text-xs">
                  {(detailDoctor.schedules?.length
                    ? detailDoctor.schedules
                    : [1, 2, 3, 4, 5, 6].map((day) => ({
                        day_of_week: day,
                        start_time: "09:30",
                        end_time: "13:30",
                      }))
                  ).map((sch, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-lg border border-border/70 bg-background px-2.5 py-1.5"
                    >
                      <span className="font-medium text-foreground">
                        {DAY_NAMES[sch.day_of_week] ?? "Day"}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {sch.start_time}–{sch.end_time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setDetailDoctor(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  className="rounded-full"
                  onClick={() => {
                    const chosen = detailDoctor;
                    setDetailDoctor(null);
                    openBookModal(chosen);
                  }}
                >
                  Book Appointment
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ================================================================
          BOOK APPOINTMENT DIALOG (Live Supabase RPC)
      ================================================================ */}
      <Dialog open={bookingOpen} onOpenChange={setBookingOpen}>
        <DialogContent onClose={() => setBookingOpen(false)} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-brand-orange" />
              Book Outpatient Appointment
            </DialogTitle>
            <DialogDescription>
              Reserve your OP visit slot with Swetha Hospitals reception. No advance payment required online.
            </DialogDescription>
          </DialogHeader>

          {bookingConfirmed ? (
            <div className="mt-4 space-y-4">
              <div className="rounded-2xl border border-brand-teal/30 bg-brand-teal-soft p-5 space-y-2.5">
                <div className="flex items-center gap-2 text-brand-teal font-semibold text-sm">
                  <CheckCircle2 className="h-5 w-5" />
                  Appointment Slot Reserved
                </div>
                <div className="grid gap-1.5 text-xs text-foreground">
                  <p>
                    <span className="text-muted-foreground">Consultant:</span>{" "}
                    <strong>{bookingConfirmed.doctor_name}</strong> ({bookingConfirmed.department_name})
                  </p>
                  <p>
                    <span className="text-muted-foreground">Date &amp; Time:</span>{" "}
                    <strong>
                      {bookingConfirmed.scheduled_date} at {bookingConfirmed.scheduled_time}
                    </strong>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Consultation Fee (at desk):</span>{" "}
                    <strong className="text-brand-teal">
                      {formatINR(bookingConfirmed.consultation_fee)}
                    </strong>
                  </p>
                </div>
                <p className="text-[11px] text-muted-foreground pt-1">
                  Please arrive 10 minutes early at the OP desk to receive your MR Number &amp; 6-digit Ref No.
                </p>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  className="rounded-full w-full sm:w-auto"
                  onClick={() => setBookingOpen(false)}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleBookSubmit} className="mt-4 space-y-4">
              {bookingError && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {bookingError}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="bk-doctor">Select Doctor</Label>
                <Select
                  id="bk-doctor"
                  value={bookingDoctorId}
                  onChange={(e) => setBookingDoctorId(e.target.value)}
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} — {d.specialization} ({formatINR(d.consultation_fee)})
                    </option>
                  ))}
                </Select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="bk-name">Patient Full Name</Label>
                  <Input
                    id="bk-name"
                    required
                    value={apptName}
                    onChange={(e) => setApptName(e.target.value)}
                    placeholder="e.g. Ananya Sharma"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-phone">Phone Number</Label>
                  <Input
                    id="bk-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={apptPhone}
                    onChange={(e) => setApptPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="bk-date">Preferred Date</Label>
                  <Input
                    id="bk-date"
                    type="date"
                    required
                    min={getISTDateStr()}
                    value={apptDate}
                    onChange={(e) => setApptDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-time">Preferred Time</Label>
                  <Select
                    id="bk-time"
                    value={apptTime}
                    onChange={(e) => setApptTime(e.target.value)}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bk-reason">Symptoms / Visit Reason (optional)</Label>
                <Input
                  id="bk-reason"
                  value={apptReason}
                  onChange={(e) => setApptReason(e.target.value)}
                  placeholder="e.g. Fever follow-up, general checkup"
                />
              </div>

              {selectedBookingDoctor && (
                <div className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs">
                  <span className="text-muted-foreground">OP Consultation Fee</span>
                  <span className="font-semibold text-brand-teal tabular-nums">
                    {formatINR(selectedBookingDoctor.consultation_fee)} (pay at counter)
                  </span>
                </div>
              )}

              <DialogFooter className="pt-1">
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  onClick={() => setBookingOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={bookingSaving} className="rounded-full px-6">
                  {bookingSaving ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Reserving...
                    </>
                  ) : (
                    "Confirm Appointment"
                  )}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </PublicChrome>
  );
}
