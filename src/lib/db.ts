import type {
  FlashcardProgress,
  HistoryItem,
  MedicalEntry,
  PopupSettings,
  TranslationHistoryItem,
} from "../types";
import { UNREVIEWED_SOURCE_AR } from "../data/specialties";
import { buildSearchKeys } from "./search";

const DB_NAME = "medlex_offline_db";
const DB_VERSION = 1;
const STORE_ENTRIES = "entries";

const KEYS = {
  favorites: "medlex_favorites_v1",
  history: "medlex_history_v1",
  flashcards: "medlex_flashcards_v1",
  popup: "medlex_popup_settings_v1",
  lang: "medlex_lang_v1",
  theme: "medlex_theme_v1",
  translationHistory: "medlex_translation_history_v1",
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
        const store = db.createObjectStore(STORE_ENTRIES, { keyPath: "id" });
        store.createIndex("specialty", "specialty", { unique: false });
        store.createIndex("kind", "kind", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB open failed"));
  });
}

export async function loadEntriesFromDB(seedEntries: MedicalEntry[]): Promise<MedicalEntry[]> {
  try {
    const db = await openDatabase();
    const existing = await new Promise<MedicalEntry[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, "readonly");
      const req = tx.objectStore(STORE_ENTRIES).getAll();
      req.onsuccess = () => resolve((req.result as MedicalEntry[]) || []);
      req.onerror = () => reject(req.error);
    });

    if (existing.length > 0) {
      db.close();
      return existing;
    }

    await saveEntriesBatch(seedEntries, db);
    db.close();
    return seedEntries;
  } catch {
    return seedEntries;
  }
}

export async function saveEntriesBatch(entries: MedicalEntry[], existingDb?: IDBDatabase): Promise<number> {
  const db = existingDb || (await openDatabase());
  const chunkSize = 500;
  let saved = 0;

  for (let i = 0; i < entries.length; i += chunkSize) {
    const chunk = entries.slice(i, i + chunkSize);
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, "readwrite");
      const store = tx.objectStore(STORE_ENTRIES);
      for (const raw of chunk) {
        const keys = buildSearchKeys(raw);
        store.put({
          ...raw,
          searchEn: keys.searchEn,
          searchAr: keys.searchAr,
        });
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    saved += chunk.length;
  }

  if (!existingDb) db.close();
  return saved;
}

export async function resetDatabaseToSeed(seedEntries: MedicalEntry[]): Promise<MedicalEntry[]> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, "readwrite");
      tx.objectStore(STORE_ENTRIES).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    await saveEntriesBatch(seedEntries, db);
    db.close();
  } catch {
    // ignore IndexedDB unavailable
  }
  return seedEntries;
}

function parseCsvRow(line: string): string[] {
  const out: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function normalizeImportedEntry(raw: Record<string, unknown>, idx: number): MedicalEntry | null {
  const english = String(raw.english ?? raw.English ?? raw.term_en ?? "").trim();
  const arabic = String(raw.arabic ?? raw.Arabic ?? raw.term_ar ?? "").trim();
  if (!english && !arabic) return null;

  const kindRaw = String(raw.kind ?? raw.type ?? "term").toLowerCase();
  const kind: "term" | "drug" = kindRaw === "drug" || kindRaw === "medication" ? "drug" : "term";
  const splitList = (val: unknown): string[] => {
    if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
    if (typeof val === "string" && val.trim()) {
      return val.split(/[;|]/).map((x) => x.trim()).filter(Boolean);
    }
    return [];
  };

  const idRaw = String(raw.id ?? "").trim();
  const safeId = idRaw || `imp-${Date.now()}-${idx}`;
  const entry: MedicalEntry = {
    id: safeId,
    kind,
    english: english || arabic,
    arabic: arabic || english,
    phonetic: String(raw.phonetic ?? "").trim() || "—",
    abbreviation: String(raw.abbreviation ?? "").trim() || undefined,
    definitionEn: String(raw.definitionEn ?? raw.definition_en ?? "").trim() || "Imported entry — review definition before clinical use.",
    definitionAr: String(raw.definitionAr ?? raw.definition_ar ?? "").trim() || "مصطلح مستورد — يرجى مراجعة التعريف قبل الاستخدام السريري.",
    synonymsEn: splitList(raw.synonymsEn ?? raw.synonyms_en),
    synonymsAr: splitList(raw.synonymsAr ?? raw.synonyms_ar),
    etymology:
      raw.etymology && typeof raw.etymology === "object"
        ? (raw.etymology as MedicalEntry["etymology"])
        : raw.prefix || raw.root || raw.suffix
        ? {
            prefix: String(raw.prefix ?? "").trim() || undefined,
            root: String(raw.root ?? "").trim() || undefined,
            suffix: String(raw.suffix ?? "").trim() || undefined,
          }
        : undefined,
    exampleEn: String(raw.exampleEn ?? raw.example_en ?? "").trim(),
    exampleAr: String(raw.exampleAr ?? raw.example_ar ?? "").trim(),
    specialty: String(raw.specialty ?? (kind === "drug" ? "Pharmacology" : "General")).trim(),
    specialtyAr: String(raw.specialtyAr ?? raw.specialty_ar ?? (kind === "drug" ? "الأدوية والصيدلة" : "عام")).trim(),
    source: String(raw.source ?? "").trim() || UNREVIEWED_SOURCE_AR,
    reviewStatus: "unreviewed",
    genericName: kind === "drug" ? String(raw.genericName ?? raw.generic_name ?? english).trim() : undefined,
    brandNames: kind === "drug" ? splitList(raw.brandNames ?? raw.brand_names) : undefined,
    drugClass: kind === "drug" ? String(raw.drugClass ?? raw.drug_class ?? "").trim() || undefined : undefined,
    drugClassAr: kind === "drug" ? String(raw.drugClassAr ?? raw.drug_class_ar ?? "").trim() || undefined : undefined,
    indicationsEn: kind === "drug" ? String(raw.indicationsEn ?? raw.indications_en ?? "").trim() || undefined : undefined,
    indicationsAr: kind === "drug" ? String(raw.indicationsAr ?? raw.indications_ar ?? "").trim() || undefined : undefined,
    contraindicationsEn:
      kind === "drug" ? String(raw.contraindicationsEn ?? raw.contraindications_en ?? "").trim() || undefined : undefined,
    contraindicationsAr:
      kind === "drug" ? String(raw.contraindicationsAr ?? raw.contraindications_ar ?? "").trim() || undefined : undefined,
    interactionsEn:
      kind === "drug" ? String(raw.interactionsEn ?? raw.interactions_en ?? "").trim() || undefined : undefined,
    interactionsAr:
      kind === "drug" ? String(raw.interactionsAr ?? raw.interactions_ar ?? "").trim() || undefined : undefined,
    pregnancyWarningEn:
      kind === "drug" ? String(raw.pregnancyWarningEn ?? raw.pregnancy_warning_en ?? "").trim() || undefined : undefined,
    pregnancyWarningAr:
      kind === "drug" ? String(raw.pregnancyWarningAr ?? raw.pregnancy_warning_ar ?? "").trim() || undefined : undefined,
  };

  const keys = buildSearchKeys(entry);
  entry.searchEn = keys.searchEn;
  entry.searchAr = keys.searchAr;
  return entry;
}

export function parseImportedFile(content: string, filename: string): MedicalEntry[] {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".json") || content.trim().startsWith("[") || content.trim().startsWith("{")) {
    const parsed = JSON.parse(content) as unknown;
    const arr = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as { entries?: unknown[] }).entries)
      ? (parsed as { entries: unknown[] }).entries
      : [];
    return arr
      .map((item, idx) =>
        item && typeof item === "object" ? normalizeImportedEntry(item as Record<string, unknown>, idx) : null
      )
      .filter((x): x is MedicalEntry => x !== null);
  }

  const lines = content
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const headers = parseCsvRow(lines[0]);
  const out: MedicalEntry[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvRow(lines[i]);
    const record: Record<string, unknown> = {};
    headers.forEach((h, idx) => {
      record[h] = cols[idx] ?? "";
    });
    const entry = normalizeImportedEntry(record, i);
    if (entry) out.push(entry);
  }
  return out;
}

