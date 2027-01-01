import { useMemo, useRef, useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
  Upload,
  X,
} from "lucide-react";
import type {
  FlashcardProgress,
  HistoryItem,
  Language,
  MedicalEntry,
} from "../types";
import { SPECIALTIES } from "../data/specialties";
import { t } from "../i18n";
import { searchEntries } from "../lib/search";
import { entriesToCsv, parseImportedFile } from "../lib/db";
import { EntryDetailView } from "./EntryDetailView";

type SubTab = "all" | "term" | "drug" | "favorites" | "history" | "flashcards";

interface EncyclopediaViewProps {
  entries: MedicalEntry[];
  lang: Language;
  favorites: string[];
  history: HistoryItem[];
  flashcards: FlashcardProgress;
  selectedEntryId: string | null;
  onSelectEntry: (entry: MedicalEntry) => void;
  onToggleFavorite: (id: string) => void;
  onMarkFlashcard: (id: string, status: "known" | "review") => void;
  onImportEntries: (imported: MedicalEntry[]) => Promise<void>;
  onResetDb: () => Promise<void>;
  onAskAssistant: (entry: MedicalEntry) => void;
  onTranslateEntry: (entry: MedicalEntry) => void;
}

export function EncyclopediaView({
  entries,
  lang,
  favorites,
  history,
  flashcards,
  selectedEntryId,
  onSelectEntry,
  onToggleFavorite,
  onMarkFlashcard,
  onImportEntries,
  onResetDb,
  onAskAssistant,
  onTranslateEntry,
}: EncyclopediaViewProps) {
  const copy = t(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [subTab, setSubTab] = useState<SubTab>("all");
  const [specialty, setSpecialty] = useState("all");
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const entryMap = useMemo(() => {
    const map = new Map<string, MedicalEntry>();
    for (const e of entries) map.set(e.id, e);
    return map;
  }, [entries]);

  const results = useMemo(() => {
    if (subTab === "favorites") {
      const favItems = favorites.map((id) => entryMap.get(id)).filter((x): x is MedicalEntry => Boolean(x));
      return searchEntries(favItems, query, { specialty, limit: 200 });
    }
    if (subTab === "history") {
      const histItems = history
        .map((h) => entryMap.get(h.entryId))
        .filter((x): x is MedicalEntry => Boolean(x));
      return searchEntries(histItems, query, { specialty, limit: 120 });
    }
    if (subTab === "term" || subTab === "drug") {
      return searchEntries(entries, query, { kind: subTab, specialty, limit: 150 });
    }
    return searchEntries(entries, query, { kind: "all", specialty, limit: 150 });
  }, [entries, entryMap, favorites, history, query, specialty, subTab]);

  const flashcardDeck = useMemo(() => {
    const pool =
      favorites.length >= 3
        ? favorites.map((id) => entryMap.get(id)).filter((x): x is MedicalEntry => Boolean(x))
        : entries.filter((e) => specialty === "all" || e.specialty === specialty);
    return pool.slice(0, 100);
  }, [entries, entryMap, favorites, specialty]);

  const currentCard = flashcardDeck[cardIndex % Math.max(1, flashcardDeck.length)] || null;
  const knownCount = Object.values(flashcards).filter((f) => f.status === "known").length;
  const reviewCount = Object.values(flashcards).filter((f) => f.status === "review").length;

  const selectedEntry = useMemo(() => {
    if (selectedEntryId && entryMap.has(selectedEntryId)) {
      return entryMap.get(selectedEntryId)!;
    }
    return results[0] || entries[0] || null;
  }, [selectedEntryId, entryMap, results, entries]);

  const handleRowClick = (entry: MedicalEntry) => {
    onSelectEntry(entry);
    setMobileDrawerOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportMessage(null);
    try {
      const text = await file.text();
      const parsed = parseImportedFile(text, file.name);
      if (parsed.length === 0) {
        setImportError(
          lang === "ar"
            ? "لم يتم العثور على صفوف صالحة داخل الملف."
            : "No valid entries found in the file."
        );
        return;
      }
      await onImportEntries(parsed);
      setImportMessage(
        lang === "ar"
          ? `تم استيراد ${parsed.length} مدخلاً وحفظها محلياً بدون إنترنت.`
          : `Imported ${parsed.length} entries into offline storage.`
      );
    } catch {
      setImportError(
        lang === "ar"
          ? "تعذر قراءة الملف. تأكد من سلامة صيغة JSON أو CSV."
          : "Failed to parse file. Please verify valid JSON or CSV formatting."
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    triggerDownload(JSON.stringify(entries, null, 2), "medlex-entries.json", "application/json");
  };

  const handleExportCsv = () => {
    triggerDownload("\uFEFF" + entriesToCsv(entries), "medlex-entries.csv", "text/csv;charset=utf-8");
  };

  const tabs: Array<{ id: SubTab; label: string }> = [
    { id: "all", label: copy.encyclopedia.all },
    { id: "term", label: copy.encyclopedia.terms },
    { id: "drug", label: copy.encyclopedia.drugs },
    { id: "favorites", label: copy.encyclopedia.favorites },
    { id: "history", label: copy.encyclopedia.history },
    { id: "flashcards", label: copy.encyclopedia.flashcards },
  ];

  const termsCount = useMemo(() => entries.filter((e) => e.kind === "term").length, [entries]);
  const drugsCount = useMemo(() => entries.filter((e) => e.kind === "drug").length, [entries]);

  return (
    <div className="space-y-6">
      {/* Header + Search */}
      <div className="flex flex-col gap-4 border-b border-[#E2E5E3] dark:border-[#1F2421] pb-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
              {copy.encyclopedia.title}
            </h1>
            <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] max-w-2xl">
              {copy.encyclopedia.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A4F4C] dark:text-[#B0B5B2] pt-1 tabular-nums">
              <span className="font-semibold text-[#0A0A0A] dark:text-white">
                {copy.encyclopedia.totalCount(entries.length)}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {termsCount} {copy.encyclopedia.terms}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {drugsCount} {copy.encyclopedia.drugs}
              </span>
              <span aria-hidden="true">·</span>
              <span>{copy.encyclopedia.unreviewed}</span>
            </div>
          </div>

          {/* Import / Export Toolbar */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv,application/json,text/csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#0B8F4D] text-white hover:bg-[#08723D] transition-colors whitespace-nowrap shrink-0"
            >
              <Upload className="w-3.5 h-3.5" />
              {copy.encyclopedia.importBtn}
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {copy.encyclopedia.exportJson}
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              {copy.encyclopedia.exportCsv}
            </button>
            <button
              type="button"
              onClick={onResetDb}
              title={copy.encyclopedia.resetDb}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28] transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              {copy.controls.reset}
            </button>
          </div>
        </div>

        {(importMessage || importError) && (
          <div
            className={`text-xs px-3.5 py-2.5 rounded-lg border flex items-center justify-between gap-2 ${
              importError
                ? "border-[#0A0A0A] dark:border-white bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white font-semibold"
                : "border-[#0B8F4D] bg-[#EBF6F0] dark:bg-[#0B2A1A] text-[#0A0A0A] dark:text-white font-medium"
            }`}
          >
            <span>{importError || importMessage}</span>
            <button
              type="button"
              onClick={() => {
                setImportMessage(null);
                setImportError(null);
              }}
              aria-label={copy.controls.close}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search Input + Specialty Filter */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4A4F4C] dark:text-[#B0B5B2] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={copy.encyclopedia.searchPlaceholder}
              className="w-full min-h-[44px] ps-10 pe-9 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#0D0F0E] text-sm text-[#0A0A0A] dark:text-white placeholder:text-[#6B716D] dark:placeholder:text-[#8E9590]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={copy.controls.clear}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 p-1 text-[#4A4F4C] dark:text-[#B0B5B2] hover:text-[#0A0A0A] dark:hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={specialty}
            onChange={(e) => {
              setSpecialty(e.target.value);
              setCardIndex(0);
              setIsFlipped(false);
            }}
            aria-label={copy.encyclopedia.specialty}
            className="min-h-[44px] px-3.5 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#0D0F0E] text-sm text-[#0A0A0A] dark:text-white sm:w-56"
          >
            <option value="all">{copy.encyclopedia.specialtyAll}</option>
            {SPECIALTIES.map((sp) => (
              <option key={sp.key} value={sp.key}>
                {lang === "ar" ? sp.ar : sp.en}
              </option>
            ))}
          </select>
        </div>

        {/* Segmented Sub-Navigation */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F6F7F6] dark:bg-[#0D0F0E] rounded-lg w-fit max-w-full overflow-x-auto">
          {tabs.map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? "bg-[#0B8F4D] text-white"
                    : "text-[#0A0A0A] dark:text-white hover:bg-white dark:hover:bg-[#171B19]"
                }`}
              >
                {tab.label}
                {tab.id === "favorites" && favorites.length > 0 ? ` (${favorites.length})` : ""}
              </button>
            );
          })}
        </div>
      </div>

      {/* Flashcards Mode */}
      {subTab === "flashcards" ? (
        <div className="max-w-2xl mx-auto py-4 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4A4F4C] dark:text-[#B0B5B2] tabular-nums">
            <span>
              {flashcardDeck.length > 0 ? `${(cardIndex % flashcardDeck.length) + 1} / ${flashcardDeck.length}` : "0 / 0"}
            </span>
            <span>
              {copy.encyclopedia.known}: <strong className="text-[#0B8F4D]">{knownCount}</strong>
              {" · "}
              {copy.encyclopedia.needReview}: <strong className="text-[#0A0A0A] dark:text-white">{reviewCount}</strong>
            </span>
          </div>

          {currentCard ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((f) => !f)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setIsFlipped((f) => !f);
                }
              }}
              className="min-h-[290px] border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#0D0F0E] rounded-xl p-6 sm:p-8 flex flex-col justify-between transition-transform duration-150 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between text-xs text-[#4A4F4C] dark:text-[#B0B5B2]">
                <span>
                  {lang === "ar" ? currentCard.specialtyAr : currentCard.specialty}
                  {" · "}
                  {copy.encyclopedia.unreviewed}
                </span>
                <span>{copy.encyclopedia.flipCard}</span>
              </div>

              {!isFlipped ? (
                <div className="my-auto text-center space-y-3 py-6">
                  <div className="text-3xl sm:text-4xl font-bold dir-ltr text-[#0A0A0A] dark:text-white">
                    {currentCard.english}
                  </div>
                  {currentCard.abbreviation && (
                    <div className="font-mono text-sm text-[#0B8F4D] dir-ltr">
                      {currentCard.abbreviation}
                    </div>
                  )}
                  <div className="font-mono text-xs text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr">
                    {currentCard.phonetic}
                  </div>
                </div>
              ) : (
                <div className="my-auto space-y-3 py-4 text-start">
                  <div className="text-2xl font-bold text-[#0B8F4D] dir-rtl text-start">
                    {currentCard.arabic}
                  </div>
                  <p className="text-sm leading-relaxed text-[#0A0A0A] dark:text-white dir-rtl text-start">
                    {currentCard.kind === "drug"
                      ? currentCard.indicationsAr || currentCard.definitionAr
                      : currentCard.definitionAr}
                  </p>
                  <p className="text-sm leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                    {currentCard.kind === "drug"
                      ? currentCard.indicationsEn || currentCard.definitionEn
                      : currentCard.definitionEn}
                  </p>
                </div>
              )}

              <div className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2] text-center">
                {lang === "ar" ? "اضغط على البطاقة لإظهار/إخفاء الإجابة" : "Tap card to reveal or hide answer"}
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-sm text-[#4A4F4C] dark:text-[#B0B5B2]">
              {copy.encyclopedia.noResults}
            </div>
          )}

          {currentCard && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCardIndex((i) => (i - 1 + flashcardDeck.length) % flashcardDeck.length);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#F6F7F6] dark:bg-[#171B19] text-sm font-medium text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28]"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
                {copy.encyclopedia.prevCard}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onMarkFlashcard(currentCard.id, "review");
                    setIsFlipped(false);
                    setCardIndex((i) => (i + 1) % flashcardDeck.length);
                  }}
                  className="min-h-[44px] px-4 rounded-lg border border-[#0A0A0A] dark:border-white text-sm font-semibold text-[#0A0A0A] dark:text-white hover:bg-[#F6F7F6] dark:hover:bg-[#171B19]"
                >
                  {copy.encyclopedia.needReview}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onMarkFlashcard(currentCard.id, "known");
                    setIsFlipped(false);
                    setCardIndex((i) => (i + 1) % flashcardDeck.length);
                  }}
                  className="min-h-[44px] px-4 rounded-lg bg-[#0B8F4D] text-white text-sm font-semibold hover:bg-[#08723D]"
                >
                  {copy.encyclopedia.known}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsFlipped(false);
                  setCardIndex((i) => (i + 1) % flashcardDeck.length);
                }}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-[#F6F7F6] dark:bg-[#171B19] text-sm font-medium text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28]"
              >
                {copy.encyclopedia.nextCard}
                <ChevronLeft className="w-4 h-4 rtl:rotate-0 ltr:rotate-180" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Master-Detail Encyclopedia Grid */
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_460px] gap-6 items-start">
          {/* Entries List */}
          <div className="space-y-3 min-w-0">
            <div className="flex items-center justify-between text-xs text-[#4A4F4C] dark:text-[#B0B5B2] tabular-nums">
              <span>{copy.encyclopedia.resultsCount(results.length)}</span>
              <span>{copy.encyclopedia.unreviewedNotice}</span>
            </div>

            {results.length === 0 ? (
              <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-10 text-center text-sm text-[#4A4F4C] dark:text-[#B0B5B2] bg-white dark:bg-[#0D0F0E]">
                {subTab === "favorites"
                  ? copy.encyclopedia.noFavorites
                  : subTab === "history"
                  ? copy.encyclopedia.noHistory
                  : copy.encyclopedia.noResults}
              </div>
            ) : (
              <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl bg-white dark:bg-[#0D0F0E] divide-y divide-[#E2E5E3] dark:divide-[#1F2421] overflow-hidden">
                {results.map((entry) => {
                  const active = selectedEntry?.id === entry.id;
                  const fav = favoriteSet.has(entry.id);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => handleRowClick(entry)}
                      className={`w-full text-start px-4 py-3.5 transition-colors flex items-start justify-between gap-3 ${
                        active
                          ? "bg-[#EBF6F0] dark:bg-[#0B2A1A]"
                          : "hover:bg-[#F6F7F6] dark:hover:bg-[#141715]"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                          <span className="font-bold text-sm text-[#0A0A0A] dark:text-white dir-ltr">
                            {entry.english}
                          </span>
                          {entry.abbreviation && (
                            <span className="font-mono text-xs text-[#0B8F4D] dir-ltr">
                              {entry.abbreviation}
                            </span>
                          )}
                          <span className="font-semibold text-sm text-[#0B8F4D] dir-rtl">
                            {entry.arabic}
                          </span>
                        </div>
                        <p className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2] mt-1 line-clamp-1">
                          {lang === "ar" ? entry.definitionAr : entry.definitionEn}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#4A4F4C] dark:text-[#B0B5B2] mt-1">
                          <span>{entry.kind === "drug" ? copy.encyclopedia.drugs : copy.encyclopedia.terms}</span>
                          <span aria-hidden="true">·</span>
                          <span>{lang === "ar" ? entry.specialtyAr : entry.specialty}</span>
                          <span aria-hidden="true">·</span>
                          <span>{copy.encyclopedia.unreviewed}</span>
                        </div>
                      </div>

                      {fav && (
                        <Bookmark className="w-4 h-4 text-[#0B8F4D] fill-[#0B8F4D] shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop Detail Column */}
          <div className="hidden lg:block sticky top-20">
            {selectedEntry && (
              <EntryDetailView
                entry={selectedEntry}
                lang={lang}
                isFavorite={favoriteSet.has(selectedEntry.id)}
                onToggleFavorite={onToggleFavorite}
                onAskAssistant={onAskAssistant}
                onTranslateEntry={onTranslateEntry}
              />
            )}
          </div>
        </div>
      )}

      {/* Mobile Detail Sheet */}
      {mobileDrawerOpen && selectedEntry && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/60 flex items-end justify-center"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0D0F0E] rounded-t-2xl p-3"
            onClick={(e) => e.stopPropagation()}
          >
            <EntryDetailView
              entry={selectedEntry}
              lang={lang}
              isFavorite={favoriteSet.has(selectedEntry.id)}
              onToggleFavorite={onToggleFavorite}
              onAskAssistant={(item) => {
                setMobileDrawerOpen(false);
                onAskAssistant(item);
              }}
              onTranslateEntry={(item) => {
                setMobileDrawerOpen(false);
                onTranslateEntry(item);
              }}
              onClose={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
