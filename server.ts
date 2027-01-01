import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = "gemini-helium";

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes("API_KEY_INVALID") || raw.includes("PERMISSION_DENIED") || raw.includes("403")) {
    return {
      status: 403,
      message: "مفتاح Gemini API غير صالح أو غير مُفعّل. يرجى التحقق منه من لوحة Settings > Secrets.",
    };
  }
  if (raw.includes("RESOURCE_EXHAUSTED") || raw.includes("429")) {
    return {
      status: 429,
      message: "تم تجاوز حد الطلبات المؤقت لواجهة Gemini API. حاول مجدداً بعد قليل أو راجع باقة المفتاح.",
    };
  }
  return {
    status: 500,
    message: "تعذر إتمام الطلب عبر الخادم الوسيط. تأكد من الاتصال وحاول مرة أخرى.",
  };
}

function parseJsonSafe<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1)) as T;
      } catch {
        return fallback;
      }
    }
    return fallback;
  }
}

const app = express();
app.use(express.json({ limit: "12mb" }));

app.get("/api/health", (_req, res) => {
  const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY");
  res.json({ ok: true, aiConfigured: hasKey });
});

app.post("/api/translate", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "مفتاح Gemini API غير مهيأ على الخادم. يرجى ضبط GEMINI_API_KEY في لوحة Settings > Secrets.",
    });
  }

  const { text, direction } = req.body as {
    text?: unknown;
    direction?: unknown;
  };

  if (typeof text !== "string" || !text.trim()) {
    return res.status(400).json({ error: "يرجى إدخال نص طبي للترجمة." });
  }
  if (text.length > 8000) {
    return res.status(400).json({ error: "النص طويل جداً. الحد الأقصى 8000 حرف." });
  }

  const dir =
    direction === "en-ar" || direction === "ar-en" || direction === "auto"
      ? direction
      : "auto";

  const directionNote =
    dir === "en-ar"
      ? "Translate strictly from English to Modern Standard Medical Arabic."
      : dir === "ar-en"
      ? "Translate strictly from Arabic to precise clinical English."
      : "Detect whether the input is primarily Arabic or English, and translate into the other language (Arabic -> English, or English -> Arabic).";

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction: `You are MedLex, a clinical English-Arabic medical translator for doctors, pharmacists, and medical students.
${directionNote}
CRITICAL SAFETY RULES:
1. Preserve ALL drug generic/brand names verbatim in Latin script (or keep exact original spelling if already specified), e.g., Metformin, Amoxicillin-Clavulanate, Insulin Glargine. When translating EN->AR, you may keep the exact Latin drug name right next to the phrase without altering it.
2. Preserve ALL numerical dosages, strengths, frequencies, routes, and laboratory units EXACTLY as written (e.g., 500 mg, 10 mL, 2.5 mg/kg, BID, TID, QD, PRN, PO, IV, IM, SC, mmol/L, mg/dL, mmHg, bpm, SpO2 %). NEVER recalculate, convert, alter, or invent dosages.
3. If any medication name, abbreviation, or dose is ambiguous or looks corrupted, do NOT guess it—flag it clearly in the warnings array and preserve the original token verbatim.
4. Keep clinical tone accurate, concise, and faithful to the original report.
5. Output ONLY valid JSON matching the requested schema.`,
      input: text.trim(),
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            translation: {
              type: "string",
              description: "The translated medical text preserving all drug names, doses, and units.",
            },
            detectedSource: {
              type: "string",
              description: "Either 'en' or 'ar' or 'mixed'.",
            },
            preservedEntities: {
              type: "array",
              items: { type: "string" },
              description: "Exact drug names, dosages, frequencies, routes, and lab units kept verbatim.",
            },
            warnings: {
              type: "array",
              items: { type: "string" },
              description: "Any ambiguity or safety warnings in Arabic (empty if none).",
            },
            uncertaintyNote: {
              type: "string",
              description: "Brief note in Arabic if any phrase has multiple clinical interpretations, otherwise empty string.",
            },
          },
          required: ["translation", "detectedSource", "preservedEntities", "warnings", "uncertaintyNote"],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text, {
      translation: interaction.output_text?.trim() || "",
      detectedSource: dir === "ar-en" ? "ar" : dir === "en-ar" ? "en" : "mixed",
      preservedEntities: [] as string[],
      warnings: [] as string[],
      uncertaintyNote: "",
    });

    if (!parsed.translation) {
      return res.status(502).json({ error: "لم يُرجع النموذج ترجمة صالحة. حاول مرة أخرى." });
    }

    return res.json(parsed);
  } catch (err) {
    console.error("Translation API error:", err);
    const mapped = formatGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post("/api/scan", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "مفتاح Gemini API غير مهيأ على الخادم. يرجى ضبط GEMINI_API_KEY في لوحة Settings > Secrets.",
    });
  }

  const { imageBase64, mimeType, targetLang } = req.body as {
    imageBase64?: unknown;
    mimeType?: unknown;
    targetLang?: unknown;
  };

  if (typeof imageBase64 !== "string" || !imageBase64.trim()) {
    return res.status(400).json({ error: "يرجى اختيار صورة أو التقاطها أولاً." });
  }
  const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  const safeMime =
    typeof mimeType === "string" && allowedMimes.includes(mimeType)
      ? mimeType
      : "image/jpeg";

  if (imageBase64.length > 10_000_000) {
    return res.status(400).json({ error: "حجم الصورة كبير جداً. يرجى اختيار صورة أصغر من 7 ميجابايت." });
  }

  const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");
  const destLang = targetLang === "en" ? "English" : "Arabic";

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      generation_config: { thinking_level: "medium" },
      system_instruction: `You are MedLex's strict medical document & prescription OCR analyst.
Analyze the provided image (printed text, Arabic medical notes, English reports, or handwritten prescriptions).
ABSOLUTE SAFETY RULES — NEVER VIOLATE:
1. For ANY word, letter, number, drug name, concentration, or handwriting stroke that is blurry, ambiguous, cut off, or not 100% clearly legible, write EXACTLY: غير مقروء
2. NEVER guess, autocomplete, or infer a drug name or dosage from context (even if you think you recognize half a word). Better to write "غير مقروء" than risk a medication error.
3. Preserve all clearly legible drug names, numbers, strengths, frequencies, and units verbatim.
4. Translate the legible portions into ${destLang}, keeping every "غير مقروء" marker in its exact position and keeping drug names/doses/units unchanged.
5. Extract clearly legible medical terms and drug names into extractedTerms (exact substrings matching originalText so the app can highlight and link them to the offline dictionary).
6. If any visible patient-identifying information appears (name, national ID, MRN, phone), do NOT copy it into the output—replace it with "[بيانات مريض مخفية]" and mention it in safetyNotes.
7. Output ONLY valid JSON matching the schema.`,
      input: [
        {
          type: "image",
          mime_type: safeMime,
          data: cleanBase64,
        },
        {
          type: "text",
          text: `Read all medical text in this image carefully, replace any illegible/uncertain word with "غير مقروء", translate legible content into ${destLang} preserving drug names/dosages/units, and list extracted medical terms.`,
        },
      ],
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            originalText: {
              type: "string",
              description: "Transcribed text exactly as read, using 'غير مقروء' for every unclear word or dose.",
            },
            translation: {
              type: "string",
              description: "Translation into target language preserving 'غير مقروء', drug names, doses, and units.",
            },
            detectedLanguage: {
              type: "string",
              description: "Detected language(s): 'ar', 'en', or 'mixed'.",
            },
            extractedTerms: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  term: { type: "string", description: "Exact substring appearing in originalText." },
                  meaning: { type: "string", description: "Brief bilingual meaning or note." },
                  isDrug: { type: "boolean" },
                },
                required: ["term", "meaning", "isDrug"],
              },
            },
            illegibleCount: {
              type: "integer",
              description: "Number of 'غير مقروء' segments in originalText.",
            },
            safetyNotes: {
              type: "array",
              items: { type: "string" },
              description: "Concise Arabic safety warnings (e.g., handwriting risk, pharmacist verification required, hidden PII notice).",
            },
          },
          required: ["originalText", "translation", "detectedLanguage", "extractedTerms", "illegibleCount", "safetyNotes"],
        },
      },
    });

    const parsed = parseJsonSafe(interaction.output_text, {
      originalText: "",
      translation: "",
      detectedLanguage: "mixed",
      extractedTerms: [] as Array<{ term: string; meaning: string; isDrug: boolean }>,
      illegibleCount: 0,
      safetyNotes: ["يرجى التحقق اليدوي من النص الأصلي وعدم الاعتماد على القراءة الآلية لصرف الأدوية."],
    });

    if (!parsed.originalText && !parsed.translation) {
      return res.status(502).json({ error: "تعذر استخراج نص واضح من الصورة. تأكد من الإضاءة وجودة الصورة." });
    }

    return res.json(parsed);
  } catch (err) {
    console.error("Scan API error:", err);
    const mapped = formatGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

app.post("/api/assistant", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "مفتاح Gemini API غير مهيأ على الخادم. يرجى ضبط GEMINI_API_KEY في لوحة Settings > Secrets.",
    });
  }

  const { messages, mode, lang } = req.body as {
    messages?: unknown;
    mode?: unknown;
    lang?: unknown;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "يرجى إرسال رسالة صالحة." });
  }

  const safeMessages = messages
    .filter(
      (m): m is { role: "user" | "assistant"; content: string } =>
        Boolean(m) &&
        typeof m === "object" &&
        ((m as { role?: unknown }).role === "user" || (m as { role?: unknown }).role === "assistant") &&
        typeof (m as { content?: unknown }).content === "string" &&
        (m as { content: string }).content.trim().length > 0
    )
    .slice(-14)
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 4000) }));

  if (safeMessages.length === 0) {
    return res.status(400).json({ error: "لا توجد رسائل نصية صالحة." });
  }

  const modePrompt =
    mode === "compare"
      ? "Mode: Drug Comparison. Organize comparison clearly (Class, Mechanism, Main Indications, Key Contraindications/Interactions, Pregnancy Caution, Practical Distinctions). Never invent specific patient doses."
      : mode === "simplify"
      ? "Mode: Patient-Friendly Simplification. Explain in warm, clear, plain everyday language suitable for a patient, avoiding jargon (or defining every term in parentheses), and listing clear warning signs that warrant seeing a doctor."
      : mode === "quiz"
      ? "Mode: Medical Quiz & Active Recall. Create concise, clinically useful MCQs or short-answer flashcards with clear explanations for the correct answer after the question."
      : "Mode: Medical Term Explanation. Provide concise English/Arabic terminology, core definition, etiology/pathophysiology overview, etymology (prefix/root/suffix if applicable), and clinical pearl.";

  const replyLang = lang === "en" ? "Respond primarily in English with Arabic medical terms alongside when helpful." : "Respond primarily in clear Medical Arabic with exact English medical/drug terms alongside in parentheses.";

  const transcript = safeMessages
    .map((m) => (m.role === "user" ? `User: ${m.content}` : `Assistant: ${m.content}`))
    .join("\n\n");

  try {
    const interaction = await ai.interactions.create({
      model: MODEL,
      store: false,
      generation_config: { thinking_level: "low" },
      system_instruction: `You are MedLex Clinical Study Assistant, a bilingual medical reference assistant for doctors, pharmacists, and medical students.
${modePrompt}
${replyLang}
STRICT HONESTY & SAFETY RULES:
1. NEVER fabricate journal titles, article DOIs, guideline years, page numbers, or study statistics. Cite only general reference categories when relevant (e.g., "Standard pharmacology references such as BNF / Lexicomp / UpToDate — verify the latest edition directly").
2. Explicitly state uncertainty whenever evidence varies, dosing depends on patient factors (renal/hepatic function, age, pregnancy, weight), or you are not fully sure.
3. End with a single brief reminder that this information is for educational reference only and does not replace professional clinical judgment or prescribing decisions.
4. Keep formatting clean and scannable using short headings and bullet points (no giant walls of text).`,
      input: transcript,
    });

    const answer = interaction.output_text?.trim();
    if (!answer) {
      return res.status(502).json({ error: "لم يُرجع المساعد إجابة. يرجى إعادة المحاولة." });
    }

    return res.json({ reply: answer });
  } catch (err) {
    console.error("Assistant API error:", err);
    const mapped = formatGeminiError(err);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";
  const distDir = path.resolve(__dirname);

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const staticRoot = fs.existsSync(path.join(distDir, "index.html"))
      ? distDir
      : path.resolve(__dirname, "dist");
    app.use(express.static(staticRoot));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(staticRoot, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`MedLex server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