export function entriesToCsv(entries: MedicalEntry[]): string {
  const headers = [
    "id",
    "kind",
    "english",
    "arabic",
    "phonetic",
    "abbreviation",
    "specialty",
    "specialtyAr",
    "definitionEn",
    "definitionAr",
    "synonymsEn",
    "synonymsAr",
    "genericName",
    "brandNames",
    "drugClass",
    "drugClassAr",
    "indicationsAr",
    "contraindicationsAr",
    "interactionsAr",
    "pregnancyWarningAr",
    "source",
    "reviewStatus",
  ];
  const esc = (v: unknown) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = entries.map((e) =>
    [
      e.id,
      e.kind,
      e.english,
      e.arabic,
      e.phonetic,
      e.abbreviation ?? "",
      e.specialty,
      e.specialtyAr,
      e.definitionEn,
      e.definitionAr,
      e.synonymsEn.join("|"),
      e.synonymsAr.join("|"),
      e.genericName ?? "",
      (e.brandNames || []).join("|"),
      e.drugClass ?? "",
      e.drugClassAr ?? "",
      e.indicationsAr ?? "",
      e.contraindicationsAr ?? "",
      e.interactionsAr ?? "",
      e.pregnancyWarningAr ?? "",
      e.source,
      e.reviewStatus,
    ]
      .map(esc)
      .join(",")
  );
  return [headers.join(","), ...rows].join("\n");
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const localPrefs = {
  getFavorites: () => readJson<string[]>(KEYS.favorites, []),
  setFavorites: (ids: string[]) => writeJson(KEYS.favorites, ids),

  getHistory: () => readJson<HistoryItem[]>(KEYS.history, []),
  setHistory: (items: HistoryItem[]) => writeJson(KEYS.history, items.slice(0, 80)),

  getFlashcards: () => readJson<FlashcardProgress>(KEYS.flashcards, {}),
  setFlashcards: (data: FlashcardProgress) => writeJson(KEYS.flashcards, data),

  getPopupSettings: () =>
    readJson<PopupSettings>(KEYS.popup, {
      bubbleEnabled: false,
      selectionMenuEnabled: true,
      periodicEnabled: false,
      periodicIntervalSec: 300,
      periodicFavoritesOnly: false,
    }),
  setPopupSettings: (s: PopupSettings) => writeJson(KEYS.popup, s),

  getLang: () => (readJson<string>(KEYS.lang, "ar") === "en" ? "en" : "ar") as "ar" | "en",
  setLang: (lang: "ar" | "en") => writeJson(KEYS.lang, lang),

  getTheme: () => (readJson<string>(KEYS.theme, "light") === "dark" ? "dark" : "light") as "light" | "dark",
  setTheme: (theme: "light" | "dark") => writeJson(KEYS.theme, theme),

  getTranslationHistory: () => readJson<TranslationHistoryItem[]>(KEYS.translationHistory, []),
  setTranslationHistory: (items: TranslationHistoryItem[]) =>
    writeJson(KEYS.translationHistory, items.slice(0, 40)),
};
