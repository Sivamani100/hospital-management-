import type { LabResultEntry, LabResultFlag } from "@/types/hospital";

export interface LabParamSpec {
  parameter: string;
  unit: string;
  refRangeMale: string;
  refRangeFemale?: string;
  minMale?: number;
  maxMale?: number;
  minFemale?: number;
  maxFemale?: number;
  criticalLow?: number;
  criticalHigh?: number;
  defaultValue?: string;
  placeholder?: string;
  qualitative?: boolean;
  normalKeywords?: string[];
  abnormalKeywords?: string[];
}

export interface LabTestTemplateSpec {
  code: string;
  title: string;
  defaultSummary?: string;
  params: LabParamSpec[];
}

const TEMPLATES: Record<string, LabTestTemplateSpec> = {
  // ── HEMATOLOGY ──────────────────────────────────────────────────────────
  CBC: {
    code: "CBC",
    title: "Complete Blood Count (CBC)",
    params: [
      {
        parameter: "Hemoglobin (Hb)",
        unit: "g/dL",
        refRangeMale: "13.0 - 17.0",
        refRangeFemale: "12.0 - 15.5",
        minMale: 13.0,
        maxMale: 17.0,
        minFemale: 12.0,
        maxFemale: 15.5,
        criticalLow: 7.0,
        criticalHigh: 20.0,
        placeholder: "e.g. 13.6",
      },
      {
        parameter: "Total RBC Count",
        unit: "million/µL",
        refRangeMale: "4.5 - 5.9",
        refRangeFemale: "4.0 - 5.2",
        minMale: 4.5,
        maxMale: 5.9,
        minFemale: 4.0,
        maxFemale: 5.2,
        placeholder: "e.g. 4.8",
      },
      {
        parameter: "Total WBC (TLC)",
        unit: "cells/µL",
        refRangeMale: "4000 - 11000",
        minMale: 4000,
        maxMale: 11000,
        criticalLow: 2000,
        criticalHigh: 30000,
        placeholder: "e.g. 7400",
      },
      {
        parameter: "Platelet Count",
        unit: "lakh/µL",
        refRangeMale: "1.50 - 4.50",
        minMale: 1.5,
        maxMale: 4.5,
        criticalLow: 0.5,
        criticalHigh: 10.0,
        placeholder: "e.g. 2.45",
      },
      {
        parameter: "PCV / Hematocrit",
        unit: "%",
        refRangeMale: "40 - 52",
        refRangeFemale: "36 - 46",
        minMale: 40,
        maxMale: 52,
        minFemale: 36,
        maxFemale: 46,
        placeholder: "e.g. 41.2",
      },
      {
        parameter: "MCV",
        unit: "fL",
        refRangeMale: "80 - 100",
        minMale: 80,
        maxMale: 100,
        placeholder: "e.g. 88",
      },
      {
        parameter: "MCH",
        unit: "pg",
        refRangeMale: "27 - 32",
        minMale: 27,
        maxMale: 32,
        placeholder: "e.g. 29.5",
      },
      {
        parameter: "MCHC",
        unit: "g/dL",
        refRangeMale: "31.5 - 34.5",
        minMale: 31.5,
        maxMale: 34.5,
        placeholder: "e.g. 33.1",
      },
      {
        parameter: "Neutrophils",
        unit: "%",
        refRangeMale: "40 - 75",
        minMale: 40,
        maxMale: 75,
        placeholder: "e.g. 60",
      },
      {
        parameter: "Lymphocytes",
        unit: "%",
        refRangeMale: "20 - 45",
        minMale: 20,
        maxMale: 45,
        placeholder: "e.g. 32",
      },
      {
        parameter: "Monocytes",
        unit: "%",
        refRangeMale: "2 - 10",
        minMale: 2,
        maxMale: 10,
        placeholder: "e.g. 5",
      },
      {
        parameter: "Eosinophils",
        unit: "%",
        refRangeMale: "1 - 6",
        minMale: 1,
        maxMale: 6,
        placeholder: "e.g. 3",
      },
    ],
  },
  CBP: {
    code: "CBP",
    title: "Complete Blood Picture (CBP)",
    params: [
      {
        parameter: "Hemoglobin (Hb)",
        unit: "g/dL",
        refRangeMale: "13.0 - 17.0",
        refRangeFemale: "12.0 - 15.5",
        minMale: 13.0,
        maxMale: 17.0,
        minFemale: 12.0,
        maxFemale: 15.5,
        criticalLow: 7.0,
        placeholder: "e.g. 13.4",
      },
      {
        parameter: "Total RBC Count",
        unit: "million/µL",
        refRangeMale: "4.5 - 5.9",
        refRangeFemale: "4.0 - 5.2",
        minMale: 4.5,
        maxMale: 5.9,
        minFemale: 4.0,
        maxFemale: 5.2,
      },
      {
        parameter: "Total WBC (TLC)",
        unit: "cells/µL",
        refRangeMale: "4000 - 11000",
        minMale: 4000,
        maxMale: 11000,
        criticalLow: 2000,
        criticalHigh: 30000,
      },
      {
        parameter: "Platelet Count",
        unit: "lakh/µL",
        refRangeMale: "1.50 - 4.50",
        minMale: 1.5,
        maxMale: 4.5,
        criticalLow: 0.5,
      },
      {
        parameter: "PCV / Hematocrit",
        unit: "%",
        refRangeMale: "40 - 52",
        refRangeFemale: "36 - 46",
        minMale: 40,
        maxMale: 52,
        minFemale: 36,
        maxFemale: 46,
      },
      {
        parameter: "Neutrophils",
        unit: "%",
        refRangeMale: "40 - 75",
        minMale: 40,
        maxMale: 75,
      },
      {
        parameter: "Lymphocytes",
        unit: "%",
        refRangeMale: "20 - 45",
        minMale: 20,
        maxMale: 45,
      },
      {
        parameter: "Eosinophils",
        unit: "%",
        refRangeMale: "1 - 6",
        minMale: 1,
        maxMale: 6,
      },
      {
        parameter: "Peripheral Smear — RBC Morphology",
        unit: "",
        refRangeMale: "Normocytic Normochromic",
        qualitative: true,
        normalKeywords: ["normocytic", "normochromic", "normal"],
        abnormalKeywords: ["microcytic", "hypochromic", "macrocytic", "anisocytosis", "poikilocytosis", "target"],
        placeholder: "e.g. Normocytic Normochromic",
      },
      {
        parameter: "Peripheral Smear — Parasites / Blast",
        unit: "",
        refRangeMale: "None Seen",
        qualitative: true,
        normalKeywords: ["none", "nil", "absent", "negative", "no"],
        abnormalKeywords: ["seen", "present", "positive", "ring", "blast", "malaria"],
        placeholder: "e.g. None Seen",
      },
    ],
  },
  HB: {
    code: "HB",
    title: "Hemoglobin Estimation",
    params: [
      {
        parameter: "Hemoglobin (Hb)",
        unit: "g/dL",
        refRangeMale: "13.0 - 17.0",
        refRangeFemale: "12.0 - 15.5",
        minMale: 13.0,
        maxMale: 17.0,
        minFemale: 12.0,
        maxFemale: 15.5,
        criticalLow: 7.0,
        criticalHigh: 20.0,
      },
    ],
  },
  ESR: {
    code: "ESR",
    title: "Erythrocyte Sedimentation Rate",
    params: [
      {
        parameter: "ESR (Westergren 1st Hour)",
        unit: "mm/hr",
        refRangeMale: "0 - 15",
        refRangeFemale: "0 - 20",
        minMale: 0,
        maxMale: 15,
        minFemale: 0,
        maxFemale: 20,
        placeholder: "e.g. 12",
      },
    ],
  },
  BG: {
    code: "BG",
    title: "Blood Grouping & Rh Typing",
    params: [
      {
        parameter: "ABO Blood Group",
        unit: "",
        refRangeMale: "A / B / AB / O",
        qualitative: true,
        placeholder: "e.g. O",
      },
      {
        parameter: "Rh (D) Typing",
        unit: "",
        refRangeMale: "Positive / Negative",
        qualitative: true,
        placeholder: "e.g. Positive",
      },
    ],
  },
  BTCT: {
    code: "BTCT",
    title: "Bleeding Time & Clotting Time",
    params: [
      {
        parameter: "Bleeding Time (Ivy / Duke)",
        unit: "min",
        refRangeMale: "2.0 - 7.0",
        minMale: 2.0,
        maxMale: 7.0,
        placeholder: "e.g. 3.5",
      },
      {
        parameter: "Clotting Time (Lee-White)",
        unit: "min",
        refRangeMale: "5.0 - 11.0",
        minMale: 5.0,
        maxMale: 11.0,
        placeholder: "e.g. 7.0",
      },
    ],
  },
  PTINR: {
    code: "PTINR",
    title: "Prothrombin Time with INR",
    params: [
      {
        parameter: "Prothrombin Time (Patient)",
        unit: "sec",
        refRangeMale: "11.0 - 14.5",
        minMale: 11.0,
        maxMale: 14.5,
      },
      {
        parameter: "Control PT",
        unit: "sec",
        refRangeMale: "11.0 - 13.5",
        minMale: 11.0,
        maxMale: 13.5,
      },
      {
        parameter: "INR",
        unit: "ratio",
        refRangeMale: "0.8 - 1.2",
        minMale: 0.8,
        maxMale: 1.2,
        criticalHigh: 4.5,
      },
    ],
  },

  // ── CLINICAL PATHOLOGY (URINE & STOOL) ──────────────────────────────────
  CUE: {
    code: "CUE",
    title: "Complete Urine Examination (CUE)",
    params: [
      {
        parameter: "Color & Appearance",
        unit: "",
        refRangeMale: "Pale Yellow / Clear",
        qualitative: true,
        normalKeywords: ["pale yellow", "yellow", "clear", "straw"],
        abnormalKeywords: ["turbid", "hazy", "cloudy", "red", "bloody", "dark", "amber"],
        placeholder: "e.g. Pale Yellow, Clear",
      },
      {
        parameter: "Specific Gravity",
        unit: "",
        refRangeMale: "1.005 - 1.030",
        minMale: 1.005,
        maxMale: 1.03,
        placeholder: "e.g. 1.015",
      },
      {
        parameter: "Reaction / pH",
        unit: "",
        refRangeMale: "4.8 - 7.5",
        minMale: 4.8,
        maxMale: 7.5,
        placeholder: "e.g. 6.0 (Acidic)",
      },
      {
        parameter: "Urine Protein / Albumin",
        unit: "",
        refRangeMale: "Nil / Absent",
        qualitative: true,
        normalKeywords: ["nil", "absent", "negative", "none"],
        abnormalKeywords: ["trace", "1+", "2+", "3+", "4+", "present", "positive", "+"],
        placeholder: "e.g. Nil",
      },
      {
        parameter: "Urine Sugar / Glucose",
        unit: "",
        refRangeMale: "Nil / Absent",
        qualitative: true,
        normalKeywords: ["nil", "absent", "negative", "none"],
        abnormalKeywords: ["trace", "1+", "2+", "3+", "4+", "present", "positive", "+"],
        placeholder: "e.g. Nil",
      },
      {
        parameter: "Ketone Bodies",
        unit: "",
        refRangeMale: "Negative / Nil",
        qualitative: true,
        normalKeywords: ["nil", "absent", "negative", "none"],
        abnormalKeywords: ["positive", "present", "trace", "1+", "2+", "+"],
        placeholder: "e.g. Negative",
      },
      {
        parameter: "Pus Cells (Microscopy)",
        unit: "/HPF",
        refRangeMale: "0 - 5",
        minMale: 0,
        maxMale: 5,
        placeholder: "e.g. 1-2",
      },
      {
        parameter: "RBCs (Microscopy)",
        unit: "/HPF",
        refRangeMale: "0 - 2",
        minMale: 0,
        maxMale: 2,
        placeholder: "e.g. Nil",
      },
      {
        parameter: "Epithelial Cells",
        unit: "/HPF",
        refRangeMale: "0 - 5",
        minMale: 0,
        maxMale: 5,
        placeholder: "e.g. 1-2",
      },
      {
        parameter: "Casts / Crystals / Bacteria",
        unit: "",
        refRangeMale: "Absent",
        qualitative: true,
        normalKeywords: ["nil", "absent", "none", "negative"],
        abnormalKeywords: ["present", "seen", "many", "few", "oxalate", "urate", "bacteria"],
        placeholder: "e.g. Absent",
      },
    ],
  },
  STOOL: {
    code: "STOOL",
    title: "Stool Routine & Microscopy",
    params: [
      {
        parameter: "Color & Consistency",
        unit: "",
        refRangeMale: "Brown / Semi-solid",
        qualitative: true,
        abnormalKeywords: ["watery", "loose", "mucoid", "bloody", "black", "tarry"],
      },
      {
        parameter: "Mucus / Blood",
        unit: "",
        refRangeMale: "Absent",
        qualitative: true,
        normalKeywords: ["absent", "nil", "negative"],
        abnormalKeywords: ["present", "positive", "seen"],
      },
      {
        parameter: "Occult Blood",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "absent", "nil"],
        abnormalKeywords: ["positive", "present"],
      },
      {
        parameter: "Pus Cells / RBCs",
        unit: "/HPF",
        refRangeMale: "0 - 2 / Nil",
        minMale: 0,
        maxMale: 2,
      },
      {
        parameter: "Ova / Cysts / Parasites",
        unit: "",
        refRangeMale: "None Seen",
        qualitative: true,
        normalKeywords: ["none", "nil", "absent", "negative"],
        abnormalKeywords: ["seen", "present", "positive", "giardia", "entamoeba", "ascaris"],
      },
    ],
  },
  UPT: {
    code: "UPT",
    title: "Urine Pregnancy Test (beta-hCG)",
    params: [
      {
        parameter: "Urine beta-hCG (Card Test)",
        unit: "",
        refRangeMale: "Negative / Positive",
        qualitative: true,
        normalKeywords: ["negative"],
        abnormalKeywords: ["faint", "positive"],
        placeholder: "Negative / Positive",
      },
    ],
  },

  // ── BIOCHEMISTRY ────────────────────────────────────────────────────────
  FBS: {
    code: "FBS",
    title: "Fasting Blood Sugar",
    params: [
      {
        parameter: "Fasting Plasma Glucose (FBS)",
        unit: "mg/dL",
        refRangeMale: "70 - 100",
        minMale: 70,
        maxMale: 100,
        criticalLow: 50,
        criticalHigh: 400,
        placeholder: "e.g. 92",
      },
    ],
  },
  PPBS: {
    code: "PPBS",
    title: "Post Prandial Blood Sugar",
    params: [
      {
        parameter: "Post Prandial Glucose (PPBS)",
        unit: "mg/dL",
        refRangeMale: "70 - 140",
        minMale: 70,
        maxMale: 140,
        criticalLow: 50,
        criticalHigh: 450,
        placeholder: "e.g. 128",
      },
    ],
  },
  RBS: {
    code: "RBS",
    title: "Random Blood Sugar",
    params: [
      {
        parameter: "Random Blood Glucose (RBS)",
        unit: "mg/dL",
        refRangeMale: "70 - 140",
        minMale: 70,
        maxMale: 140,
        criticalLow: 50,
        criticalHigh: 450,
        placeholder: "e.g. 114",
      },
    ],
  },
  HBA1C: {
    code: "HBA1C",
    title: "Glycated Hemoglobin (HbA1c)",
    params: [
      {
        parameter: "HbA1c",
        unit: "%",
        refRangeMale: "4.0 - 5.6 (Pre-DM: 5.7-6.4)",
        minMale: 4.0,
        maxMale: 5.6,
        criticalHigh: 12.0,
        placeholder: "e.g. 5.5",
      },
      {
        parameter: "Estimated Average Glucose (eAG)",
        unit: "mg/dL",
        refRangeMale: "70 - 114",
        minMale: 70,
        maxMale: 114,
      },
    ],
  },
  LFT: {
    code: "LFT",
    title: "Liver Function Test (LFT)",
    params: [
      {
        parameter: "Total Bilirubin",
        unit: "mg/dL",
        refRangeMale: "0.2 - 1.2",
        minMale: 0.2,
        maxMale: 1.2,
        criticalHigh: 12.0,
      },
      {
        parameter: "Direct (Conjugated) Bilirubin",
        unit: "mg/dL",
        refRangeMale: "0.0 - 0.3",
        minMale: 0,
        maxMale: 0.3,
      },
      {
        parameter: "Indirect Bilirubin",
        unit: "mg/dL",
        refRangeMale: "0.2 - 0.9",
        minMale: 0.2,
        maxMale: 0.9,
      },
      {
        parameter: "SGOT (AST)",
        unit: "U/L",
        refRangeMale: "5 - 40",
        minMale: 5,
        maxMale: 40,
        criticalHigh: 500,
      },
      {
        parameter: "SGPT (ALT)",
        unit: "U/L",
        refRangeMale: "7 - 45",
        minMale: 7,
        maxMale: 45,
        criticalHigh: 500,
      },
      {
        parameter: "Alkaline Phosphatase (ALP)",
        unit: "U/L",
        refRangeMale: "40 - 130",
        minMale: 40,
        maxMale: 130,
      },
      {
        parameter: "Total Protein",
        unit: "g/dL",
        refRangeMale: "6.4 - 8.3",
        minMale: 6.4,
        maxMale: 8.3,
      },
      {
        parameter: "Serum Albumin",
        unit: "g/dL",
        refRangeMale: "3.5 - 5.2",
        minMale: 3.5,
        maxMale: 5.2,
        criticalLow: 2.0,
      },
      {
        parameter: "Serum Globulin",
        unit: "g/dL",
        refRangeMale: "2.3 - 3.5",
        minMale: 2.3,
        maxMale: 3.5,
      },
      {
        parameter: "A/G Ratio",
        unit: "ratio",
        refRangeMale: "1.1 - 2.2",
        minMale: 1.1,
        maxMale: 2.2,
      },
    ],
  },
  RFT: {
    code: "RFT",
    title: "Renal Function Test (RFT)",
    params: [
      {
        parameter: "Blood Urea",
        unit: "mg/dL",
        refRangeMale: "15 - 40",
        minMale: 15,
        maxMale: 40,
      },
      {
        parameter: "BUN (Blood Urea Nitrogen)",
        unit: "mg/dL",
        refRangeMale: "7 - 20",
        minMale: 7,
        maxMale: 20,
      },
      {
        parameter: "Serum Creatinine",
        unit: "mg/dL",
        refRangeMale: "0.7 - 1.3",
        refRangeFemale: "0.6 - 1.1",
        minMale: 0.7,
        maxMale: 1.3,
        minFemale: 0.6,
        maxFemale: 1.1,
        criticalHigh: 5.0,
      },
      {
        parameter: "Serum Uric Acid",
        unit: "mg/dL",
        refRangeMale: "3.5 - 7.2",
        refRangeFemale: "2.6 - 6.0",
        minMale: 3.5,
        maxMale: 7.2,
        minFemale: 2.6,
        maxFemale: 6.0,
      },
      {
        parameter: "Serum Sodium (Na+)",
        unit: "mEq/L",
        refRangeMale: "135 - 145",
        minMale: 135,
        maxMale: 145,
        criticalLow: 120,
        criticalHigh: 160,
      },
      {
        parameter: "Serum Potassium (K+)",
        unit: "mEq/L",
        refRangeMale: "3.5 - 5.1",
        minMale: 3.5,
        maxMale: 5.1,
        criticalLow: 2.8,
        criticalHigh: 6.2,
      },
      {
        parameter: "Serum Chloride (Cl-)",
        unit: "mEq/L",
        refRangeMale: "98 - 107",
        minMale: 98,
        maxMale: 107,
      },
    ],
  },
  CREAT: {
    code: "CREAT",
    title: "Serum Creatinine",
    params: [
      {
        parameter: "Serum Creatinine",
        unit: "mg/dL",
        refRangeMale: "0.7 - 1.3",
        refRangeFemale: "0.6 - 1.1",
        minMale: 0.7,
        maxMale: 1.3,
        minFemale: 0.6,
        maxFemale: 1.1,
        criticalHigh: 5.0,
      },
    ],
  },
  UREA: {
    code: "UREA",
    title: "Blood Urea",
    params: [
      {
        parameter: "Blood Urea",
        unit: "mg/dL",
        refRangeMale: "15 - 40",
        minMale: 15,
        maxMale: 40,
      },
      {
        parameter: "BUN (Calculated)",
        unit: "mg/dL",
        refRangeMale: "7 - 20",
        minMale: 7,
        maxMale: 20,
      },
    ],
  },
  URIC: {
    code: "URIC",
    title: "Serum Uric Acid",
    params: [
      {
        parameter: "Serum Uric Acid",
        unit: "mg/dL",
        refRangeMale: "3.5 - 7.2",
        refRangeFemale: "2.6 - 6.0",
        minMale: 3.5,
        maxMale: 7.2,
        minFemale: 2.6,
        maxFemale: 6.0,
      },
    ],
  },
  ELEC: {
    code: "ELEC",
    title: "Serum Electrolytes (Na, K, Cl)",
    params: [
      {
        parameter: "Serum Sodium (Na+)",
        unit: "mEq/L",
        refRangeMale: "135 - 145",
        minMale: 135,
        maxMale: 145,
        criticalLow: 120,
        criticalHigh: 160,
      },
      {
        parameter: "Serum Potassium (K+)",
        unit: "mEq/L",
        refRangeMale: "3.5 - 5.1",
        minMale: 3.5,
        maxMale: 5.1,
        criticalLow: 2.8,
        criticalHigh: 6.2,
      },
      {
        parameter: "Serum Chloride (Cl-)",
        unit: "mEq/L",
        refRangeMale: "98 - 107",
        minMale: 98,
        maxMale: 107,
      },
    ],
  },
  LIPID: {
    code: "LIPID",
    title: "Lipid Profile",
    params: [
      {
        parameter: "Total Cholesterol",
        unit: "mg/dL",
        refRangeMale: "< 200",
        minMale: 0,
        maxMale: 200,
      },
      {
        parameter: "Triglycerides",
        unit: "mg/dL",
        refRangeMale: "< 150",
        minMale: 0,
        maxMale: 150,
        criticalHigh: 500,
      },
      {
        parameter: "HDL Cholesterol",
        unit: "mg/dL",
        refRangeMale: "40 - 60",
        refRangeFemale: "50 - 70",
        minMale: 40,
        maxMale: 120,
        minFemale: 50,
        maxFemale: 120,
      },
      {
        parameter: "LDL Cholesterol",
        unit: "mg/dL",
        refRangeMale: "< 100",
        minMale: 0,
        maxMale: 100,
      },
      {
        parameter: "VLDL Cholesterol",
        unit: "mg/dL",
        refRangeMale: "5 - 30",
        minMale: 5,
        maxMale: 30,
      },
      {
        parameter: "Total Chol / HDL Ratio",
        unit: "ratio",
        refRangeMale: "< 4.5",
        minMale: 0,
        maxMale: 4.5,
      },
    ],
  },
  CA: {
    code: "CA",
    title: "Serum Calcium",
    params: [
      {
        parameter: "Serum Calcium (Total)",
        unit: "mg/dL",
        refRangeMale: "8.5 - 10.5",
        minMale: 8.5,
        maxMale: 10.5,
        criticalLow: 6.5,
        criticalHigh: 13.0,
      },
    ],
  },
  AMYL: {
    code: "AMYL",
    title: "Serum Amylase",
    params: [
      {
        parameter: "Serum Amylase",
        unit: "U/L",
        refRangeMale: "28 - 100",
        minMale: 28,
        maxMale: 100,
        criticalHigh: 400,
      },
    ],
  },
  LIPASE: {
    code: "LIPASE",
    title: "Serum Lipase",
    params: [
      {
        parameter: "Serum Lipase",
        unit: "U/L",
        refRangeMale: "13 - 60",
        minMale: 13,
        maxMale: 60,
        criticalHigh: 250,
      },
    ],
  },
  VITD: {
    code: "VITD",
    title: "Vitamin D (25-OH)",
    params: [
      {
        parameter: "25-OH Vitamin D",
        unit: "ng/mL",
        refRangeMale: "30 - 100 (Deficient <20)",
        minMale: 30,
        maxMale: 100,
        criticalHigh: 150,
      },
    ],
  },
  VITB12: {
    code: "VITB12",
    title: "Vitamin B12",
    params: [
      {
        parameter: "Vitamin B12 (Cyanocobalamin)",
        unit: "pg/mL",
        refRangeMale: "211 - 911",
        minMale: 211,
        maxMale: 911,
      },
    ],
  },

  // ── ENDOCRINOLOGY ───────────────────────────────────────────────────────
  TSH: {
    code: "TSH",
    title: "Thyroid Stimulating Hormone (TSH)",
    params: [
      {
        parameter: "Serum TSH (3rd Gen)",
        unit: "µIU/mL",
        refRangeMale: "0.35 - 4.94",
        minMale: 0.35,
        maxMale: 4.94,
      },
    ],
  },
  T3T4: {
    code: "T3T4",
    title: "Thyroid Profile (T3, T4, TSH)",
    params: [
      {
        parameter: "Total T3 (Triiodothyronine)",
        unit: "ng/dL",
        refRangeMale: "70 - 200",
        minMale: 70,
        maxMale: 200,
      },
      {
        parameter: "Total T4 (Thyroxine)",
        unit: "µg/dL",
        refRangeMale: "4.8 - 12.7",
        minMale: 4.8,
        maxMale: 12.7,
      },
      {
        parameter: "Serum TSH (3rd Gen)",
        unit: "µIU/mL",
        refRangeMale: "0.35 - 4.94",
        minMale: 0.35,
        maxMale: 4.94,
      },
    ],
  },

  // ── SEROLOGY ────────────────────────────────────────────────────────────
  CRP: {
    code: "CRP",
    title: "C-Reactive Protein (Quantitative)",
    params: [
      {
        parameter: "C-Reactive Protein (CRP)",
        unit: "mg/L",
        refRangeMale: "0 - 6.0",
        minMale: 0,
        maxMale: 6.0,
        criticalHigh: 100,
      },
    ],
  },
  RA: {
    code: "RA",
    title: "Rheumatoid Factor (RA Factor)",
    params: [
      {
        parameter: "Rheumatoid Factor (Quantitative)",
        unit: "IU/mL",
        refRangeMale: "< 14",
        minMale: 0,
        maxMale: 14,
      },
      {
        parameter: "RA Qualitative Screen",
        unit: "",
        refRangeMale: "Non-Reactive / Negative",
        qualitative: true,
        normalKeywords: ["negative", "non-reactive", "non reactive"],
        abnormalKeywords: ["positive", "reactive"],
      },
    ],
  },
  WIDAL: {
    code: "WIDAL",
    title: "Widal Test (Slide / Tube)",
    params: [
      {
        parameter: "S. Typhi 'O' Antigen",
        unit: "Titre",
        refRangeMale: "< 1:80 (Negative)",
        qualitative: true,
        normalKeywords: ["negative", "1:20", "1:40", "<1:80", "nil"],
        abnormalKeywords: ["1:80", "1:160", "1:320", "1:640", "positive", "significant"],
      },
      {
        parameter: "S. Typhi 'H' Antigen",
        unit: "Titre",
        refRangeMale: "< 1:80 (Negative)",
        qualitative: true,
        normalKeywords: ["negative", "1:20", "1:40", "<1:80", "nil"],
        abnormalKeywords: ["1:80", "1:160", "1:320", "1:640", "positive", "significant"],
      },
      {
        parameter: "S. Paratyphi 'AH' & 'BH'",
        unit: "Titre",
        refRangeMale: "< 1:80 (Negative)",
        qualitative: true,
        normalKeywords: ["negative", "1:20", "1:40", "<1:80", "nil"],
        abnormalKeywords: ["1:80", "1:160", "1:320", "positive"],
      },
    ],
  },
  TYPHI: {
    code: "TYPHI",
    title: "Typhidot IgM / IgG",
    params: [
      {
        parameter: "Salmonella Typhi IgM",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "non-reactive"],
        abnormalKeywords: ["positive", "reactive", "weakly"],
      },
      {
        parameter: "Salmonella Typhi IgG",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "non-reactive"],
        abnormalKeywords: ["positive", "reactive", "weakly"],
      },
    ],
  },
  DENGUE: {
    code: "DENGUE",
    title: "Dengue Panel (NS1, IgM, IgG)",
    params: [
      {
        parameter: "Dengue NS1 Antigen",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "non-reactive"],
        abnormalKeywords: ["positive", "reactive"],
      },
      {
        parameter: "Dengue IgM Antibody",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "non-reactive"],
        abnormalKeywords: ["positive", "reactive"],
      },
      {
        parameter: "Dengue IgG Antibody",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "non-reactive"],
        abnormalKeywords: ["positive", "reactive"],
      },
    ],
  },
  MAL: {
    code: "MAL",
    title: "Malaria Parasite (MP / Rapid Card)",
    params: [
      {
        parameter: "Malaria Antigen (P. vivax / P. falciparum)",
        unit: "",
        refRangeMale: "Negative",
        qualitative: true,
        normalKeywords: ["negative", "absent", "nil"],
        abnormalKeywords: ["positive", "present", "vivax", "falciparum"],
      },
      {
        parameter: "Thick & Thin Smear Microscopy",
        unit: "",
        refRangeMale: "No Malaria Parasites Seen",
        qualitative: true,
        normalKeywords: ["none", "no", "negative", "nil"],
        abnormalKeywords: ["seen", "positive", "trophozoite", "gametocyte", "ring"],
      },
    ],
  },
  HBSAG: {
    code: "HBSAG",
    title: "Hepatitis B Surface Antigen (HBsAg)",
    params: [
      {
        parameter: "HBsAg (Rapid / ELISA)",
        unit: "",
        refRangeMale: "Non-Reactive",
        qualitative: true,
        normalKeywords: ["non-reactive", "non reactive", "negative"],
        abnormalKeywords: ["reactive", "positive"],
      },
    ],
  },
  HCV: {
    code: "HCV",
    title: "Hepatitis C Antibody (Anti-HCV)",
    params: [
      {
        parameter: "Anti-HCV Antibody",
        unit: "",
        refRangeMale: "Non-Reactive",
        qualitative: true,
        normalKeywords: ["non-reactive", "non reactive", "negative"],
        abnormalKeywords: ["reactive", "positive"],
      },
    ],
  },
  HIV: {
    code: "HIV",
    title: "HIV I & II Screening",
    params: [
      {
        parameter: "HIV I & II Antibodies (Tri-Dot / ELISA)",
        unit: "",
        refRangeMale: "Non-Reactive",
        qualitative: true,
        normalKeywords: ["non-reactive", "non reactive", "negative"],
        abnormalKeywords: ["reactive", "positive"],
      },
    ],
  },
  VDRL: {
    code: "VDRL",
    title: "VDRL (Syphilis Screening)",
    params: [
      {
        parameter: "VDRL / RPR Card Test",
        unit: "",
        refRangeMale: "Non-Reactive",
        qualitative: true,
        normalKeywords: ["non-reactive", "non reactive", "negative"],
        abnormalKeywords: ["reactive", "positive", "1:"],
      },
    ],
  },

  // ── MICROBIOLOGY ────────────────────────────────────────────────────────
  UCULT: {
    code: "UCULT",
    title: "Urine Culture & Sensitivity",
    params: [
      {
        parameter: "Organism Isolated",
        unit: "",
        refRangeMale: "No Significant Growth after 48h",
        qualitative: true,
        normalKeywords: ["no growth", "sterile", "negative", "no significant growth"],
        abnormalKeywords: ["e. coli", "klebsiella", "pseudomonas", "staph", "enterococcus", "candida", "growth"],
      },
      {
        parameter: "Colony Count",
        unit: "CFU/mL",
        refRangeMale: "No Growth / < 10^4",
        qualitative: true,
        normalKeywords: ["nil", "no growth", "<10"],
        abnormalKeywords: ["10^5", ">10", "significant"],
      },
      {
        parameter: "Sensitive Antibiotics",
        unit: "",
        refRangeMale: "As per antibiogram",
        qualitative: true,
        placeholder: "e.g. Nitrofurantoin, Amikacin, Cefixime",
      },
    ],
  },
  BCULT: {
    code: "BCULT",
    title: "Blood Culture & Sensitivity",
    params: [
      {
        parameter: "Automated Culture (5 Days)",
        unit: "",
        refRangeMale: "Sterile / No Growth",
        qualitative: true,
        normalKeywords: ["sterile", "no growth", "negative"],
        abnormalKeywords: ["growth", "positive", "isolated", "cocci", "bacilli"],
      },
      {
        parameter: "Organism & Sensitivity",
        unit: "",
        refRangeMale: "N/A if sterile",
        qualitative: true,
      },
    ],
  },

  // ── RADIOLOGY & CARDIOLOGY ──────────────────────────────────────────────
  XRAY: {
    code: "XRAY",
    title: "Chest X-Ray (PA View)",
    defaultSummary:
      "Both lung fields appear clear. Bronchovascular markings are normal. Cardiac silhouette is within normal limits. Both costophrenic angles are clear.",
    params: [
      {
        parameter: "Lung Fields & Parenchyma",
        unit: "",
        refRangeMale: "Clear / Normal",
        qualitative: true,
        normalKeywords: ["clear", "normal", "unremarkable"],
        abnormalKeywords: ["opacity", "consolidation", "infiltrate", "effusion", "nodule", "pneumonia", "haziness"],
      },
      {
        parameter: "Cardiothoracic Ratio / Heart",
        unit: "",
        refRangeMale: "Normal (< 0.50)",
        qualitative: true,
        normalKeywords: ["normal", "within normal"],
        abnormalKeywords: ["cardiomegaly", "enlarged"],
      },
      {
        parameter: "Costophrenic Angles & Bony Cage",
        unit: "",
        refRangeMale: "Clear / Intact",
        qualitative: true,
        normalKeywords: ["clear", "intact", "normal"],
        abnormalKeywords: ["blunted", "effusion", "fracture"],
      },
    ],
  },
  USG: {
    code: "USG",
    title: "Ultrasound Abdomen & Pelvis",
    defaultSummary:
      "Liver, gall bladder, pancreas, spleen, and both kidneys appear normal in size, shape, and echotexture. Urinary bladder is normal.",
    params: [
      {
        parameter: "Liver & Gall Bladder",
        unit: "",
        refRangeMale: "Normal size & echotexture / No calculi",
        qualitative: true,
        normalKeywords: ["normal", "clear", "unremarkable"],
        abnormalKeywords: ["fatty", "hepatomegaly", "calculus", "calculi", "stone", "sludge", "wall thickening"],
      },
      {
        parameter: "Pancreas & Spleen",
        unit: "",
        refRangeMale: "Normal",
        qualitative: true,
        normalKeywords: ["normal", "unremarkable"],
        abnormalKeywords: ["splenomegaly", "bulky", "heterogeneous", "enlarged"],
      },
      {
        parameter: "Kidneys & Ureters",
        unit: "",
        refRangeMale: "Normal CMD / No hydronephrosis",
        qualitative: true,
        normalKeywords: ["normal", "unremarkable"],
        abnormalKeywords: ["calculus", "stone", "hydronephrosis", "hydroureter", "cyst", "parenchymal"],
      },
      {
        parameter: "Urinary Bladder / Free Fluid",
        unit: "",
        refRangeMale: "Normal / No free fluid",
        qualitative: true,
        normalKeywords: ["normal", "no free fluid", "absent"],
        abnormalKeywords: ["ascites", "free fluid", "cystitis", "residual"],
      },
    ],
  },
  ECG: {
    code: "ECG",
    title: "Electrocardiogram (12-Lead ECG)",
    defaultSummary:
      "Normal sinus rhythm. No acute ST-T segment changes or conduction abnormalities.",
    params: [
      {
        parameter: "Heart Rate",
        unit: "bpm",
        refRangeMale: "60 - 100",
        minMale: 60,
        maxMale: 100,
        criticalLow: 40,
        criticalHigh: 160,
      },
      {
        parameter: "Rhythm",
        unit: "",
        refRangeMale: "Normal Sinus Rhythm",
        qualitative: true,
        normalKeywords: ["normal sinus", "sinus rhythm", "regular"],
        abnormalKeywords: ["afib", "fibrillation", "tachycardia", "bradycardia", "ectopic", "irregular", "flutter"],
      },
      {
        parameter: "PR Interval",
        unit: "ms",
        refRangeMale: "120 - 200",
        minMale: 120,
        maxMale: 200,
      },
      {
        parameter: "QRS Duration",
        unit: "ms",
        refRangeMale: "80 - 120",
        minMale: 80,
        maxMale: 120,
      },
      {
        parameter: "ST Segment / T-Wave Morphology",
        unit: "",
        refRangeMale: "Isoelectric / Normal",
        qualitative: true,
        normalKeywords: ["normal", "isoelectric", "no change"],
        abnormalKeywords: ["elevation", "depression", "inversion", "ischemia", "strain"],
      },
    ],
  },
};

