import { useCallback, useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Camera,
  Languages,
  Layers,
  MessageSquareText,
  Moon,
  Settings,
  Sun,
  X,
} from "lucide-react";
import type {
  AppTab,
  AssistantMode,
  FlashcardProgress,
  HistoryItem,
  Language,
  MedicalEntry,
  PopupSettings,
  ThemeMode,
  TranslationHistoryItem,
} from "./types";
import { getSeedEntries } from "./data/seedAll";
import {
  loadEntriesFromDB,
  localPrefs,
  resetDatabaseToSeed,
  saveEntriesBatch,
} from "./lib/db";
import { t } from "./i18n";
import { EncyclopediaView } from "./components/EncyclopediaView";
import { PopupSettingsView } from "./components/PopupSettingsView";
import { ScannerView } from "./components/ScannerView";
import { TranslatorView } from "./components/TranslatorView";
import { AssistantView } from "./components/AssistantView";
import { FloatingOverlays } from "./components/FloatingOverlays";
import { OfflineBanner } from "./components/OfflineBanner";
import { PWAInstallButton } from "./components/PWAInstallButton";

export default function App() {
  const [lang, setLang] = useState<Language>(() => localPrefs.getLang());
  const [theme, setTheme] = useState<ThemeMode>(() => localPrefs.getTheme());
  const [activeTab, setActiveTab] = useState<AppTab>("encyclopedia");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const settingsRef = useRef<HTMLDivElement>(null);

  const [entries, setEntries] = useState<MedicalEntry[]>(() => getSeedEntries());
  const [favorites, setFavorites] = useState<string[]>(() => localPrefs.getFavorites());
  const [history, setHistory] = useState<HistoryItem[]>(() => localPrefs.getHistory());
  const [flashcards, setFlashcards] = useState<FlashcardProgress>(() => localPrefs.getFlashcards());
  const [popupSettings, setPopupSettings] = useState<PopupSettings>(() =>
    localPrefs.getPopupSettings()
  );
  const [translationHistory, setTranslationHistory] = useState<TranslationHistoryItem[]>(() =>
    localPrefs.getTranslationHistory()
  );

  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [quickLookupOpen, setQuickLookupOpen] = useState(false);
  const [periodicEntry, setPeriodicEntry] = useState<MedicalEntry | null>(null);
  const [pendingTranslateText, setPendingTranslateText] = useState<string | undefined>(undefined);
  const [pendingAssistantPrompt, setPendingAssistantPrompt] = useState<{
    text: string;
    mode: AssistantMode;
  } | null>(null);

  const copy = t(lang);

  // Sync HTML dir/lang and theme class
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localPrefs.setLang(lang);
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localPrefs.setTheme(theme);
  }, [theme]);

  // Hydrate offline IndexedDB dictionary
  useEffect(() => {
    let active = true;
    const seed = getSeedEntries();
    loadEntriesFromDB(seed)
      .then((loaded) => {
        if (active && loaded.length > 0) {
          setEntries(loaded);
        }
      })
      .catch(() => {
        // fallback already set from seed
      });
    return () => {
      active = false;
    };
  }, []);

  // Close settings popover on outside click
  useEffect(() => {
    if (!settingsOpen) return;
    const onClick = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [settingsOpen]);

  const showRandomTerm = useCallback(() => {
    if (entries.length === 0) return;
    const pool =
      popupSettings.periodicFavoritesOnly && favorites.length > 0
        ? entries.filter((e) => favorites.includes(e.id))
        : entries;
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setPeriodicEntry(picked);
  }, [entries, favorites, popupSettings.periodicFavoritesOnly]);

  // Periodic flash-term timer
  useEffect(() => {
    if (!popupSettings.periodicEnabled) return;
    const ms = Math.max(15, popupSettings.periodicIntervalSec) * 1000;
    const timer = window.setInterval(showRandomTerm, ms);
    return () => window.clearInterval(timer);
  }, [popupSettings.periodicEnabled, popupSettings.periodicIntervalSec, showRandomTerm]);

  const handleSelectEntry = useCallback((entry: MedicalEntry) => {
    setSelectedEntryId(entry.id);
    setHistory((prev) => {
      const next = [{ entryId: entry.id, timestamp: Date.now() }, ...prev.filter((h) => h.entryId !== entry.id)].slice(0, 80);
      localPrefs.setHistory(next);
      return next;
    });
  }, []);

  const handleOpenEntryFromAnywhere = useCallback(
    (entry: MedicalEntry) => {
      handleSelectEntry(entry);
      setActiveTab("encyclopedia");
    },
    [handleSelectEntry]
  );

  const handleToggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      localPrefs.setFavorites(next);
      return next;
    });
  }, []);

  const handleMarkFlashcard = useCallback((id: string, status: "known" | "review") => {
    setFlashcards((prev) => {
      const next = { ...prev, [id]: { status, updatedAt: Date.now() } };
      localPrefs.setFlashcards(next);
      return next;
    });
  }, []);

  const handleImportEntries = useCallback(async (imported: MedicalEntry[]) => {
    await saveEntriesBatch(imported);
    setEntries((prev) => {
      const map = new Map<string, MedicalEntry>();
      for (const item of prev) map.set(item.id, item);
      for (const item of imported) map.set(item.id, item);
      return Array.from(map.values());
    });
  }, []);

  const handleResetDb = useCallback(async () => {
    const fresh = await resetDatabaseToSeed(getSeedEntries());
    setEntries(fresh);
    setSelectedEntryId(fresh[0]?.id || null);
  }, []);

  const handleUpdatePopupSettings = useCallback((next: PopupSettings) => {
    setPopupSettings(next);
    localPrefs.setPopupSettings(next);
  }, []);

  const handleAskAssistant = useCallback(
    (entry: MedicalEntry) => {
      const prompt =
        entry.kind === "drug"
          ? lang === "ar"
            ? `اشرح الدواء ${entry.english} (${entry.arabic}) بوضوح: فئته، دواعي استعماله، أهم موانعه وتداخلاته، وما يجب الحذر منه في الحمل.`
            : `Explain ${entry.english} (${entry.arabic}): drug class, main indications, key contraindications/interactions, and pregnancy precautions.`
          : lang === "ar"
          ? `اشرح المصطلح الطبي ${entry.english} (${entry.arabic}) مع أصل الكلمة ومثال سريري موجز.`
          : `Explain the medical term ${entry.english} (${entry.arabic}) including etymology and a brief clinical example.`;
      setPendingAssistantPrompt({ text: prompt, mode: "explain" });
      setActiveTab("assistant");
    },
    [lang]
  );

  const handleTranslateEntry = useCallback((entry: MedicalEntry) => {
    setPendingTranslateText(
      entry.kind === "drug"
        ? `${entry.english}: ${entry.indicationsEn || entry.definitionEn}`
        : `${entry.english}: ${entry.definitionEn}`
    );
    setActiveTab("translator");
  }, []);

  const handleSendToTranslator = useCallback((text: string) => {
    setPendingTranslateText(text);
    setActiveTab("translator");
  }, []);

  const handleSaveTranslationHistory = useCallback((item: TranslationHistoryItem) => {
    setTranslationHistory((prev) => {
      const next = [item, ...prev].slice(0, 40);
      localPrefs.setTranslationHistory(next);
      return next;
    });
  }, []);

  const handleClearTranslationHistory = useCallback(() => {
    setTranslationHistory([]);
    localPrefs.setTranslationHistory([]);
  }, []);

  const navItems: Array<{ id: AppTab; label: string; icon: typeof BookOpen }> = [
    { id: "encyclopedia", label: copy.nav.encyclopedia, icon: BookOpen },
    { id: "popup", label: copy.nav.popup, icon: Layers },
    { id: "scanner", label: copy.nav.scanner, icon: Camera },
    { id: "translator", label: copy.nav.translator, icon: Languages },
    { id: "assistant", label: copy.nav.assistant, icon: MessageSquareText },
  ];

  return (
    <div className="min-h-screen bg-white text-[#0A0A0A] dark:bg-black dark:text-white flex flex-col">
      {/* Strict 3-Zone Green Top Bar */}
      <header className="sticky top-0 z-40 bg-[#0B8F4D] text-white h-14 border-b border-[#08723D]">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab("encyclopedia")}
            className="text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {copy.appName}
          </button>

          {/* Zone 2: 5 Single-line Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium h-full">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`h-full px-1 inline-flex items-center whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? "border-white text-white font-semibold"
                      : "border-transparent text-white/85 hover:text-white hover:border-white/50"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Settings Control (Language & Theme Popover) */}
          <div className="relative shrink-0" ref={settingsRef}>
            <button
              type="button"
              onClick={() => setSettingsOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-white text-[#0A0A0A] text-xs font-semibold hover:bg-[#EBF6F0] transition-colors whitespace-nowrap shrink-0"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{copy.controls.settings}</span>
            </button>

            {settingsOpen && (
              <div className="absolute end-0 mt-2 w-64 rounded-xl border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#0D0F0E] text-[#0A0A0A] dark:text-white shadow-xl p-4 space-y-4 z-50">
                <div className="flex items-center justify-between pb-2 border-b border-[#E2E5E3] dark:border-[#1F2421]">
                  <span className="text-sm font-bold">{copy.controls.settings}</span>
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(false)}
                    aria-label={copy.controls.close}
                    className="p-1 rounded hover:bg-[#F6F7F6] dark:hover:bg-[#171B19]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Language Switch */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
                    {copy.controls.language}
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F6F7F6] dark:bg-[#171B19] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setLang("ar")}
                      className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                        lang === "ar" ? "bg-[#0B8F4D] text-white" : "hover:bg-white dark:hover:bg-[#0D0F0E]"
                      }`}
                    >
                      العربية
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang("en")}
                      className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                        lang === "en" ? "bg-[#0B8F4D] text-white" : "hover:bg-white dark:hover:bg-[#0D0F0E]"
                      }`}
                    >
                      English
                    </button>
                  </div>
                </div>

                {/* Theme Switch */}
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
                    {copy.controls.theme}
                  </div>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-[#F6F7F6] dark:bg-[#171B19] rounded-lg">
                    <button
                      type="button"
                      onClick={() => setTheme("light")}
                      className={`min-h-[36px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        theme === "light" ? "bg-[#0B8F4D] text-white" : "hover:bg-white dark:hover:bg-[#0D0F0E]"
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      {copy.controls.light}
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme("dark")}
                      className={`min-h-[36px] rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                        theme === "dark" ? "bg-[#0B8F4D] text-white" : "hover:bg-white dark:hover:bg-[#0D0F0E]"
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      {copy.controls.dark}
                    </button>
                  </div>
                </div>

                {/* In-App PWA Install Action */}
                <PWAInstallButton lang={lang} />

                {/* Developer Credit */}
                <div className="pt-3 border-t border-[#E2E5E3] dark:border-[#1F2421] text-center text-xs font-medium text-[#4A4F4C] dark:text-[#B0B5B2]">
                  تم تطوير البرنامج بواسطة احمد الخطيب
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Offline Connectivity Notice */}
      <OfflineBanner lang={lang} />

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 pb-24 lg:pb-10">
        {activeTab === "encyclopedia" && (
          <EncyclopediaView
            entries={entries}
            lang={lang}
            favorites={favorites}
            history={history}
            flashcards={flashcards}
            selectedEntryId={selectedEntryId}
            onSelectEntry={handleSelectEntry}
            onToggleFavorite={handleToggleFavorite}
            onMarkFlashcard={handleMarkFlashcard}
            onImportEntries={handleImportEntries}
            onResetDb={handleResetDb}
            onAskAssistant={handleAskAssistant}
            onTranslateEntry={handleTranslateEntry}
          />
        )}

        {activeTab === "popup" && (
          <PopupSettingsView
            settings={popupSettings}
            lang={lang}
            onChange={handleUpdatePopupSettings}
            onOpenQuickLookup={() => setQuickLookupOpen(true)}
            onPreviewPeriodicTerm={showRandomTerm}
          />
        )}

        {activeTab === "scanner" && (
          <ScannerView
            entries={entries}
            lang={lang}
            onOpenEntry={handleOpenEntryFromAnywhere}
          />
        )}

        {activeTab === "translator" && (
          <TranslatorView
            entries={entries}
            lang={lang}
            initialText={pendingTranslateText}
            onConsumeInitialText={() => setPendingTranslateText(undefined)}
            history={translationHistory}
            onSaveHistory={handleSaveTranslationHistory}
            onClearHistory={handleClearTranslationHistory}
            onOpenEntry={handleOpenEntryFromAnywhere}
          />
        )}

        {activeTab === "assistant" && (
          <AssistantView
            lang={lang}
            initialPrompt={pendingAssistantPrompt}
            onConsumeInitialPrompt={() => setPendingAssistantPrompt(null)}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden lg:block border-t border-[#E2E5E3] dark:border-[#1F2421] py-4 px-6 text-xs text-[#4A4F4C] dark:text-[#B0B5B2]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <span>MedLex — {copy.encyclopedia.unreviewedNotice}</span>
          <span>{copy.assistant.disclaimer}</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[58px] bg-white dark:bg-[#0D0F0E] border-t border-[#E2E5E3] dark:border-[#1F2421] grid grid-cols-5"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                active
                  ? "text-[#0B8F4D]"
                  : "text-[#4A4F4C] dark:text-[#B0B5B2]"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Overlays (Bubble, Quick Lookup, Selection Menu, Periodic Term) */}
      <FloatingOverlays
        entries={entries}
        favorites={favorites}
        lang={lang}
        settings={popupSettings}
        quickOpen={quickLookupOpen}
        onSetQuickOpen={setQuickLookupOpen}
        periodicEntry={periodicEntry}
        onDismissPeriodic={() => setPeriodicEntry(null)}
        onOpenEntry={handleOpenEntryFromAnywhere}
        onSendToTranslator={handleSendToTranslator}
      />
    </div>
  );
}
