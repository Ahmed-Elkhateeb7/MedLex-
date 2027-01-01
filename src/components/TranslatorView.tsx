import { useEffect, useMemo, useState } from "react";
import { ArrowLeftRight, Check, Copy, Loader2 } from "lucide-react";
import type {
  Language,
  MedicalEntry,
  TranslationHistoryItem,
  TranslationResult,
} from "../types";
import { t } from "../i18n";
import { detectTermsInText } from "../lib/search";

interface TranslatorViewProps {
  entries: MedicalEntry[];
  lang: Language;
  initialText?: string;
  onConsumeInitialText?: () => void;
  history: TranslationHistoryItem[];
  onSaveHistory: (item: TranslationHistoryItem) => void;
  onClearHistory: () => void;
  onOpenEntry: (entry: MedicalEntry) => void;
}

export function TranslatorView({
  entries,
  lang,
  initialText,
  onConsumeInitialText,
  history,
  onSaveHistory,
  onClearHistory,
  onOpenEntry,
}: TranslatorViewProps) {
  const copy = t(lang);
  const [direction, setDirection] = useState<"auto" | "en-ar" | "ar-en">("auto");
  const [sourceText, setSourceText] = useState("");
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialText) {
      setSourceText(initialText);
      setResult(null);
      setError(null);
      onConsumeInitialText?.();
    }
  }, [initialText, onConsumeInitialText]);

  const linkedEntries = useMemo(() => {
    const combined = `${sourceText} ${result?.translation || ""}`;
    if (combined.trim().length < 3) return [];
    return detectTermsInText(entries, combined).slice(0, 10);
  }, [entries, sourceText, result]);

  const handleTranslate = async () => {
    const trimmed = sourceText.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed, direction }),
      });
      const data = (await resp.json()) as TranslationResult & { error?: string };
      if (!resp.ok) {
        throw new Error(data.error || "Translation failed");
      }
      setResult(data);
      onSaveHistory({
        id: `tr-${Date.now()}`,
        sourceText: trimmed,
        translatedText: data.translation,
        direction,
        timestamp: Date.now(),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
          ? "تعذر إتمام الترجمة."
          : "Translation failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    if (direction === "en-ar") setDirection("ar-en");
    else if (direction === "ar-en") setDirection("en-ar");
    if (result?.translation) {
      setSourceText(result.translation);
      setResult(null);
    }
  };

  const handleCopy = async () => {
    if (!result?.translation) return;
    try {
      await navigator.clipboard.writeText(result.translation);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2E5E3] dark:border-[#1F2421] pb-4 space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
          {copy.translator.title}
        </h1>
        <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] max-w-2xl">
          {copy.translator.subtitle}
        </p>
      </div>

      {/* Direction Segmented Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#F6F7F6] dark:bg-[#0D0F0E] rounded-lg">
          {(
            [
              { id: "auto", label: copy.translator.auto },
              { id: "en-ar", label: copy.translator.enAr },
              { id: "ar-en", label: copy.translator.arEn },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDirection(opt.id)}
              className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                direction === opt.id
                  ? "bg-[#0B8F4D] text-white"
                  : "text-[#0A0A0A] dark:text-white hover:bg-white dark:hover:bg-[#171B19]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleSwap}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#F6F7F6] dark:bg-[#171B19] text-xs font-semibold text-[#0A0A0A] dark:text-white hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A]"
        >
          <ArrowLeftRight className="w-3.5 h-3.5" />
          {lang === "ar" ? "تبديل الاتجاه" : "Swap"}
        </button>
      </div>

      {/* Input / Output Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl bg-white dark:bg-[#0D0F0E] p-4 flex flex-col gap-3">
          <textarea
            rows={7}
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            placeholder={copy.translator.placeholder}
            className="w-full flex-1 resize-y bg-transparent text-sm leading-relaxed text-[#0A0A0A] dark:text-white placeholder:text-[#6B716D] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E5E3] dark:border-[#1F2421]">
            <button
              type="button"
              onClick={() => {
                setSourceText("");
                setResult(null);
                setError(null);
              }}
              className="text-xs font-medium text-[#4A4F4C] dark:text-[#B0B5B2] hover:text-[#0A0A0A] dark:hover:text-white"
            >
              {copy.controls.clear}
            </button>
            <button
              type="button"
              disabled={loading || !sourceText.trim()}
              onClick={handleTranslate}
              className="inline-flex items-center gap-2 min-h-[40px] px-5 rounded-lg bg-[#0B8F4D] text-white text-sm font-semibold hover:bg-[#08723D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? copy.translator.translating : copy.translator.translateBtn}
            </button>
          </div>
        </div>

        <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl bg-[#F6F7F6] dark:bg-[#0D0F0E] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#0B8F4D]">{copy.translator.outputLabel}</span>
              {result?.translation && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0A] dark:text-white hover:text-[#0B8F4D]"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-[#0B8F4D]" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? copy.controls.copied : copy.controls.copy}
                </button>
              )}
            </div>

            {error ? (
              <p className="text-sm font-medium text-[#0A0A0A] dark:text-white pt-2">{error}</p>
            ) : result?.translation ? (
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-[#0A0A0A] dark:text-white pt-1">
                {result.translation}
              </p>
            ) : (
              <p className="text-sm text-[#6B716D] dark:text-[#8E9590] pt-4">
                {lang === "ar"
                  ? "ستظهر الترجمة الطبية هنا مع الحفاظ على أسماء الأدوية والجرعات والوحدات كما هي."
                  : "Translated medical text appears here with drug names, doses, and units preserved verbatim."}
              </p>
            )}
          </div>

          {result && result.preservedEntities.length > 0 && (
            <div className="pt-3 border-t border-[#E2E5E3] dark:border-[#1F2421] space-y-1">
              <div className="text-[11px] font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
                {copy.translator.preservedLabel}
              </div>
              <p className="font-mono text-xs text-[#0A0A0A] dark:text-white dir-ltr text-start">
                {result.preservedEntities.join(" · ")}
              </p>
            </div>
          )}

          {result && (result.warnings.length > 0 || result.uncertaintyNote) && (
            <div className="pt-2 border-t border-[#E2E5E3] dark:border-[#1F2421] text-xs space-y-1 text-[#0A0A0A] dark:text-white">
              {result.uncertaintyNote && <p>• {result.uncertaintyNote}</p>}
              {result.warnings.map((w, i) => (
                <p key={i}>• {w}</p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Linked Offline Encyclopedia Entries */}
      {linkedEntries.length > 0 && (
        <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-4 sm:p-5 bg-white dark:bg-[#0D0F0E] space-y-3">
          <h2 className="text-xs font-bold text-[#0A0A0A] dark:text-white">
            {copy.translator.linkedLabel}
          </h2>
          <div className="divide-y divide-[#E2E5E3] dark:divide-[#1F2421]">
            {linkedEntries.map(({ entry }) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onOpenEntry(entry)}
                className="w-full py-2.5 text-start flex flex-wrap items-center justify-between gap-2 hover:text-[#0B8F4D] transition-colors"
              >
                <span className="text-sm font-semibold">
                  <span className="dir-ltr">{entry.english}</span>
                  <span className="mx-2 text-[#4A4F4C] dark:text-[#B0B5B2]">·</span>
                  <span className="text-[#0B8F4D]">{entry.arabic}</span>
                </span>
                <span className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2]">
                  {lang === "ar" ? entry.specialtyAr : entry.specialty}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Recent Translations */}
      {history.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
              {copy.translator.historyTitle}
            </h2>
            <button
              type="button"
              onClick={onClearHistory}
              className="text-xs font-medium text-[#4A4F4C] dark:text-[#B0B5B2] hover:text-[#0A0A0A] dark:hover:text-white"
            >
              {copy.controls.clear}
            </button>
          </div>
          <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl bg-white dark:bg-[#0D0F0E] divide-y divide-[#E2E5E3] dark:divide-[#1F2421]">
            {history.slice(0, 8).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSourceText(item.sourceText);
                  setDirection(item.direction);
                  setResult({
                    translation: item.translatedText,
                    detectedSource: item.direction,
                    preservedEntities: [],
                    warnings: [],
                    uncertaintyNote: "",
                  });
                }}
                className="w-full p-3.5 text-start hover:bg-[#F6F7F6] dark:hover:bg-[#141715] space-y-1"
              >
                <p className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2] line-clamp-1">
                  {item.sourceText}
                </p>
                <p className="text-sm font-medium text-[#0A0A0A] dark:text-white line-clamp-1">
                  {item.translatedText}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
