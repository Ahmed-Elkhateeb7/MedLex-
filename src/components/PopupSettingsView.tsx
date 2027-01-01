import { Bell, Layers, TextSelect } from "lucide-react";
import type { Language, PopupSettings } from "../types";
import { t } from "../i18n";

interface PopupSettingsViewProps {
  settings: PopupSettings;
  lang: Language;
  onChange: (next: PopupSettings) => void;
  onOpenQuickLookup: () => void;
  onPreviewPeriodicTerm: () => void;
}

const INTERVAL_OPTIONS = [
  { sec: 15, ar: "15 ثانية (تجربة سريعة)", en: "15 sec (quick preview)" },
  { sec: 60, ar: "كل دقيقة", en: "Every 1 min" },
  { sec: 300, ar: "كل 5 دقائق", en: "Every 5 min" },
  { sec: 900, ar: "كل 15 دقيقة", en: "Every 15 min" },
  { sec: 1800, ar: "كل 30 دقيقة", en: "Every 30 min" },
];

export function PopupSettingsView({
  settings,
  lang,
  onChange,
  onOpenQuickLookup,
  onPreviewPeriodicTerm,
}: PopupSettingsViewProps) {
  const copy = t(lang);

  const update = (patch: Partial<PopupSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div className="border-b border-[#E2E5E3] dark:border-[#1F2421] pb-4 space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
          {copy.popup.title}
        </h1>
        <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] max-w-2xl">
          {copy.popup.subtitle}
        </p>
      </div>

      {/* Mode Controls */}
      <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl bg-white dark:bg-[#0D0F0E] divide-y divide-[#E2E5E3] dark:divide-[#1F2421]">
        {/* 1. Floating Bubble */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EBF6F0] dark:bg-[#0B2A1A] text-[#0B8F4D] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                {copy.popup.bubbleTitle}
              </h2>
              <p className="font-mono text-xs text-[#0B8F4D] dir-ltr text-start">
                {copy.popup.bubblePerm}
              </p>
              <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] leading-relaxed">
                {copy.popup.bubbleDesc}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={onOpenQuickLookup}
                  className="text-xs font-semibold text-[#0B8F4D] hover:underline"
                >
                  {copy.popup.openQuick}
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.bubbleEnabled}
            onClick={() => update({ bubbleEnabled: !settings.bubbleEnabled })}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start ${
              settings.bubbleEnabled
                ? "bg-[#0B8F4D] text-white hover:bg-[#08723D]"
                : "bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28]"
            }`}
          >
            {settings.bubbleEnabled ? (lang === "ar" ? "مُفعّل" : "Enabled") : (lang === "ar" ? "متوقف" : "Off")}
          </button>
        </div>

        {/* 2. Selection Menu */}
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#EBF6F0] dark:bg-[#0B2A1A] text-[#0B8F4D] flex items-center justify-center shrink-0">
              <TextSelect className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                {copy.popup.selectionTitle}
              </h2>
              <p className="font-mono text-xs text-[#0B8F4D] dir-ltr text-start">
                {copy.popup.selectionPerm}
              </p>
              <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] leading-relaxed">
                {copy.popup.selectionDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={settings.selectionMenuEnabled}
            onClick={() => update({ selectionMenuEnabled: !settings.selectionMenuEnabled })}
            className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start ${
              settings.selectionMenuEnabled
                ? "bg-[#0B8F4D] text-white hover:bg-[#08723D]"
                : "bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28]"
            }`}
          >
            {settings.selectionMenuEnabled ? (lang === "ar" ? "مُفعّل" : "Enabled") : (lang === "ar" ? "متوقف" : "Off")}
          </button>
        </div>

        {/* 3. Periodic Flash Term */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#EBF6F0] dark:bg-[#0B2A1A] text-[#0B8F4D] flex items-center justify-center shrink-0">
                <Bell className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-bold text-[#0A0A0A] dark:text-white">
                  {copy.popup.periodicTitle}
                </h2>
                <p className="font-mono text-xs text-[#0B8F4D] dir-ltr text-start">
                  {copy.popup.periodicPerm}
                </p>
                <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] leading-relaxed">
                  {copy.popup.periodicDesc}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={settings.periodicEnabled}
              onClick={() => update({ periodicEnabled: !settings.periodicEnabled })}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 self-start ${
                settings.periodicEnabled
                  ? "bg-[#0B8F4D] text-white hover:bg-[#08723D]"
                  : "bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28]"
              }`}
            >
              {settings.periodicEnabled ? (lang === "ar" ? "مُفعّل" : "Enabled") : (lang === "ar" ? "متوقف" : "Off")}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-4 ps-0 sm:ps-13 pt-1">
            <label className="flex items-center gap-2 text-xs font-medium text-[#0A0A0A] dark:text-white">
              <span>{copy.popup.interval}:</span>
              <select
                value={settings.periodicIntervalSec}
                onChange={(e) => update({ periodicIntervalSec: Number(e.target.value) })}
                className="min-h-[40px] px-3 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#141715] text-xs"
              >
                {INTERVAL_OPTIONS.map((opt) => (
                  <option key={opt.sec} value={opt.sec}>
                    {lang === "ar" ? opt.ar : opt.en}
                  </option>
                ))}
              </select>
            </label>

            <label className="inline-flex items-center gap-2 text-xs text-[#0A0A0A] dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={settings.periodicFavoritesOnly}
                onChange={(e) => update({ periodicFavoritesOnly: e.target.checked })}
                className="w-4 h-4 accent-[#0B8F4D]"
              />
              <span>{copy.popup.favoritesOnly}</span>
            </label>

            <button
              type="button"
              onClick={onPreviewPeriodicTerm}
              className="min-h-[40px] px-3.5 rounded-lg border border-[#0B8F4D] text-xs font-semibold text-[#0B8F4D] hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors"
            >
              {copy.popup.previewNow}
            </button>
          </div>
        </div>
      </div>

      {/* Live Text Selection Sandbox */}
      <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 sm:p-6 bg-[#F6F7F6] dark:bg-[#0D0F0E] space-y-2">
        <h3 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
          {lang === "ar"
            ? "جرّب تحديد أي مصطلح هنا"
            : "Try highlighting any medical term below"}
        </h3>
        <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] leading-relaxed select-text">
          <span className="dir-ltr block text-start mb-2">
            Patient with uncontrolled Hypertension and Type 2 Diabetes Mellitus presented with Dyspnea and Pitting Edema. Current regimen includes Metformin, Lisinopril, and Atorvastatin. Rule out Pulmonary Embolism and Acute Kidney Injury.
          </span>
          <span className="dir-rtl block text-start">
            راجع المريض بشكوى ضيق التنفس والوذمة في الكاحلين مع تاريخ من ارتفاع ضغط الدم وداء السكري، ويستخدم حالياً ميتفورمين وأملوديبين وأتورفاستاتين.
          </span>
        </p>
      </div>
    </div>
  );
}