function normalizeGender(gender?: string | null): "female" | "male" {
  const g = (gender ?? "").trim().toLowerCase();
  return g === "f" || g === "female" ? "female" : "male";
}

function resolveTemplateKey(codeOrName: string): string | null {
  const upper = codeOrName.trim().toUpperCase();
  if (TEMPLATES[upper]) return upper;

  // Match aliases / full names gracefully
  if (upper.includes("CBC") || upper.includes("COMPLETE BLOOD COUNT")) return "CBC";
  if (upper.includes("CBP") || upper.includes("COMPLETE BLOOD PICTURE")) return "CBP";
  if (upper.includes("CUE") || upper.includes("COMPLETE URINE")) return "CUE";
  if (upper.includes("LFT") || upper.includes("LIVER FUNCTION")) return "LFT";
  if (upper.includes("RFT") || upper.includes("KFT") || upper.includes("RENAL FUNCTION")) return "RFT";
  if (upper.includes("LIPID")) return "LIPID";
  if (upper.includes("T3") || upper.includes("THYROID PROFILE")) return "T3T4";
  if (upper.includes("TSH")) return "TSH";
  if (upper.includes("HBA1C") || upper.includes("GLYCATED")) return "HBA1C";
  if (upper.includes("FBS") || upper.includes("FASTING BLOOD")) return "FBS";
  if (upper.includes("PPBS") || upper.includes("POST PRANDIAL")) return "PPBS";
  if (upper.includes("RBS") || upper.includes("RANDOM BLOOD")) return "RBS";
  if (upper.includes("CREAT")) return "CREAT";
  if (upper.includes("UREA")) return "UREA";
  if (upper.includes("URIC")) return "URIC";
  if (upper.includes("ELEC")) return "ELEC";
  if (upper.includes("AMYL")) return "AMYL";
  if (upper.includes("LIPASE")) return "LIPASE";
  if (upper.includes("CALCIUM") || upper === "CA") return "CA";
  if (upper.includes("VITD") || upper.includes("VITAMIN D")) return "VITD";
  if (upper.includes("VITB12") || upper.includes("B12")) return "VITB12";
  if (upper.includes("HEMOGLOBIN") || upper === "HB") return "HB";
  if (upper.includes("ESR")) return "ESR";
  if (upper.includes("BLOOD GROUP") || upper === "BG") return "BG";
  if (upper.includes("BTCT") || upper.includes("BLEEDING TIME")) return "BTCT";
  if (upper.includes("PTINR") || upper.includes("PROTHROMBIN")) return "PTINR";
  if (upper.includes("STOOL")) return "STOOL";
  if (upper.includes("UPT") || upper.includes("PREGNANCY")) return "UPT";
  if (upper.includes("URINE CULTURE") || upper === "UCULT") return "UCULT";
  if (upper.includes("BLOOD CULTURE") || upper === "BCULT") return "BCULT";
  if (upper.includes("CRP") || upper.includes("C-REACTIVE")) return "CRP";
  if (upper.includes("RHEUMATOID") || upper === "RA") return "RA";
  if (upper.includes("WIDAL")) return "WIDAL";
  if (upper.includes("TYPHI")) return "TYPHI";
  if (upper.includes("DENGUE")) return "DENGUE";
  if (upper.includes("MALARIA") || upper === "MAL") return "MAL";
  if (upper.includes("HBSAG") || upper.includes("HEPATITIS B")) return "HBSAG";
  if (upper.includes("HCV") || upper.includes("HEPATITIS C")) return "HCV";
  if (upper.includes("HIV")) return "HIV";
  if (upper.includes("VDRL")) return "VDRL";
  if (upper.includes("XRAY") || upper.includes("X-RAY") || upper.includes("CHEST X")) return "XRAY";
  if (upper.includes("USG") || upper.includes("ULTRASOUND")) return "USG";
  if (upper.includes("ECG") || upper.includes("ELECTROCARDIOGRAM")) return "ECG";

  return null;
}

