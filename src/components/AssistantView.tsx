import { useEffect, useRef, useState } from "react";
import { Loader2, RotateCcw, Send, ShieldAlert } from "lucide-react";
import type { AssistantMode, ChatMessage, Language } from "../types";
import { t } from "../i18n";

interface AssistantViewProps {
  lang: Language;
  initialPrompt?: { text: string; mode: AssistantMode } | null;
  onConsumeInitialPrompt?: () => void;
}

const QUICK_PROMPTS: Record<AssistantMode, { ar: string[]; en: string[] }> = {
  explain: {
    ar: [
      "اشرح آلية وحدود تشخيص Pulmonary Embolism باختصار.",
      "ما معنى Hypokalemia وما علاماتها الأساسية؟",
    ],
    en: [
      "Briefly explain the core features of Pulmonary Embolism.",
      "Break down the etymology and meaning of Nephrolithiasis.",
    ],
  },
  compare: {
    ar: [
      "قارن بين Lisinopril و Losartan من حيث الفئة والموانع والحمل.",
      "قارن بين Omeprazole و Pantoprazole وتداخلهما مع Clopidogrel.",
    ],
    en: [
      "Compare Lisinopril vs. Losartan (class, contraindications, pregnancy).",
      "Compare Omeprazole vs. Pantoprazole regarding Clopidogrel interaction.",
    ],
  },
  simplify: {
    ar: [
      "اشرح لمريض السكري معنى HbA1c بلغة يومية بسيطة.",
      "بسّط معنى ارتفاع ضغط الدم وأهمية الالتزام بالدواء للمريض.",
    ],
    en: [
      "Explain HbA1c in plain, reassuring language for a patient.",
      "Simplify what heart failure means for a newly diagnosed patient.",
    ],
  },
  quiz: {
    ar: [
      "أعطني 3 أسئلة اختيار من متعدد في أدوية القلب مع الشرح.",
      "اختبرني بمصطلحات الطوارئ الطبية الأساسية.",
    ],
    en: [
      "Give me 3 MCQs on antihypertensive drugs with explanations.",
      "Quiz me on 3 core cardiology abbreviations and terms.",
    ],
  },
};

export function AssistantView({
  lang,
  initialPrompt,
  onConsumeInitialPrompt,
}: AssistantViewProps) {
  const copy = t(lang);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<AssistantMode>("explain");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textToSend: string, activeMode: AssistantMode) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: trimmed,
      mode: activeMode,
      timestamp: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const resp = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, content: m.content })),
          mode: activeMode,
          lang,
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || "Assistant request failed");
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply!,
          mode: activeMode,
          timestamp: Date.now(),
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : lang === "ar"
          ? "تعذر الحصول على رد المساعد."
          : "Failed to get assistant response."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPrompt) {
      setMode(initialPrompt.mode);
      setInput(initialPrompt.text);
      onConsumeInitialPrompt?.();
    }
  }, [initialPrompt, onConsumeInitialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const modes: Array<{ id: AssistantMode; label: string }> = [
    { id: "explain", label: copy.assistant.modes.explain },
    { id: "compare", label: copy.assistant.modes.compare },
    { id: "simplify", label: copy.assistant.modes.simplify },
    { id: "quiz", label: copy.assistant.modes.quiz },
  ];

  const starters = QUICK_PROMPTS[mode][lang];

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-5">
      <div className="border-b border-[#E2E5E3] dark:border-[#1F2421] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1.5">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] dark:text-white">
            {copy.assistant.title}
          </h1>
          <p className="text-sm text-[#4A4F4C] dark:text-[#B0B5B2]">
            {copy.assistant.subtitle}
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg bg-[#F6F7F6] dark:bg-[#171B19] text-xs font-semibold text-[#0A0A0A] dark:text-white hover:bg-[#E2E5E3] dark:hover:bg-[#262B28] self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {copy.assistant.newChat}
          </button>
        )}
      </div>

      {/* Mandatory Medical Disclaimer */}
      <div className="border border-[#0A0A0A] dark:border-white rounded-xl px-4 py-3 bg-[#F6F7F6] dark:bg-[#0D0F0E] flex items-center gap-2.5 text-xs font-medium text-[#0A0A0A] dark:text-white">
        <ShieldAlert className="w-4 h-4 shrink-0" />
        <span>{copy.assistant.disclaimer}</span>
      </div>

      {/* Mode Selector */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F6F7F6] dark:bg-[#0D0F0E] rounded-lg w-fit max-w-full">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`min-h-[38px] px-3.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === m.id
                ? "bg-[#0B8F4D] text-white"
                : "text-[#0A0A0A] dark:text-white hover:bg-white dark:hover:bg-[#171B19]"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Chat Viewport */}
      <div className="border border-[#E2E5E3] dark:border-[#1F2421] rounded-xl bg-white dark:bg-[#0D0F0E] min-h-[360px] max-h-[58vh] overflow-y-auto p-4 sm:p-5 space-y-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col justify-center gap-3 py-8">
            <p className="text-xs font-semibold text-[#4A4F4C] dark:text-[#B0B5B2]">
              {lang === "ar" ? "أمثلة سريعة لهذا الوضع:" : "Quick prompts for this mode:"}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starters.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void sendMessage(prompt, mode)}
                  className="text-start p-4 rounded-lg border border-[#E2E5E3] dark:border-[#1F2421] bg-[#F6F7F6] dark:bg-[#141715] text-sm text-[#0A0A0A] dark:text-white hover:border-[#0B8F4D] transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === "user";
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? "bg-[#0B8F4D] text-white"
                      : "bg-[#F6F7F6] dark:bg-[#141715] text-[#0A0A0A] dark:text-white border border-[#E2E5E3] dark:border-[#1F2421]"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            );
          })
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-medium bg-[#F6F7F6] dark:bg-[#141715] text-[#4A4F4C] dark:text-[#B0B5B2]">
              <Loader2 className="w-4 h-4 animate-spin text-[#0B8F4D]" />
              {copy.assistant.thinking}
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-lg border border-[#0A0A0A] dark:border-white text-xs font-medium text-[#0A0A0A] dark:text-white bg-[#F6F7F6] dark:bg-[#171B19]">
            {error}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input, mode);
        }}
        className="flex items-end gap-2"
      >
        <textarea
          rows={2}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void sendMessage(input, mode);
            }
          }}
          placeholder={copy.assistant.placeholder}
          className="flex-1 rounded-xl border border-[#E2E5E3] dark:border-[#1F2421] bg-white dark:bg-[#0D0F0E] px-4 py-3 text-sm text-[#0A0A0A] dark:text-white placeholder:text-[#6B716D] resize-none"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="min-h-[48px] px-5 rounded-xl bg-[#0B8F4D] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#08723D] disabled:opacity-50 disabled:cursor-not-allowed transition-colors shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>{copy.assistant.send}</span>
        </button>
      </form>
    </div>
  );
}
