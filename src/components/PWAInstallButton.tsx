import { useState } from "react";
import { Download, X } from "lucide-react";
import type { Language } from "../types";
import { usePWAInstall } from "../hooks/usePWAInstall";

interface PWAInstallButtonProps {
  lang: Language;
}

export function PWAInstallButton({ lang }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <div className="pt-2 border-t border-[#E2E5E3] dark:border-[#1F2421]">
      {isInstallable ? (
        <button
          type="button"
          onClick={() => void install()}
          className="w-full min-h-[40px] px-3 rounded-lg bg-[#0B8F4D] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#08723D] transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === "ar" ? "تثبيت التطبيق على الجهاز" : "Install App"}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full min-h-[40px] px-3 rounded-lg border border-[#0B8F4D] text-[#0B8F4D] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === "ar" ? "تثبيت على iPhone / iPad" : "Install on iOS"}</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[80] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-xl bg-white dark:bg-[#0D0F0E] border border-[#E2E5E3] dark:border-[#1F2421] p-5 space-y-3 text-[#0A0A0A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {lang === "ar"
                  ? "تثبيت MedLex على iPhone / iPad"
                  : "Install MedLex on iPhone / iPad"}
              </h3>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={lang === "ar" ? "إغلاق" : "Close"}
                className="p-1 rounded hover:bg-[#F6F7F6] dark:hover:bg-[#171B19]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#4A4F4C] dark:text-[#B0B5B2]">
              {lang === "ar"
                ? "1. اضغط على زر المشاركة (Share) في شريط Safari.\n2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen)."
                : "1. Tap the Share button in the Safari toolbar.\n2. Select Add to Home Screen."}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full min-h-[40px] rounded-lg bg-[#0B8F4D] text-white text-xs font-semibold hover:bg-[#08723D]"
            >
              {lang === "ar" ? "حسناً" : "Close"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
