import { useMemo, useRef, useState } from "react";
import { Camera, FileText, Loader2, ShieldAlert, Upload, X } from "lucide-react";
import type { Language, MedicalEntry, ScanResult } from "../types";
import { t } from "../i18n";
import { detectTermsInText, findExactOrBestMatch } from "../lib/search";

interface ScannerViewProps {
  entries: MedicalEntry[];
  lang: Language;
  onOpenEntry: (entry: MedicalEntry) => void;
}

function renderHighlightedText(
  text: string,
  terms: string[],
  onTermClick: (term: string) => void
) {
  if (!text) return null;
  const targets = Array.from(
    new Set(["غير مقروء", ...terms.filter((x) => x.trim().length >= 2)])
  ).sort((a, b) => b.length - a.length);

  if (targets.length === 0) return text;

  const escaped = targets.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const regex = new RegExp(`(${escaped.join("|")})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, idx) => {
    if (part === "غير مقروء") {
      return (
        <span
          key={idx}
          className="inline-block px-1.5 py-0.5 mx-0.5 rounded bg-[#0A0A0A] text-white dark:bg-white dark:text-[#0A0A0A] font-bold text-xs"
        >
          غير مقروء
        </span>
      );
    }
    const isMatched = targets.some((tgt) => tgt.toLowerCase() === part.toLowerCase());
    if (isMatched) {
      return (
        <button
          key={idx}
          type="button"
          onClick={() => onTermClick(part)}
          className="inline underline decoration-2 decoration-[#0B8F4D] bg-[#EBF6F0] dark:bg-[#0B2A1A] text-[#0A0A0A] dark:text-white px-1 rounded font-semibold hover:bg-[#0B8F4D] hover:text-white transition-colors"
        >
          {part}
        </button>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function ScannerView({ entries, lang, onOpenEntry }: ScannerViewProps) {
  const copy = t(lang);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [privacyConfirmed, setPrivacyConfirmed] = useState(false);
  const [targetLang, setTargetLang] = useState<"ar" | "en">(lang);
  const [cameraActive, setCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanResult | null>(null);

  // Offline pasted-text highlighter
  const [pasteText, setPasteText] = useState("");
  const [offlineAnalyzed, setOfflineAnalyzed] = useState<string | null>(null);

  const offlineHits = useMemo(() => {
    if (!offlineAnalyzed) return [];
    return detectTermsInText(entries, offlineAnalyzed);
  }, [entries, offlineAnalyzed]);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const startCamera = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError(
        lang === "ar"
          ? "الكاميرا غير متاحة في هذا المتصفح. استخدم زر «اختيار صورة من الجهاز»."
          : "Camera access is unavailable in this browser. Please use Choose Image."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setError(
        lang === "ar"
          ? "تم رفض إذن الكاميرا أو لا توجد كاميرا متصلة. يمكنك اختيار صورة من الجهاز."
          : "Camera permission was denied or no camera is available. You can upload an image instead."
      );
    }
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
    setImageDataUrl(dataUrl);
    setMimeType("image/jpeg");
    setResult(null);
    setPrivacyConfirmed(false);
    stopCamera();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (!file.type.startsWith("image/")) {
      setError(lang === "ar" ? "يرجى اختيار ملف صورة صالح." : "Please select a valid image file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setImageDataUrl(String(reader.result || ""));
      setMimeType(file.type || "image/jpeg");
      setResult(null);
      setPrivacyConfirmed(false);
    };
    reader.readAsDataURL(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAnalyze = async () => {
    if (!imageDataUrl) return;
    if (!privacyConfirmed) {
      setError(
        lang === "ar"
          ? "يرجى تأكيد إخفاء بيانات المريض قبل إرسال الصورة."
          : "Please confirm patient identifiers are hidden before analyzing."
      );
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType,
          targetLang,
        }),
      });
      const data = (await resp.json()) as ScanResult & { error?: string };
      if (!resp.ok) {
        throw new Error(data.error || "Scan failed");
      }
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
          ? "تعذر تحليل الصورة."
          : "Failed to analyze image."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTermClick = (term: string) => {
    const match = findExactOrBestMatch(entries, term);
    if (match) {
      onOpenEntry(match);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2E5E3] dark:border-[#1F2421] pb-4 space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
          {copy.scanner.title}
        </h1>
        <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2] max-w-2xl">
          {copy.scanner.subtitle}
        </p>
        <p className="text-xs font-semibold text-[#0A0A0A] dark:text-white pt-1">
          {copy.scanner.illegibleRule}
        </p>
      </div>

      {/* Patient Privacy Notice */}
      <div className="border border-[#0A0A0A] dark:border-white rounded-xl p-4 sm:p-5 bg-[#F6F7F6] dark:bg-[#0D0F0E] flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#0A0A0A] dark:text-white shrink-0 mt-0.5" />
        <div className="space-y-2 text-sm">
          <h2 className="font-bold text-[#0A0A0A] dark:text-white">
            {copy.scanner.privacyTitle}
          </h2>
          <p className="text-[#4A4F4C] dark:text-[#B0B5B2] leading-relaxed">
            {copy.scanner.privacyBody}
          </p>
        </div>
      </div>

      {/* Capture / Upload Zone */}
      <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 bg-white dark:bg-[#0D0F0E] space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B8F4D] text-white text-sm font-semibold hover:bg-[#08723D] transition-colors"
          >
            <Upload className="w-4 h-4" />
            {copy.scanner.uploadBtn}
          </button>

          {!cameraActive ? (
            <button
              type="button"
              onClick={startCamera}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#F6F7F6] dark:bg-[#171B19] text-[#0A0A0A] dark:text-white text-sm font-semibold hover:bg-[#EBF6F0] dark:hover:bg-[#0B2A1A] transition-colors"
            >
              <Camera className="w-4 h-4" />
              {copy.scanner.cameraBtn}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={capturePhoto}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg bg-[#0B8F4D] text-white text-sm font-semibold hover:bg-[#08723D]"
              >
                <Camera className="w-4 h-4" />
                {copy.scanner.captureBtn}
              </button>
              <button
                type="button"
                onClick={stopCamera}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] text-sm font-medium"
              >
                <X className="w-4 h-4" />
                {copy.controls.cancel}
              </button>
            </>
          )}

          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value === "en" ? "en" : "ar")}
            aria-label={copy.scanner.translated}
            className="min-h-[44px] px-3 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#141715] text-sm ms-auto"
          >
            <option value="ar">{lang === "ar" ? "ترجمة إلى العربية" : "Translate to Arabic"}</option>
            <option value="en">{lang === "ar" ? "ترجمة إلى الإنجليزية" : "Translate to English"}</option>
          </select>
        </div>

        {cameraActive && (
          <div className="overflow-hidden rounded-lg bg-black max-w-xl">
            <video ref={videoRef} playsInline muted className="w-full h-auto max-h-96 object-contain" />
          </div>
        )}

        {imageDataUrl && !cameraActive && (
          <div className="space-y-4">
            <div className="relative inline-block max-w-full">
              <img
                src={imageDataUrl}
                alt={lang === "ar" ? "صورة المستند الطبي المحددة" : "Selected medical document"}
                className="max-h-72 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setImageDataUrl(null);
                  setResult(null);
                  setPrivacyConfirmed(false);
                }}
                aria-label={copy.controls.clear}
                className="absolute top-2 end-2 w-8 h-8 rounded-lg bg-black/80 text-white flex items-center justify-center hover:bg-black"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium text-[#0A0A0A] dark:text-white cursor-pointer">
              <input
                type="checkbox"
                checked={privacyConfirmed}
                onChange={(e) => setPrivacyConfirmed(e.target.checked)}
                className="w-4 h-4 accent-[#0B8F4D]"
              />
              <span>{copy.scanner.confirmPrivacy}</span>
            </label>

            <div>
              <button
                type="button"
                disabled={loading || !privacyConfirmed}
                onClick={handleAnalyze}
                className="inline-flex items-center gap-2 min-h-[44px] px-5 rounded-lg bg-[#0B8F4D] text-white text-sm font-semibold hover:bg-[#08723D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
                {loading ? copy.scanner.analyzing : copy.scanner.analyzeBtn}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg border border-[#0A0A0A] dark:border-white bg-[#F6F7F6] dark:bg-[#171B19] text-sm font-medium text-[#0A0A0A] dark:text-white">
            {error}
          </div>
        )}
      </div>

      {/* Side-by-Side Result */}
      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 bg-white dark:bg-[#0D0F0E] space-y-2.5">
              <div className="flex items-center justify-between text-xs text-[#4A4F4C] dark:text-[#B0B5B2]">
                <span className="font-bold text-[#0A0A0A] dark:text-white">
                  {copy.scanner.original}
                </span>
                <span className="tabular-nums">
                  {lang === "ar"
                    ? `كلمات غير مقروءة: ${result.illegibleCount}`
                    : `Illegible words: ${result.illegibleCount}`}
                </span>
              </div>
              <div className="text-sm leading-relaxed whitespace-pre-wrap">
                {renderHighlightedText(
                  result.originalText,
                  result.extractedTerms.map((x) => x.term),
                  handleTermClick
                )}
              </div>
            </div>

            <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 bg-white dark:bg-[#0D0F0E] space-y-2.5">
              <div className="text-xs font-bold text-[#0B8F4D]">{copy.scanner.translated}</div>
              <div className="text-sm leading-relaxed whitespace-pre-wrap">
                {renderHighlightedText(
                  result.translation,
                  result.extractedTerms.map((x) => x.term),
                  handleTermClick
                )}
              </div>
            </div>
          </div>

          {result.extractedTerms.length > 0 && (
            <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 bg-white dark:bg-[#0D0F0E] space-y-3">
              <h3 className="text-xs font-bold text-[#0A0A0A] dark:text-white">
                {copy.scanner.detectedTerms}
              </h3>
              <div className="divide-y divide-[#E2E5E3] dark:divide-[#1F2421]">
                {result.extractedTerms.map((item, idx) => (
                  <div
                    key={`${item.term}-${idx}`}
                    className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm"
                  >
                    <div>
                      <span className="font-bold text-[#0A0A0A] dark:text-white">{item.term}</span>
                      <span className="text-[#4A4F4C] dark:text-[#B0B5B2] mx-2">·</span>
                      <span className="text-[#4A4F4C] dark:text-[#B0B5B2]">{item.meaning}</span>
                      {item.isDrug && (
                        <>
                          <span className="text-[#4A4F4C] dark:text-[#B0B5B2] mx-2">·</span>
                          <span className="text-xs font-semibold text-[#0B8F4D]">
                            {copy.encyclopedia.drugs}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleTermClick(item.term)}
                      className="text-xs font-semibold text-[#0B8F4D] hover:underline"
                    >
                      {copy.controls.openTerm}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.safetyNotes.length > 0 && (
            <div className="border border-[#0A0A0A] dark:border-white rounded-xl p-4 bg-[#F6F7F6] dark:bg-[#141715] space-y-1 text-xs">
              {result.safetyNotes.map((note, idx) => (
                <p key={idx} className="font-medium text-[#0A0A0A] dark:text-white">
                  • {note}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Offline Text Term Highlighting Tool */}
      <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl p-5 bg-white dark:bg-[#0D0F0E] space-y-3">
        <h2 className="text-sm font-bold text-[#0A0A0A] dark:text-white">
          {copy.scanner.offlinePasteTitle}
        </h2>
        <textarea
          rows={3}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder={
            lang === "ar"
              ? "الصق نصاً طبياً بالإنجليزية أو العربية لتظليل المصطلحات المعروفة محلياً..."
              : "Paste English or Arabic clinical text to highlight offline dictionary matches..."
          }
          className="w-full rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#141715] p-3 text-sm"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOfflineAnalyzed(pasteText.trim() || null)}
            className="min-h-[40px] px-4 rounded-lg bg-[#0A0A0A] dark:bg-white text-white dark:text-[#0A0A0A] text-xs font-semibold hover:opacity-90"
          >
            {copy.scanner.offlinePasteBtn}
          </button>
          {offlineAnalyzed && (
            <button
              type="button"
              onClick={() => {
                setPasteText("");
                setOfflineAnalyzed(null);
              }}
              className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-[#4A4F4C] dark:text-[#B0B5B2] hover:text-[#0A0A0A] dark:hover:text-white"
            >
              {copy.controls.clear}
            </button>
          )}
        </div>

        {offlineAnalyzed && (
          <div className="pt-2 space-y-2 border-t border-[#E2E5E3] dark:border-[#1F2421]">
            <p className="text-sm leading-relaxed">
              {renderHighlightedText(
                offlineAnalyzed,
                offlineHits.map((h) => h.match),
                handleTermClick
              )}
            </p>
            <p className="text-xs text-[#4A4F4C] dark:text-[#B0B5B2]">
              {lang === "ar"
                ? `تم العثور على ${offlineHits.length} مصطلح في الموسوعة المحلية.`
                : `Found ${offlineHits.length} offline encyclopedia matches.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
