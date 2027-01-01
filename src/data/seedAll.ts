import type { MedicalEntry } from "../types";
import { SPECIALTY_MAP, UNREVIEWED_SOURCE_AR } from "./specialties";
import { RAW_TERMS_A } from "./seedTermsA";
import { RAW_TERMS_B } from "./seedTermsB";
import { RAW_DRUGS } from "./seedDrugs";
import { buildSearchKeys } from "../lib/search";

function splitList(value: string): string[] {
  if (!value || value === "—") return [];
  return value
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);
}

let cachedSeed: MedicalEntry[] | null = null;

export function getSeedEntries(): MedicalEntry[] {
  if (cachedSeed) return cachedSeed;

  const entries: MedicalEntry[] = [];
  let termIdx = 1;

  for (const row of [...RAW_TERMS_A, ...RAW_TERMS_B]) {
    const [
      english,
      arabic,
      phonetic,
      abbreviation,
      specialty,
      definitionEn,
      definitionAr,
      synonymsEn,
      synonymsAr,
      etymology,
      exampleEn,
      exampleAr,
    ] = row;

    const cleanEtym = etymology
      ? {
          prefix: etymology.prefix,
          root: etymology.root,
          suffix: etymology.suffix,
        }
      : undefined;

    const entry: MedicalEntry = {
      id: `term-${String(termIdx++).padStart(4, "0")}`,
      kind: "term",
      english,
      arabic,
      phonetic,
      abbreviation: abbreviation && abbreviation !== "—" ? abbreviation : undefined,
      definitionEn,
      definitionAr,
      synonymsEn: splitList(synonymsEn),
      synonymsAr: splitList(synonymsAr),
      etymology: cleanEtym,
      exampleEn,
      exampleAr,
      specialty,
      specialtyAr: SPECIALTY_MAP[specialty] || specialty,
      source: UNREVIEWED_SOURCE_AR,
      reviewStatus: "unreviewed",
    };

    const keys = buildSearchKeys(entry);
    entry.searchEn = keys.searchEn;
    entry.searchAr = keys.searchAr;
    entries.push(entry);
  }

  let drugIdx = 1;
  for (const row of RAW_DRUGS) {
    const [
      genericName,
      arabic,
      phonetic,
      brandNames,
      drugClassEn,
      drugClassAr,
      indicationsEn,
      indicationsAr,
      contraindicationsEn,
      contraindicationsAr,
      interactionsEn,
      interactionsAr,
      pregnancyEn,
      pregnancyAr,
    ] = row;

    const entry: MedicalEntry = {
      id: `drug-${String(drugIdx++).padStart(4, "0")}`,
      kind: "drug",
      english: genericName,
      arabic,
      phonetic,
      definitionEn: `${drugClassEn}. Indications: ${indicationsEn}`,
      definitionAr: `${drugClassAr}. دواعي الاستعمال: ${indicationsAr}`,
      synonymsEn: splitList(brandNames),
      synonymsAr: [],
      exampleEn: `${genericName} (${drugClassEn}) — verify dose, renal/hepatic function, and interactions before prescribing.`,
      exampleAr: `${arabic} (${drugClassAr}) — راجع الجرعة ووظائف الكلى والكبد والتداخلات قبل الوصف.`,
      specialty: "Pharmacology",
      specialtyAr: SPECIALTY_MAP["Pharmacology"],
      source: UNREVIEWED_SOURCE_AR,
      reviewStatus: "unreviewed",
      genericName,
      brandNames: splitList(brandNames),
      drugClass: drugClassEn,
      drugClassAr,
      indicationsEn,
      indicationsAr,
      contraindicationsEn,
      contraindicationsAr,
      interactionsEn,
      interactionsAr,
      pregnancyWarningEn: pregnancyEn,
      pregnancyWarningAr: pregnancyAr,
    };

    const keys = buildSearchKeys(entry);
    entry.searchEn = keys.searchEn;
    entry.searchAr = keys.searchAr;
    entries.push(entry);
  }

  cachedSeed = entries;
  return entries;
}
