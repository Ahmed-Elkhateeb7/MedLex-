import { useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Languages,
  MessageSquareText,
  X,
} from "lucide-react";
import type { Language, MedicalEntry } from "../types";
import { t } from "../i18n";
import { UNREVIEWED_SOURCE_EN } from "../data/specialties";

interface EntryDetailViewProps {
  entry: MedicalEntry;
  lang: Language;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onAskAssistant: (entry: MedicalEntry) => void;
  onTranslateEntry: (entry: MedicalEntry) => void;
  onClose?: () => void;
}

export function EntryDetailView({
  entry,
  lang,
  isFavorite,
  onToggleFavorite,
  onAskAssistant,
  onTranslateEntry,
  onClose,
}: EntryDetailViewProps) {
  const copy = t(lang);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const lines = [
      `${entry.english} — ${entry.arabic}`,
      `${copy.encyclopedia.pronunciation}: ${entry.phonetic}`,
      entry.kind === "drug"
        ? `${copy.encyclopedia.drugClass}: ${entry.drugClass || ""} (${entry.drugClassAr || ""})`
        : `${copy.encyclopedia.definition}: ${entry.definitionAr} / ${entry.definitionEn}`,
      `${copy.encyclopedia.source}: ${entry.source} (${copy.encyclopedia.unreviewed})`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard restriction
    }
  };

  const isDrug = entry.kind === "drug";

  return (
    <article className="bg-white dark:bg-[#0D0F0E] text-[#0A0A0A] dark:text-white border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 sm:p-6">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E5E3] dark:border-[#1F2421]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A4F4C] dark:text-[#B0B5B2] mb-2">
            <span className="font-semibold text-[#0B8F4D]">
              {isDrug ? copy.encyclopedia.drugs : copy.encyclopedia.terms}
            </span>
            <span aria-hidden="true">·</span>
            <span>{lang === "ar" ? entry.specialtyAr : entry.specialty}</span>
            {entry.abbreviation && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono dir-ltr">{entry.abbreviation}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-[#0A0A0A] dark:text-white">
              {copy.encyclopedia.unreviewed}
            </span>
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-[#0A0A0A] dark:text-white dir-ltr text-start">
            {entry.english}
          </h2>
          <p className="text-xl font-semibold text-[#0B8F4D] mt-1 dir-rtl text-start">
            {entry.arabic}
          </p>
          <p className="font-mono text-xs text-[#4A4F4C] dark:text-[#B0B5B2] mt-1.5 dir-ltr text-start tabular-nums">
            {entry.phonetic}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(entry.id)}
            aria-label={isFavorite ? copy.encyclopedia.removeFav : copy.encyclopedia.addFav}
            title={isFavorite ? copy.encyclopedia.removeFav : copy.encyclopedia.addFav}
            className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
              isFavorite
                ? "bg-[#0B8F4D] text-white hover:bg-[#08723D]"
                : "bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A]"
            }`}
          >
            {isFavorite ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copy.controls.copy}
            title={copy.controls.copy}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-[#0B8F4D]" /> : <Copy className="w-4 h-4" />}
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={copy.controls.close}
              className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Primary Action Strip */}
      <div className="flex flex-wrap items-center gap-2 py-3.5 border-b border-[#E2E5E3] dark:border-[#1F2421]">
        <button
          type="button"
          onClick={() => onAskAssistant(entry)}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold bg-[#0B8F4D] text-white hover:bg-[#08723D] transition-colors whitespace-nowrap shrink-0"
        >
          <MessageSquareText className="w-4 h-4" />
          {copy.encyclopedia.askAssistant}
        </button>
        <button
          type="button"
          onClick={() => onTranslateEntry(entry)}
          className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors whitespace-nowrap shrink-0"
        >
          <Languages className="w-4 h-4" />
          {copy.encyclopedia.translateIt}
        </button>
      </div>

      {/* Body Sections */}
      <div className="divide-y divide-[#E2E5E3] dark:divide-[#1F2421] text-sm">
        {isDrug ? (
          <>
            <section className="py-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2] mb-1">
                  {copy.encyclopedia.genericName}
                </h3>
                <p className="font-semibold dir-ltr text-start">{entry.genericName || entry.english}</p>
              </div>
              <div>
                <h3 className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2] mb-1">
                  {copy.encyclopedia.brandNames}
                </h3>
                <p className="dir-ltr text-start">
                  {entry.brandNames && entry.brandNames.length > 0 ? entry.brandNames.join(" · ") : "—"}
                </p>
              </div>
              <div className="sm:col-span-2">
                <h3 className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2] mb-1">
                  {copy.encyclopedia.drugClass}
                </h3>
                <p className="font-medium">{entry.drugClassAr || "—"}</p>
                {entry.drugClass && (
                  <p className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2] mt-0.5 dir-ltr text-start">
                    {entry.drugClass}
                  </p>
                )}
              </div>
            </section>

            <section className="py-4 space-y-1.5">
              <h3 className="text-xs font-semibold text-[#0B8F4D]">{copy.encyclopedia.indications}</h3>
              <p className="leading-relaxed dir-rtl text-start">{entry.indicationsAr || entry.definitionAr}</p>
              <p className="leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                {entry.indicationsEn || entry.definitionEn}
              </p>
            </section>

            <section className="py-4 space-y-1.5">
              <h3 className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                {copy.encyclopedia.contraindications}
              </h3>
              <p className="leading-relaxed dir-rtl text-start">{entry.contraindicationsAr || "—"}</p>
              <p className="leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                {entry.contraindicationsEn || "—"}
              </p>
            </section>

            <section className="py-4 space-y-1.5">
              <h3 className="text-xs font-semibold text-[#0A0A0A] dark:text-white">
                {copy.encyclopedia.interactions}
              </h3>
              <p className="leading-relaxed dir-rtl text-start">{entry.interactionsAr || "—"}</p>
              <p className="leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                {entry.interactionsEn || "—"}
              </p>
            </section>

            <section className="py-4 space-y-1.5 bg-[#F6F7F6] dark:bg-[#141715] -mx-5 sm:-mx-6 px-5 sm:px-6">
              <h3 className="text-xs font-bold text-[#0A0A0A] dark:text-white">
                {copy.encyclopedia.pregnancy}
              </h3>
              <p className="leading-relaxed font-medium dir-rtl text-start">
                {entry.pregnancyWarningAr || "—"}
              </p>
              <p className="leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                {entry.pregnancyWarningEn || "—"}
              </p>
            </section>
          </>
        ) : (
          <>
            <section className="py-4 space-y-2">
              <h3 className="text-xs font-semibold text-[#0B8F4D]">{copy.encyclopedia.definition}</h3>
              <p className="leading-relaxed font-medium dir-rtl text-start">{entry.definitionAr}</p>
              <p className="leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                {entry.definitionEn}
              </p>
            </section>

            {(entry.synonymsAr.length > 0 || entry.synonymsEn.length > 0) && (
              <section className="py-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
                  {copy.encyclopedia.synonyms}
                </h3>
                {entry.synonymsAr.length > 0 && (
                  <p className="dir-rtl text-start">{entry.synonymsAr.join(" · ")}</p>
                )}
                {entry.synonymsEn.length > 0 && (
                  <p className="text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                    {entry.synonymsEn.join(" · ")}
                  </p>
                )}
              </section>
            )}

            {entry.etymology &&
              (entry.etymology.prefix || entry.etymology.root || entry.etymology.suffix) && (
                <section className="py-4 space-y-2">
                  <h3 className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
                    {copy.encyclopedia.etymology}
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    {entry.etymology.prefix && (
                      <div className="bg-[#F6F7F6] dark:bg-[#171B19] rounded-lg p-3">
                        <div className="text-[#4A4F4C] dark:text-[#B0B5B2] mb-1">
                          {copy.encyclopedia.prefix}
                        </div>
                        <div className="font-mono font-medium dir-ltr text-start">
                          {entry.etymology.prefix}
                        </div>
                      </div>
                    )}
                    {entry.etymology.root && (
                      <div className="bg-[#F6F7F6] dark:bg-[#171B19] rounded-lg p-3">
                        <div className="text-[#4A4F4C] dark:text-[#B0B5B2] mb-1">
                          {copy.encyclopedia.root}
                        </div>
                        <div className="font-mono font-medium dir-ltr text-start">
                          {entry.etymology.root}
                        </div>
                      </div>
                    )}
                    {entry.etymology.suffix && (
                      <div className="bg-[#F6F7F6] dark:bg-[#171B19] rounded-lg p-3">
                        <div className="text-[#4A4F4C] dark:text-[#B0B5B2] mb-1">
                          {copy.encyclopedia.suffix}
                        </div>
                        <div className="font-mono font-medium dir-ltr text-start">
                          {entry.etymology.suffix}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

            {(entry.exampleAr || entry.exampleEn) && (
              <section className="py-4 space-y-1.5">
                <h3 className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
                  {copy.encyclopedia.example}
                </h3>
                {entry.exampleAr && <p className="leading-relaxed dir-rtl text-start">{entry.exampleAr}</p>}
                {entry.exampleEn && (
                  <p className="leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2] dir-ltr text-start">
                    {entry.exampleEn}
                  </p>
                )}
              </section>
            )}
          </>
        )}

        {/* Source Footer */}
        <section className="pt-4 text-xs text-[#4A4F4C] dark:text-[#B0B5B2] space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0A0A0A] dark:text-white">
              {copy.encyclopedia.source}:
            </span>
            <span>{lang === "ar" ? entry.source : UNREVIEWED_SOURCE_EN}</span>
          </div>
        </section>
      </div>
    </article>
  );
}
