import type { Language } from "./types";

export function t(lang: Language) {
  const ar = lang === "ar";
  return {
    appName: "MedLex",
    nav: {
      encyclopedia: ar ? "الموسوعة" : "Encyclopedia",
      popup: ar ? "المنبثق" : "Quick Lookup",
      scanner: ar ? "الماسح" : "Scanner",
      translator: ar ? "المترجم" : "Translator",
      assistant: ar ? "المساعد" : "Assistant",
    },
    controls: {
      settings: ar ? "الإعدادات" : "Settings",
      language: ar ? "اللغة" : "Language",
      theme: ar ? "المظهر" : "Appearance",
      light: ar ? "فاتح" : "Light",
      dark: ar ? "داكن" : "Dark",
      close: ar ? "إغلاق" : "Close",
      copy: ar ? "نسخ" : "Copy",
      copied: ar ? "تم النسخ" : "Copied",
      clear: ar ? "مسح" : "Clear",
      reset: ar ? "إعادة ضبط" : "Reset",
      save: ar ? "حفظ" : "Save",
      cancel: ar ? "إلغاء" : "Cancel",
      openTerm: ar ? "فتح المصطلح" : "Open Entry",
    },
    encyclopedia: {
      title: ar ? "الموسوعة الطبية والأدوية" : "Medical & Drug Encyclopedia",
      subtitle: ar
        ? "بحث سريع بدون إنترنت يتحمل الأخطاء الإملائية واختلاف الكتابة العربية."
        : "Fast offline lookup tolerant of spelling mistakes and Arabic variants.",
      searchPlaceholder: ar
        ? "ابحث بالإنجليزية أو العربية أو الاختصار أو الاسم التجاري..."
        : "Search English, Arabic, abbreviation, or brand name...",
      all: ar ? "الكل" : "All",
      terms: ar ? "المصطلحات" : "Terms",
      drugs: ar ? "الأدوية" : "Drugs",
      favorites: ar ? "المفضلة" : "Favorites",
      history: ar ? "السجل" : "History",
      flashcards: ar ? "المراجعة" : "Flashcards",
      specialtyAll: ar ? "كل التخصصات" : "All Specialties",
      unreviewed: ar ? "غير مُراجَع" : "Unreviewed",
      unreviewedNotice: ar
        ? "جميع المدخلات التجريبية (500 مصطلح ودواء) تحمل علامة «غير مُراجَع» ولا تتضمن مصادر مختلقة."
        : "All 500 sample entries carry the Unreviewed label with no fabricated sources.",
      resultsCount: (n: number) =>
        ar ? `${n} نتيجة` : `${n} ${n === 1 ? "result" : "results"}`,
      totalCount: (n: number) =>
        ar ? `إجمالي القاعدة: ${n.toLocaleString("en-US")}` : `Database total: ${n.toLocaleString("en-US")}`,
      noResults: ar
        ? "لم يتم العثور على مصطلح مطابق. جرّب صيغة أخرى أو امسح التصفية."
        : "No matching entries found. Try another spelling or clear filters.",
      noFavorites: ar
        ? "لا توجد مصطلحات في المفضلة بعد. اضغط على أيقونة الحفظ داخل أي مصطلح لإضافته."
        : "No favorites saved yet. Bookmark any entry to review it quickly offline.",
      noHistory: ar
        ? "سجل التصفح فارغ. ستظهر هنا آخر المصطلحات والأدوية التي فتحتها."
        : "History is empty. Entries you inspect will appear here.",
      importBtn: ar ? "استيراد JSON / CSV" : "Import JSON / CSV",
      exportJson: ar ? "تصدير JSON" : "Export JSON",
      exportCsv: ar ? "تصدير CSV" : "Export CSV",
      resetDb: ar ? "إعادة للنسخة الأساسية (500)" : "Reset to 500 Sample Entries",
      pronunciation: ar ? "النطق الصوتي" : "Pronunciation",
      abbreviation: ar ? "الاختصار" : "Abbreviation",
      definition: ar ? "التعريف" : "Definition",
      synonyms: ar ? "المرادفات" : "Synonyms",
      etymology: ar ? "أصل الكلمة" : "Etymology",
      prefix: ar ? "البادئة" : "Prefix",
      root: ar ? "الجذر" : "Root",
      suffix: ar ? "اللاحقة" : "Suffix",
      example: ar ? "مثال سريري" : "Clinical Example",
      specialty: ar ? "التخصص" : "Specialty",
      source: ar ? "المصدر" : "Source",
      genericName: ar ? "الاسم العلمي" : "Generic Name",
      brandNames: ar ? "أسماء تجارية شائعة" : "Common Brand Names",
      drugClass: ar ? "الفئة الدوائية" : "Drug Class",
      indications: ar ? "دواعي الاستعمال" : "Indications",
      contraindications: ar ? "الموانع" : "Contraindications",
      interactions: ar ? "التداخلات الدوائية" : "Drug Interactions",
      pregnancy: ar ? "تحذيرات الحمل" : "Pregnancy Warning",
      askAssistant: ar ? "اسأل المساعد عنه" : "Ask Assistant",
      translateIt: ar ? "افتح في المترجم" : "Send to Translator",
      addFav: ar ? "إضافة للمفضلة" : "Save Favorite",
      removeFav: ar ? "إزالة من المفضلة" : "Remove Favorite",
      flipCard: ar ? "اقلب البطاقة" : "Flip Card",
      known: ar ? "أعرفه" : "I Know It",
      needReview: ar ? "أحتاج مراجعة" : "Needs Review",
      nextCard: ar ? "التالي" : "Next",
      prevCard: ar ? "السابق" : "Previous",
    },
    popup: {
      title: ar ? "القراءة المنبثقة السريعة" : "Popup Reading Mode",
      subtitle: ar
        ? "تحكم مستقل بكل وضع مع توضيح سبب كل إذن. تعمل هذه الأوضاع مباشرة داخل التطبيق بدون إنترنت."
        : "Independent toggles with clear permission rationales. Works offline across every view.",
      bubbleTitle: ar ? "الفقاعة العائمة" : "Floating Bubble",
      bubblePerm: ar ? "SYSTEM_ALERT_WINDOW (إذن الظهور فوق التطبيقات)" : "SYSTEM_ALERT_WINDOW (Overlay Permission)",
      bubbleDesc: ar
        ? "تعرض فقاعة MedLex عائمة فوق جميع الشاشات لفتح نافذة بحث وترجمة مصغرة دون مغادرة ما تقرأه."
        : "Displays a draggable MedLex bubble above every screen to open a compact lookup panel anytime.",
      selectionTitle: ar ? "خيار «ترجم بـ MedLex» عند تحديد النص" : "“Translate with MedLex” Text Selection",
      selectionPerm: ar ? "ACTION_PROCESS_TEXT (قائمة تحديد النصوص)" : "ACTION_PROCESS_TEXT (Selection Context Menu)",
      selectionDesc: ar
        ? "عند تحديد أي كلمة أو عبارة طبية داخل التطبيق يظهر زر عائم للبحث الفوري أو الترجمة."
        : "Selecting any word or phrase inside the app reveals a quick action to look it up or translate it.",
      periodicTitle: ar ? "بطاقة مصطلح منبثقة دورية" : "Periodic Term Reminder",
      periodicPerm: ar ? "POST_NOTIFICATIONS (الإشعارات والتذكيرات الاختيارية)" : "POST_NOTIFICATIONS (Optional Reminders)",
      periodicDesc: ar
        ? "تعرض مصطلحاً طبياً عشوائياً كل فترة تحددها للمراجعة السريعة أثناء الدراسة."
        : "Shows a quiet flashcard prompt at your chosen interval for effortless spaced review.",
      interval: ar ? "الفاصل الزمني" : "Interval",
      favoritesOnly: ar ? "من المفضلة فقط" : "From favorites only",
      previewNow: ar ? "اعرض مصطلحاً الآن" : "Preview Term Now",
      openQuick: ar ? "افتح النافذة المنبثقة الآن" : "Open Popup Now",
      translateSelection: ar ? "ترجم بـ MedLex" : "Translate with MedLex",
    },
    scanner: {
      title: ar ? "ماسح الكاميرا والمستندات" : "Camera & Document Scanner",
      subtitle: ar
        ? "تحليل الصور والروشتات وخط اليد العربي والإنجليزي مع تظليل المصطلحات الطبية وعرض الأصل والترجمة جنباً إلى جنب."
        : "Analyze printed notes and Arabic/English handwriting with highlighted medical terms side by side.",
      privacyTitle: ar ? "تنبيه خصوصية المريض قبل الإرسال" : "Patient Privacy Notice Before Upload",
      privacyBody: ar
        ? "قبل إرسال أي صورة للتحليل الذكي، يرجى تغطية أو قص اسم المريض، رقم الهوية، رقم الملف الطبي، ورقم الهاتف."
        : "Before sending any image for analysis, please crop or mask patient name, ID, medical record number, and phone.",
      confirmPrivacy: ar
        ? "أؤكد إخفاء بيانات المريض من الصورة"
        : "I confirm patient identifiers are hidden",
      uploadBtn: ar ? "اختيار صورة من الجهاز" : "Choose Image",
      cameraBtn: ar ? "التقاط بالكاميرا" : "Use Camera",
      captureBtn: ar ? "التقاط الصورة" : "Capture Photo",
      analyzeBtn: ar ? "تحليل واستخراج النص" : "Analyze & Extract",
      analyzing: ar ? "جاري التحليل الآمن..." : "Analyzing securely...",
      original: ar ? "النص الأصلي المستخرج" : "Extracted Original",
      translated: ar ? "الترجمة الطبية" : "Medical Translation",
      detectedTerms: ar ? "المصطلحات الطبية المظللة" : "Highlighted Medical Terms",
      illegibleRule: ar
        ? "قاعدة السلامة: أي كلمة أو جرعة أو اسم دواء غير واضح يُكتب «غير مقروء» ولا يتم تخمينه أبداً."
        : "Safety rule: Any unclear word, drug name, or dose is marked “غير مقروء” and never guessed.",
      offlinePasteTitle: ar ? "اختبار تظليل المصطلحات بدون إنترنت (نص ملصوق)" : "Offline Term Highlighting Test (Paste Text)",
      offlinePasteBtn: ar ? "تظليل المصطلحات" : "Highlight Terms",
    },
    translator: {
      title: ar ? "المترجم الطبي ثنائي اللغة" : "Bidirectional Medical Translator",
      subtitle: ar
        ? "ترجمة الكلمات والجمل والتقارير الطبية مع الحفاظ التام على أسماء الأدوية والجرعات والوحدات كما هي."
        : "Translate words, sentences, and clinical reports while preserving drug names, dosages, and units verbatim.",
      auto: ar ? "كشف تلقائي" : "Auto Detect",
      enAr: ar ? "إنجليزي ← عربي" : "EN → AR",
      arEn: ar ? "عربي ← إنجليزي" : "AR → EN",
      placeholder: ar
        ? "اكتب كلمة أو تقريراً طبياً هنا (مثال: Start Metformin 500 mg PO BID...)"
        : "Enter a medical sentence or report (e.g., Start Metformin 500 mg PO BID...)",
      translateBtn: ar ? "ترجم الآن" : "Translate",
      translating: ar ? "جاري الترجمة..." : "Translating...",
      outputLabel: ar ? "الترجمة الطبية" : "Translated Output",
      preservedLabel: ar ? "عناصر محفوظة حرفياً (أدوية / جرعات / وحدات)" : "Preserved Verbatim (Drugs / Doses / Units)",
      linkedLabel: ar ? "مصطلحات مرتبطة من الموسوعة" : "Linked Encyclopedia Entries",
      historyTitle: ar ? "سجل الترجمة" : "Recent Translations",
    },
    assistant: {
      title: ar ? "المساعد الطبي الذكي" : "Medical Study Assistant",
      subtitle: ar
        ? "شرح المصطلحات، مقارنة الأدوية، تبسيط الشرح للمرضى، وعمل اختبارات مراجعة."
        : "Explain terms, compare medications, simplify for patients, and generate review quizzes.",
      disclaimer: ar
        ? "المعلومات للأغراض التعليمية والمرجعية فقط ولا تغني عن الحكم الطبي السريري أو استشارة المختص."
        : "Educational reference only — does not replace clinical judgment or professional prescribing decisions.",
      modes: {
        explain: ar ? "شرح مصطلح" : "Explain Term",
        compare: ar ? "مقارنة أدوية" : "Compare Drugs",
        simplify: ar ? "تبسيط للمريض" : "Simplify for Patient",
        quiz: ar ? "اختبار مراجعة" : "Quiz Me",
      },
      placeholder: ar ? "اكتب سؤالك الطبي هنا..." : "Ask a medical study question...",
      send: ar ? "إرسال" : "Send",
      thinking: ar ? "جاري صياغة الإجابة..." : "Preparing response...",
      newChat: ar ? "محادثة جديدة" : "New Chat",
    },
  };
}
