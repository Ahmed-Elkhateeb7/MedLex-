import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import type { Language } from "../types";

interface OfflineBannerProps {
  lang: Language;
}

export function OfflineBanner({ lang }: OfflineBannerProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A] text-xs font-medium px-4 py-2 border-b border-[#1F2421] dark:border-[#E2E5E3]"
    >
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
        <WifiOff className="w-3.5 h-3.5 shrink-0" />
        <span>
          {lang === "ar"
            ? "وضع عدم الاتصال — الموسوعة والبيانات المحلية تعمل بشكل طبيعي."
            : "Offline mode — the encyclopedia and local database remain available."}
        </span>
      </div>
    </div>
  );
}
