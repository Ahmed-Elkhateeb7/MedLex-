import type { MedicalEntry } from "../types";

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u0640]/g;

/**
 * Normalizes Arabic text for forgiving offline search:
 * - Removes diacritics (tashkeel) and tatweel
 * - Unifies Alef variants (أ/إ/آ/ٱ -> ا)
 * - Unifies Ta Marbuta (ة -> ه)
 * - Unifies Alif Maqsura (ى -> ي)
 * - Unifies Hamza carriers (ؤ/ئ -> ء)
 */
export function normalizeArabic(input: string): string {
  return input
    .replace(ARABIC_DIACRITICS_REGEX, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[ؤئ]/g, "ء")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function normalizeEnglish(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s\-/]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeQuery(input: string): string {
  return normalizeArabic(normalizeEnglish(input.replace(/[\u064B-\u065F\u0670\u0640]/g, "")));
}

export function buildSearchKeys(entry: MedicalEntry): { searchEn: string; searchAr: string } {
  const enParts = [
    entry.english,
    entry.abbreviation || "",
    entry.genericName || "",
    ...(entry.brandNames || []),
    ...(entry.synonymsEn || []),
    entry.specialty,
    entry.drugClass || "",
    entry.definitionEn,
  ];
  const arParts = [
    entry.arabic,
    ...(entry.synonymsAr || []),
    entry.specialtyAr,
    entry.drugClassAr || "",
    entry.definitionAr,
    entry.indicationsAr || "",
  ];
  return {
    searchEn: normalizeEnglish(enParts.join(" ")),
    searchAr: normalizeArabic(arParts.join(" ")),
  };
}

function damerauLevenshtein(a: string, b: string, maxDist = 2): number {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > maxDist) return maxDist + 1;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    let rowMin = maxDist + 1;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[m][n];
}

function isArabicText(str: string): boolean {
  return /[\u0600-\u06FF]/.test(str);
}

export interface SearchFilterOptions {
  kind?: "all" | "term" | "drug";
  specialty?: string;
  limit?: number;
}

