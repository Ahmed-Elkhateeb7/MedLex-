export type Language = "ar" | "en";
export type ThemeMode = "light" | "dark";
export type AppTab = "encyclopedia" | "popup" | "scanner" | "translator" | "assistant";
export type EntryKind = "term" | "drug";

export interface EtymologyPart {
  prefix?: string;
  root?: string;
  suffix?: string;
  meaningAr?: string;
  meaningEn?: string;
}

export interface MedicalEntry {
  id: string;
  kind: EntryKind;
  english: string;
  arabic: string;
  phonetic: string;
  abbreviation?: string;
  definitionEn: string;
  definitionAr: string;
  synonymsEn: string[];
  synonymsAr: string[];
  etymology?: EtymologyPart;
  exampleEn: string;
  exampleAr: string;
  specialty: string;
  specialtyAr: string;
  source: string;
  reviewStatus: "unreviewed";
  // Drug-specific fields
  genericName?: string;
  brandNames?: string[];
  drugClass?: string;
  drugClassAr?: string;
  indicationsEn?: string;
  indicationsAr?: string;
  contraindicationsEn?: string;
  contraindicationsAr?: string;
  interactionsEn?: string;
  interactionsAr?: string;
  pregnancyWarningEn?: string;
  pregnancyWarningAr?: string;
  // Precomputed search fields (populated on insert/import for fast 100k+ lookup)
  searchEn?: string;
  searchAr?: string;
}

export interface PopupSettings {
  bubbleEnabled: boolean;
  selectionMenuEnabled: boolean;
  periodicEnabled: boolean;
  periodicIntervalSec: number; // e.g., 15, 60, 300, 900, 1800
  periodicFavoritesOnly: boolean;
}

export interface HistoryItem {
  entryId: string;
  timestamp: number;
}

export interface FlashcardProgress {
  [entryId: string]: {
    status: "known" | "review";
    updatedAt: number;
  };
}

export interface TranslationResult {
  translation: string;
  detectedSource: string;
  preservedEntities: string[];
  warnings: string[];
  uncertaintyNote: string;
}

export interface TranslationHistoryItem {
  id: string;
  sourceText: string;
  translatedText: string;
  direction: "auto" | "en-ar" | "ar-en";
  timestamp: number;
}

export interface ScanTerm {
  term: string;
  meaning: string;
  isDrug: boolean;
}

export interface ScanResult {
  originalText: string;
  translation: string;
  detectedLanguage: string;
  extractedTerms: ScanTerm[];
  illegibleCount: number;
  safetyNotes: string[];
}

export type AssistantMode = "explain" | "compare" | "simplify" | "quiz";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: AssistantMode;
  timestamp: number;
}