export function getLabTemplateForTest(
  testCode: string,
  testName?: string,
  patientGender?: string | null
): {
  entries: LabResultEntry[];
  defaultSummary?: string;
  templateLabel: string;
  specs: LabParamSpec[];
} {
  const key =
    resolveTemplateKey(testCode) ??
    (testName ? resolveTemplateKey(testName) : null);

  if (!key || !TEMPLATES[key]) {
    const label = testName ? `${testCode} — ${testName}` : testCode || "Diagnostic Test";
    const genericSpec: LabParamSpec = {
      parameter: testName || testCode || "Observed Result",
      unit: "",
      refRangeMale: "As per clinical correlation",
      qualitative: true,
    };
    return {
      entries: [
        {
          parameter: genericSpec.parameter,
          value: "",
          unit: "",
          reference_range: genericSpec.refRangeMale,
          flag: "normal",
        },
      ],
      templateLabel: label,
      specs: [genericSpec],
    };
  }

  const tpl = TEMPLATES[key];
  const g = normalizeGender(patientGender);

  const entries: LabResultEntry[] = tpl.params.map((spec) => ({
    parameter: spec.parameter,
    value: spec.defaultValue ?? "",
    unit: spec.unit,
    reference_range: g === "female" && spec.refRangeFemale ? spec.refRangeFemale : spec.refRangeMale,
    flag: "normal",
  }));

  return {
    entries,
    defaultSummary: tpl.defaultSummary,
    templateLabel: `${tpl.code} — ${tpl.title}`,
    specs: tpl.params,
  };
}

