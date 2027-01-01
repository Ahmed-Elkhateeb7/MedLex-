import { useEffect, useMemo, useRef, useState } from "react";
import { BookOpen, Search, X } from "lucide-react";
import type { Language, MedicalEntry, PopupSettings } from "../types";
import { t } from "../i18n";
import { searchEntries } from "../lib/search";

interface FloatingOverlaysProps {
  entries: MedicalEntry[];
  favorites: string[];
  lang: Language;
  settings: PopupSettings;
  quickOpen: boolean;
  onSetQuickOpen: (open: boolean) => void;
  periodicEntry: MedicalEntry | null;
  onDismissPeriodic: () => void;
  onOpenEntry: (entry: MedicalEntry) => void;
  onSendToTranslator: (text: string) => void;
}

export function FloatingOverlays({
  entries,
  favorites,
  lang,
  settings,
  quickOpen,
  onSetQuickOpen,
  periodicEntry,
  onDismissPeriodic,
  onOpenEntry,
  onSendToTranslator,
}: FloatingOverlaysProps) {
  const copy = t(lang);

  // Draggable bubble position
  const [pos, setPos] = useState({ x: 20, y: 120 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);

  // Mini lookup state
  const [quickQuery, setQuickQuery] = useState("");
  const quickResults = useMemo(() => {
    if (!quickQuery.trim()) return entries.slice(0, 6);
    return searchEntries(entries, quickQuery, { limit: 8 });
  }, [entries, quickQuery]);

  // Selection popup ("ترجم بـ MedLex")
  const [selectionInfo, setSelectionInfo] = useState<{ text: string; x: number; y: number } | null>(null);

  useEffect(() => {
    if (!settings.selectionMenuEnabled) {
      setSelectionInfo(null);
      return;
    }

    const handleSelection = () => {
      const sel = window.getSelection();
      const text = sel?.toString().trim() || "";
      if (!sel || !text || text.length < 2 || text.length > 140) {
        setSelectionInfo(null);
        return;
      }
      try {
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        if (rect.width === 0 && rect.height === 0) return;
        const clampedX = Math.min(Math.max(rect.left + rect.width / 2, 90), window.innerWidth - 90);
        const clampedY = Math.max(rect.top - 48, 64);
        setSelectionInfo({ text, x: clampedX, y: clampedY });
      } catch {
        setSelectionInfo(null);
      }
    };

    document.addEventListener("mouseup", handleSelection);
    document.addEventListener("touchend", handleSelection);
    return () => {
      document.removeEventListener("mouseup", handleSelection);
      document.removeEventListener("touchend", handleSelection);
    };
  }, [settings.selectionMenuEnabled]);

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) drag.moved = true;
    const nextX = Math.min(Math.max(12, drag.origX - dx), window.innerWidth - 68);
    const nextY = Math.min(Math.max(76, drag.origY - dy), window.innerHeight - 130);
    setPos({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && !drag.moved) {
      onSetQuickOpen(!quickOpen);
    }
  };

  const isFav = (id: string) => favorites.includes(id);

  return (
    <>
      {/* Text Selection Action ("ترجم بـ MedLex") */}
      {selectionInfo && (
        <div
          style={{
            position: "fixed",
            left: `${selectionInfo.x}px`,
            top: `${selectionInfo.y}px`,
            transform: "translateX(-50%)",
          }}
          className="z-[70] flex items-center gap-1 bg-[#0A0A0A] dark:bg-white text-white dark:text-[#0A0A0A] rounded-lg shadow-lg px-1.5 py-1"
        >
          <button
            type="button"
            onClick={() => {
              const chosen = selectionInfo.text;
              setSelectionInfo(null);
              const match = searchEntries(entries, chosen, { limit: 1 })[0];
              if (match) {
                onOpenEntry(match);
              } else {
                setQuickQuery(chosen);
                onSetQuickOpen(true);
              }
            }}
            className="px-2.5 py-1.5 text-xs font-semibold hover:text-[#0B8F4D] whitespace-nowrap"
          >
            {copy.popup.translateSelection}
          </button>
          <button
            type="button"
            onClick={() => {
              const chosen = selectionInfo.text;
              setSelectionInfo(null);
              onSendToTranslator(chosen);
            }}
            className="px-2 py-1.5 text-xs border-s border-white/20 dark:border-black/20 hover:text-[#0B8F4D] whitespace-nowrap"
          >
            {copy.nav.translator}
          </button>
        </div>
      )}

      {/* Draggable Floating Bubble */}
      {settings.bubbleEnabled && (
        <button
          type="button"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          aria-label="MedLex Quick Lookup Bubble"
          style={{
            position: "fixed",
            right: `${pos.x}px`,
            bottom: `${pos.y}px`,
            touchAction: "none",
          }}
          className="z-[60] w-14 h-14 rounded-full bg-[#0B8F4D] text-white shadow-lg flex items-center justify-center hover:bg-[#08723D] transition-colors border-2 border-white dark:border-black"
        >
          <BookOpen className="w-6 h-6" />
        </button>
      )}

      {/* Compact Quick Lookup Window */}
      {quickOpen && (
        <div className="fixed bottom-20 end-4 sm:end-6 z-[65] w-[calc(100vw-2rem)] max-w-sm bg-white dark:bg-[#0D0F0E] border border-[#0B8F4D] rounded-xl shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-[#0B8F4D] text-white">
            <span className="text-sm font-bold">MedLex — {copy.nav.popup}</span>
            <button
              type="button"
              onClick={() => onSetQuickOpen(false)}
              aria-label={copy.controls.close}
              className="p-1 rounded hover:bg-white/15"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#4A4F4C] dark:text-[#B0B5B2] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="search"
                autoFocus
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder={copy.encyclopedia.searchPlaceholder}
                className="w-full min-h-[40px] ps-9 pe-3 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#141715] text-xs text-[#0A0A0A] dark:text-white"
              />
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-[#E2E5E3] dark:divide-[#1F2421]">
              {quickResults.length === 0 ? (
                <div className="py-5 text-center space-y-2 text-xs text-[#4A4F4C] dark:text-[#B0B5B2]">
                  <p>{copy.encyclopedia.noResults}</p>
                  {quickQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        onSendToTranslator(quickQuery.trim());
                        onSetQuickOpen(false);
                      }}
                      className="text-[#0B8F4D] font-semibold hover:underline"
                    >
                      {copy.encyclopedia.translateIt}
                    </button>
                  )}
                </div>
              ) : (
                quickResults.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      onOpenEntry(entry);
                      onSetQuickOpen(false);
                    }}
                    className="w-full text-start py-2.5 px-1.5 hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-[#0A0A0A] dark:text-white dir-ltr truncate">
                        {entry.english}
                      </span>
                      <span className="text-xs font-semibold text-[#0B8F4D] dir-rtl shrink-0">
                        {entry.arabic}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#4A4F4C] dark:text-[#B0B5B2] mt-0.5 line-clamp-1">
                      {lang === "ar" ? entry.definitionAr : entry.definitionEn}
                    </p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Periodic Flash Term Reminder Card */}
      {periodicEntry && (
        <div className="fixed bottom-20 start-4 sm:start-6 z-[64] w-[calc(100vw-2rem)] max-w-xs bg-white dark:bg-[#0D0F0E] border border-[#0A0A0A] dark:border-white rounded-xl shadow-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] text-[#4A4F4C] dark:text-[#B0B5B2]">
            <span className="font-semibold text-[#0B8F4D]">
              {lang === "ar" ? "تذكير مراجعة" : "Review Reminder"}
              {isFav(periodicEntry.id) ? " · ★" : ""}
            </span>
            <button
              type="button"
              onClick={onDismissPeriodic}
              aria-label={copy.controls.close}
              className="p-0.5 hover:text-[#0A0A0A] dark:hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-sm font-bold dir-ltr text-start text-[#0A0A0A] dark:text-white">
            {periodicEntry.english}
          </div>
          <div className="text-sm font-semibold text-[#0B8F4D] dir-rtl text-start">
            {periodicEntry.arabic}
          </div>
          <p className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2] line-clamp-2">
            {lang === "ar" ? periodicEntry.definitionAr : periodicEntry.definitionEn}
          </p>
          <div className="pt-1 flex justify-end">
            <button
              type="button"
              onClick={() => {
                onOpenEntry(periodicEntry);
                onDismissPeriodic();
              }}
              className="text-xs font-semibold text-[#0B8F4D] hover:underline"
            >
              {copy.controls.openTerm}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
