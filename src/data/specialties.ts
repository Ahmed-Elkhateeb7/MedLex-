export const UNREVIEWED_SOURCE_AR = "بيانات تجريبية غير مُراجَعة — يلزم التحقق السريري";
export const UNREVIEWED_SOURCE_EN = "Unreviewed sample data — clinical verification required";

export interface SpecialtyMeta {
  key: string;
  en: string;
  ar: string;
}

export const SPECIALTIES: SpecialtyMeta[] = [
  { key: "Cardiology", en: "Cardiology", ar: "أمراض القلب" },
  { key: "Pulmonology", en: "Pulmonology", ar: "أمراض الصدر" },
  { key: "Neurology", en: "Neurology", ar: "الأعصاب" },
  { key: "Gastroenterology", en: "Gastroenterology", ar: "الجهاز الهضمي" },
  { key: "Endocrinology", en: "Endocrinology", ar: "الغدد الصماء" },
  { key: "Nephrology", en: "Nephrology", ar: "الكلى" },
  { key: "Hematology", en: "Hematology", ar: "أمراض الدم" },
  { key: "Oncology", en: "Oncology", ar: "الأورام" },
  { key: "Infectious Disease", en: "Infectious Disease", ar: "الأمراض المعدية" },
  { key: "Orthopedics", en: "Orthopedics", ar: "العظام" },
  { key: "Dermatology", en: "Dermatology", ar: "الجلدية" },
  { key: "Ophthalmology", en: "Ophthalmology", ar: "العيون" },
  { key: "ENT", en: "ENT", ar: "الأنف والأذن والحنجرة" },
  { key: "Psychiatry", en: "Psychiatry", ar: "الطب النفسي" },
  { key: "Obstetrics & Gynecology", en: "Obstetrics & Gynecology", ar: "النساء والتوليد" },
  { key: "Pediatrics", en: "Pediatrics", ar: "طب الأطفال" },
  { key: "Emergency Medicine", en: "Emergency Medicine", ar: "طب الطوارئ" },
  { key: "Surgery", en: "Surgery", ar: "الجراحة" },
  { key: "Anatomy & Physiology", en: "Anatomy & Physiology", ar: "التشريح والفسيولوجيا" },
  { key: "Pathology & Labs", en: "Pathology & Labs", ar: "علم الأمراض والمختبرات" },
  { key: "Pharmacology", en: "Pharmacology", ar: "الأدوية والصيدلة" },
];

export const SPECIALTY_MAP: Record<string, string> = SPECIALTIES.reduce(
  (acc, item) => {
    acc[item.key] = item.ar;
    return acc;
  },
  {} as Record<string, string>
);