/** Combine templates for multiple ordered tests (deduplicating repeated parameter names). */
export function getCombinedLabTemplate(
  items: Array<{ test_code_snapshot: string; test_name_snapshot: string }>,
  patientGender?: string | null
): {
  entries: LabResultEntry[];
  defaultSummary?: string;
} {
  const seen = new Set<string>();
  const entries: LabResultEntry[] = [];
  const summaries: string[] = [];

  for (const item of items) {
    const tpl = getLabTemplateForTest(
      item.test_code_snapshot,
      item.test_name_snapshot,
      patientGender
    );
    if (tpl.defaultSummary) {
      summaries.push(`${item.test_code_snapshot}: ${tpl.defaultSummary}`);
    }
    for (const row of tpl.entries) {
      const norm = row.parameter.trim().toLowerCase();
      if (!seen.has(norm)) {
        seen.add(norm);
        entries.push(row);
      }
    }
  }

  return {
    entries,
    defaultSummary: summaries.length > 0 ? summaries.join("\n") : undefined,
  };
}

function parseRangeBounds(refRange: string): { min?: number; max?: number } | null {
  const trimmed = refRange.trim();
  const between = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*[-–to]+\s*(-?\d+(?:\.\d+)?)/i);
  if (between) {
    return { min: Number(between[1]), max: Number(between[2]) };
  }
  const lessThan = trimmed.match(/^<\s*(-?\d+(?:\.\d+)?)/);
  if (lessThan) {
    return { min: 0, max: Number(lessThan[1]) };
  }
  const greaterThan = trimmed.match(/^>\s*(-?\d+(?:\.\d+)?)/);
  if (greaterThan) {
    return { min: Number(greaterThan[1]) };
  }
  return null;
}