export function searchEntries(
  entries: MedicalEntry[],
  rawQuery: string,
  options: SearchFilterOptions = {}
): MedicalEntry[] {
  const { kind = "all", specialty = "all", limit = 120 } = options;
  const trimmed = rawQuery.trim();

  const filtered = entries.filter((entry) => {
    if (kind !== "all" && entry.kind !== kind) return false;
    if (specialty !== "all" && entry.specialty !== specialty) return false;
    return true;
  });

  if (!trimmed) {
    return filtered.slice(0, limit);
  }

  const arabicQuery = isArabicText(trimmed);
  const qAr = normalizeArabic(trimmed);
  const qEn = normalizeEnglish(trimmed);
  const query = arabicQuery ? qAr : qEn;
  if (!query) return filtered.slice(0, limit);

  const tokens = query.split(" ").filter(Boolean);
  const allowFuzzy = query.length >= 4 && tokens.length === 1;
  const maxEditDist = query.length >= 7 ? 2 : 1;

  const scored: Array<{ entry: MedicalEntry; score: number }> = [];

  for (let i = 0; i < filtered.length; i++) {
    const entry = filtered[i];
    const titleEn = normalizeEnglish(entry.english);
    const titleAr = normalizeArabic(entry.arabic);
    const abbr = entry.abbreviation ? normalizeEnglish(entry.abbreviation) : "";
    const generic = entry.genericName ? normalizeEnglish(entry.genericName) : "";
    const searchEn = entry.searchEn ?? normalizeEnglish(`${entry.english} ${entry.definitionEn}`);
    const searchAr = entry.searchAr ?? normalizeArabic(`${entry.arabic} ${entry.definitionAr}`);

    let score = 0;

    if (arabicQuery) {
      if (titleAr === qAr) score = 120;
      else if (titleAr.startsWith(qAr)) score = 95;
      else if (titleAr.includes(qAr)) score = 78;
      else if (tokens.every((t) => searchAr.includes(t))) score = 48;
      else if (allowFuzzy) {
        const words = titleAr.split(" ");
        for (const w of words) {
          if (w.length < 3) continue;
          const dist = damerauLevenshtein(qAr, w, maxEditDist);
          if (dist <= maxEditDist) {
            score = Math.max(score, 60 - dist * 16);
          }
        }
        // Also tolerate Arabic variant with/without leading "ال"
        const qNoAl = qAr.startsWith("ال") ? qAr.slice(2) : qAr;
        if (qNoAl.length >= 3 && titleAr.includes(qNoAl)) {
          score = Math.max(score, 68);
        }
      }
    } else {
      if (titleEn === qEn || abbr === qEn || generic === qEn) score = 120;
      else if (titleEn.startsWith(qEn) || generic.startsWith(qEn)) score = 96;
      else if (abbr && abbr.startsWith(qEn)) score = 90;
      else if (titleEn.includes(qEn)) score = 76;
      else if (entry.brandNames?.some((b) => normalizeEnglish(b).includes(qEn))) score = 72;
      else if (entry.synonymsEn.some((s) => normalizeEnglish(s).includes(qEn))) score = 68;
      else if (tokens.every((t) => searchEn.includes(t))) score = 45;
      else if (allowFuzzy) {
        const candidates = [
          ...titleEn.split(/[\s\-/]+/),
          ...(generic ? generic.split(/[\s\-/]+/) : []),
          ...entry.synonymsEn.flatMap((s) => normalizeEnglish(s).split(/[\s\-/]+/)),
          ...(entry.brandNames || []).flatMap((b) => normalizeEnglish(b).split(/[\s\-/]+/)),
        ];
        for (const word of candidates) {
          if (word.length < 3) continue;
          const dist = damerauLevenshtein(qEn, word, maxEditDist);
          if (dist <= maxEditDist) {
            score = Math.max(score, 58 - dist * 15);
            if (score >= 43) break;
          }
        }
      }
    }

    if (score > 0) {
      // Slight boost for exact kind relevance or shorter title
      score += Math.max(0, 8 - Math.floor(entry.english.length / 8));
      scored.push({ entry, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.entry.english.localeCompare(b.entry.english));
  return scored.slice(0, limit).map((s) => s.entry);
}

export function findExactOrBestMatch(entries: MedicalEntry[], text: string): MedicalEntry | null {
  const results = searchEntries(entries, text, { limit: 1 });
  return results[0] || null;
}

/**
 * Finds medical terms from the offline dictionary appearing inside a block of text.
 * Sorted longest-first to avoid partial word overlap.
 */
export function detectTermsInText(
  entries: MedicalEntry[],
  text: string
): Array<{ entry: MedicalEntry; match: string }> {
  const lowerEn = normalizeEnglish(text);
  const normAr = normalizeArabic(text);
  const hits: Array<{ entry: MedicalEntry; match: string }> = [];
  const seen = new Set<string>();

  const candidates = [...entries].sort((a, b) => b.english.length - a.english.length);

  for (const entry of candidates) {
    if (seen.has(entry.id)) continue;
    const enTitle = entry.english.toLowerCase();
    const arTitle = normalizeArabic(entry.arabic);

    if (enTitle.length >= 4 && new RegExp(`\\b${escapeRegex(enTitle)}\\b`, "i").test(text)) {
      hits.push({ entry, match: entry.english });
      seen.add(entry.id);
      continue;
    }
    if (entry.genericName && entry.genericName.length >= 4) {
      if (new RegExp(`\\b${escapeRegex(entry.genericName)}\\b`, "i").test(text)) {
        hits.push({ entry, match: entry.genericName });
        seen.add(entry.id);
        continue;
      }
    }
    if (arTitle.length >= 4 && normAr.includes(arTitle)) {
      hits.push({ entry, match: entry.arabic });
      seen.add(entry.id);
      continue;
    }
    if (
      entry.abbreviation &&
      entry.abbreviation.length >= 2 &&
      new RegExp(`\\b${escapeRegex(entry.abbreviation)}\\b`).test(text) &&
      lowerEn.includes(entry.abbreviation.toLowerCase())
    ) {
      hits.push({ entry, match: entry.abbreviation });
      seen.add(entry.id);
    }
    if (hits.length >= 24) break;
  }

  return hits;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
