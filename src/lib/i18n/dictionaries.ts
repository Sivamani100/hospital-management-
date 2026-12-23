export type Lang = "en" | "te";

export const DICTIONARY: Record<Lang, Record<string, string>> = {
  en: {
    op_desk: "OP Desk",
    new_patient: "New Patient",
    old_patient: "Old Patient",
    lab_queue: "Lab Queue",
    pharmacy: "Pharmacy",
    search_ref: "Search Ref No (e.g. 000101), name, or phone...",
    print: "Print",
    send_to_lab: "Send to Lab",
    completed: "Completed",
    upload_photos: "Upload Photos",
    no_details: "No details",
    sign_out: "Sign out",
    quick_find: "Find patient...",
    saved: "Saved",
    history: "History",
    support: "Support",
    notifications: "Notifications",
  },
  te: {
    op_desk: "OP కౌంటర్",
    new_patient: "కొత్త రోగి",
    old_patient: "పాత రోగి",
    lab_queue: "ల్యాబ్ క్యూ",
    pharmacy: "ఫార్మసీ",
    search_ref: "రెఫ్ నంబర్ (000101), పేరు లేదా ఫోన్...",
    print: "ప్రింట్",
    send_to_lab: "ల్యాబ్‌కు పంపండి",
    completed: "పూర్తయింది",
    upload_photos: "ఫోటోలు అప్‌లోడ్",
    no_details: "వివరాలు లేవు",
    sign_out: "లాగ్ అవుట్",
    quick_find: "రోగిని వెతకండి...",
    saved: "సేవ్ చేసినవి",
    history: "చరిత్ర",
    support: "సపోర్ట్",
    notifications: "నోటిఫికేషన్లు",
  },
};

export function t(lang: Lang, key: string): string {
  return DICTIONARY[lang]?.[key] ?? DICTIONARY.en[key] ?? key;
}