/**
 * Automatically evaluates `normal | high | low | critical` from a parameter value
 * using the matching test template specification or refRange string.
 */
export function inferLabFlag(
  parameterName: string,
  rawValue: string,
  options?: {
    testCode?: string;
    testName?: string;
    patientGender?: string | null;
    refRange?: string;
  }
): LabResultFlag {
  const value = rawValue.trim();
  if (!value) return "normal";

  const key =
    (options?.testCode ? resolveTemplateKey(options.testCode) : null) ??
    (options?.testName ? resolveTemplateKey(options.testName) : null);

  let matchedSpec: LabParamSpec | undefined;
  if (key && TEMPLATES[key]) {
    const pLower = parameterName.trim().toLowerCase();
    matchedSpec = TEMPLATES[key].params.find(
      (s) => s.parameter.toLowerCase() === pLower
    );
  }
  if (!matchedSpec) {
    const pLower = parameterName.trim().toLowerCase();
    for (const tpl of Object.values(TEMPLATES)) {
      const found = tpl.params.find((s) => s.parameter.toLowerCase() === pLower);
      if (found) {
        matchedSpec = found;
        break;
      }
    }
  }

  // Check qualitative keywords first if value is non-numeric or spec is qualitative
  const numericOnly = value.replace(/,/g, "").match(/^-?\d+(?:\.\d+)?/);
  const isPureNumeric = numericOnly && numericOnly[0] === value.replace(/,/g, "").trim();
  const vLower = value.toLowerCase();

  if (!isPureNumeric || matchedSpec?.qualitative) {
    if (matchedSpec?.abnormalKeywords?.some((kw) => vLower.includes(kw))) {
      return "high";
    }
    if (matchedSpec?.normalKeywords?.some((kw) => vLower.includes(kw))) {
      return "normal";
    }
    if (
      !isPureNumeric &&
      /(^|\b)(positive|reactive|detected|elevated|critical|high|abnormal|1\+|2\+|3\+|4\+)(\b|$)/i.test(
        vLower
      ) &&
      !/non[-\s]?reactive|negative/i.test(vLower)
    ) {
      return vLower.includes("critical") || vLower.includes("4+") ? "critical" : "high";
    }
  }

  if (numericOnly) {
    const num = Number(numericOnly[0]);
    if (!Number.isFinite(num)) return "normal";

    const g = normalizeGender(options?.patientGender);
    const min =
      g === "female" && matchedSpec?.minFemale !== undefined
        ? matchedSpec.minFemale
        : matchedSpec?.minMale;
    const max =
      g === "female" && matchedSpec?.maxFemale !== undefined
        ? matchedSpec.maxFemale
        : matchedSpec?.maxMale;

    if (matchedSpec?.criticalLow !== undefined && num <= matchedSpec.criticalLow) {
      return "critical";
    }
    if (matchedSpec?.criticalHigh !== undefined && num >= matchedSpec.criticalHigh) {
      return "critical";
    }

    if (min !== undefined && num < min) {
      return "low";
    }
    if (max !== undefined && num > max) {
      return "high";
    }

    if (min === undefined && max === undefined && options?.refRange) {
      const parsed = parseRangeBounds(options.refRange);
      if (parsed) {
        if (parsed.min !== undefined && num < parsed.min) return "low";
        if (parsed.max !== undefined && num > parsed.max) return "high";
      }
    }
  }

  return "normal";
}
