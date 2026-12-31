import React from "react";
import Link from "next/link";
import {
  BookOpen,
  Calculator,
  CheckCircle2,
  Download,
  FileText,
  Globe2,
  KeyRound,
  LayoutTemplate,
  ShieldCheck,
  Sigma,
} from "lucide-react";
import { ToolSeoSection } from "@/components/seo/ToolSeoSection";

const WORKFLOW_STEPS = [
  "Select the education level (Pre-primary, School, Undergraduate, Postgraduate, Competitive, or Custom) and class or course.",
  "Enter institution details, optional logo, subject, paper code, date, duration, and general instructions.",
  "Add question sections using any of the 16 supported question types.",
  "Type questions directly, paste in bulk, use offline phonetic typing, or enable Bilingual Mode for on-device translation where supported.",
  "Configure section marks, attempt rules (such as Any 5 out of 7), individual overrides, and optional decimal marks.",
  "Select one of the six print-ready examination templates.",
  "Adjust paper size (A4, A5, A3, Letter, Legal), margins, single or double-column layout, or switch to Manual Edit to drag images, insert text boxes, and add answer lines.",
  "Review the live Fit Page or Fullscreen paper preview and optional Answer Key or Exam Sets.",
  "Download print-ready PDF, PNG, JPG, ZIP, print directly, or save an editable .qpaper project file.",
];

const QUESTION_TYPES = [
  "Multiple Choice (MCQ)",
  "Fill in the Blanks",
  "True / False",
  "Match the Columns",
  "Short Answer",
  "Long Answer",
  "Multiple Correct Answers",
  "Assertion and Reason",
  "Comprehension Passages",
  "Numerical Problems",
  "Image-based Questions",
  "Diagram Questions",
  "Arrange in Order",
  "One Word Answer",
  "Case Study",
  "Custom Question",
];

const TEMPLATES = [
  {
    name: "Classic School",
    desc: "Traditional centered institution header, clear subject/marks bar, and clean black-and-white print spacing.",
  },
  {
    name: "Compact Exam",
    desc: "Paper-saving layout with condensed header, tighter vertical spacing, and double-column compatibility.",
  },
  {
    name: "University",
    desc: "Higher-education header supporting department, degree/course, semester, session, paper code, and sub-questions.",
  },
  {
    name: "Kids Worksheet",
    desc: "Larger readable text, optional worksheet border, student name/roll fields, and image or drawing answer spaces.",
  },
  {
    name: "Coaching Test",
    desc: "Mock and entrance test layout with Set A/B/C/D badge, compact MCQ rows, and optional candidate details.",
  },
  {
    name: "Modern Exam",
    desc: "Contemporary typography with crisp section separators, balanced hierarchy, and high-contrast print output.",
  },
];

const SUPPORTED_LANGUAGES = [
  { name: "English", native: "English", tag: "en-IN" },
  { name: "Bengali", native: "বাংলা", tag: "bn-IN" },
  { name: "Hindi", native: "हिन्दी", tag: "hi-IN" },
  { name: "Assamese", native: "অসমীয়া", tag: "as-IN" },
  { name: "Odia", native: "ଓଡ଼ିଆ", tag: "or-IN" },
  { name: "Urdu", native: "اردو (RTL)", tag: "ur-IN" },
  { name: "Tamil", native: "தமிழ்", tag: "ta-IN" },
  { name: "Telugu", native: "తెలుగు", tag: "te-IN" },
  { name: "Marathi", native: "मराठी", tag: "mr-IN" },
  { name: "Gujarati", native: "ગુજરાતી", tag: "gu-IN" },
  { name: "Kannada", native: "ಕನ್ನಡ", tag: "kn-IN" },
  { name: "Malayalam", native: "മലയാളം", tag: "ml-IN" },
  { name: "Punjabi (Gurmukhi)", native: "ਪੰਜਾਬੀ", tag: "pa-Guru-IN" },
  { name: "Sanskrit", native: "संस्कृतम्", tag: "sa-IN" },
  { name: "Nepali", native: "नेपाली", tag: "ne-NP" },
];

export const QuestionPaperSeoContent: React.FC = () => {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
      <section
        aria-label="About Question Paper Maker"
        className="mt-10 pt-10 border-t border-surface-200/80 dark:border-surface-800/80 space-y-10"
      >
        {/* About + 9-step Workflow */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <article className="lg:col-span-5 bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-brand-50 dark:bg-brand-950/60 flex items-center justify-center text-brand-600 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800/60">
                <FileText className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                About the Free Question Paper Maker
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              The Print Ready Designs Question Paper Maker is a browser-based examination
              authoring workspace built for school teachers, coaching institutes, college
              lecturers, and university faculty. Create structured MCQ, descriptive,
              mathematics, and worksheet papers without installing desktop software or
              creating an account.
            </p>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              Everything—from phonetic regional typing and automatic marks validation to
              multi-page pagination and print-ready PDF export—runs locally inside your
              browser memory.
            </p>
            <div className="pt-2 flex flex-wrap gap-2 text-[11px] font-medium text-surface-600 dark:text-surface-400">
              <Link
                href="/guides/how-to-make-question-paper-online-free"
                className="text-brand-600 dark:text-brand-400 hover:underline font-semibold"
              >
                Complete Question Paper Guide &rarr;
              </Link>
              <span>•</span>
              <Link
                href="/guides/create-bengali-question-paper-english-keyboard"
                className="text-brand-600 dark:text-brand-400 hover:underline font-semibold"
              >
                Multilingual &amp; Bilingual Question Paper Guide &rarr;
              </Link>
            </div>
          </article>

          <article className="lg:col-span-7 bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
                <CheckCircle2 className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                How to Create a Question Paper Online
              </h2>
            </div>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-xs sm:text-sm text-surface-600 dark:text-surface-300 list-decimal list-inside">
              {WORKFLOW_STEPS.map((step, idx) => (
                <li key={idx} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </article>
        </div>

        {/* Supported Question Types + Templates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
                <BookOpen className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                Supported Question Types (16 Formats)
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
              Combine multiple sections in any order, add internal OR choices, attach
              sub-questions, and use customizable numbering (1, 2, 3 / i, ii, iii / a, b, c
              or regional scripts).
            </p>
            <ul className="grid grid-cols-2 gap-2 text-xs text-surface-700 dark:text-surface-300">
              {QUESTION_TYPES.map((type) => (
                <li
                  key={type}
                  className="px-2.5 py-1.5 rounded-lg bg-surface-50 dark:bg-surface-800/60 border border-surface-200/60 dark:border-surface-700/60 font-medium"
                >
                  {type}
                </li>
              ))}
            </ul>
          </article>

          <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/60 flex items-center justify-center text-purple-600 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800/60">
                <LayoutTemplate className="w-4 h-4" />
              </div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                Six Professional Examination Templates
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TEMPLATES.map((tpl) => (
                <div
                  key={tpl.name}
                  className="p-3 rounded-xl bg-surface-50 dark:bg-surface-800/60 border border-surface-200/60 dark:border-surface-700/60 space-y-1"
                >
                  <h3 className="text-xs font-bold text-surface-900 dark:text-surface-100">
                    {tpl.name}
                  </h3>
                  <p className="text-[11px] text-surface-600 dark:text-surface-400 leading-relaxed">
                    {tpl.desc}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </div>

        {/* Multilingual Support */}
        <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-50 dark:bg-sky-950/60 flex items-center justify-center text-sky-600 dark:text-sky-400 border border-sky-200/60 dark:border-sky-800/60">
              <Globe2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                Multilingual Question Paper Creation (15 Languages)
              </h2>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                Independent controls for Workspace UI, Paper Labels, and Phonetic Typing
                (<span lang="bn-IN">বাংলা প্রশ্নপত্র তৈরি</span> •{" "}
                <span lang="hi-IN">ऑनलाइन प्रश्न पत्र बनाएं</span>).
              </p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
            Create single-language or mixed-language examination papers with native Unicode
            input, regional numeral systems, and on-demand Noto fonts. All 14 regional
            languages include offline browser-side phonetic typing adapters so you can type
            with a normal English keyboard without external typing software. Optional
            on-device voice dictation depends on browser Web Speech API support and is not
            available across all browsers or languages.
          </p>
          <div className="flex flex-wrap gap-2">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <span
                key={lang.tag}
                lang={lang.tag}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-50 dark:bg-surface-800/70 border border-surface-200/70 dark:border-surface-700 text-xs text-surface-800 dark:text-surface-200"
              >
                <span className="font-semibold">{lang.name}</span>
                <span className="text-surface-500 dark:text-surface-400">
                  ({lang.native})
                </span>
              </span>
            ))}
          </div>
        </article>

        {/* Marks, Math & Images, Export, Answer Key & Privacy */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/60">
              <Calculator className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
              Automatic Marks Calculation
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Calculates compulsory and optional attempt marks, individual question
              overrides, decimal marks (e.g. 0.5, 1.5), and manual full-marks checks
              without counting blank draft placeholders.
            </p>
          </article>

          <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 flex items-center justify-center text-rose-600 dark:text-rose-400 border border-rose-200/60 dark:border-rose-800/60">
              <Sigma className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
              Math Equations &amp; Diagrams
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Insert fractions, roots, exponents, Greek symbols, and scientific notation
              with the visual equation editor, and attach local images or labelled
              diagrams for science and primary worksheets.
            </p>
          </article>

          <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-800/60">
              <Download className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
              PDF, PNG, JPG, ZIP &amp; Print
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              All exports consume the same authoritative layout as the live preview,
              preserving exact margins, single/double columns, regional fonts, and page
              breaks across PDF, PNG, JPG, ZIP, and browser Print.
            </p>
          </article>

          <article className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-5 shadow-xs space-y-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-950/60 flex items-center justify-center text-violet-600 dark:text-violet-400 border border-violet-200/60 dark:border-violet-800/60">
              <KeyRound className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
              Answer Key, Sets &amp; Question Bank
            </h2>
            <p className="text-xs text-surface-600 dark:text-surface-400 leading-relaxed">
              Generate teacher-entered Answer Keys, create shuffled Set A/B/C/D variants,
              and manually save or reopen editable .qpaper project files and reusable
              .qbank question collections.
            </p>
          </article>
        </div>

        {/* Hindi Guide Section (Phase 6: Regional Language SEO) */}
        <article
          lang="hi-IN"
          className="bg-white dark:bg-surface-900 border border-surface-200/80 dark:border-surface-800 rounded-2xl p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-50 dark:bg-orange-950/60 flex items-center justify-center text-orange-600 dark:text-orange-400 border border-orange-200/60 dark:border-orange-800/60">
              <Globe2 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-surface-900 dark:text-surface-100">
                ऑनलाइन प्रश्न पत्र कैसे बनाएं? (शिक्षकों के लिए सरल गाइड)
              </h2>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                बिना लॉगिन के स्कूल, कॉलेज और कोचिंग के लिए प्रिंट-रेडी परीक्षा पेपर तैयार करें
              </p>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed">
            इस फ्री ऑनलाइन क्वेश्चन पेपर मेकर की मदद से शिक्षक अपने ब्राउज़र में ही हिंदी, अंग्रेजी या
            अन्य भारतीय भाषाओं में परीक्षा और टेस्ट पेपर बना सकते हैं। सामान्य इंग्लिश कीबोर्ड से ही
            फोनेटिक टाइपिंग द्वारा हिंदी में प्रश्न लिखना संभव है।
          </p>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs sm:text-sm text-surface-600 dark:text-surface-300 list-decimal list-inside">
            <li>स्कूल या संस्थान का नाम, कक्षा, विषय, समय और कुल अंक दर्ज करें।</li>
            <li>भाषा सेटिंग में टाइपिंग भाषा हिंदी चुनें और इंग्लिश कीबोर्ड से हिंदी टाइप करें।</li>
            <li>MCQ, रिक्त स्थान, सही/गलत, मिलान और गणितीय समीकरण वाले प्रश्न जोड़ें।</li>
            <li>6 में से उपयुक्त टेम्पलेट चुनें, लाइव प्रीव्यू जांचें और PDF डाउनलोड करें।</li>
          </ol>
        </article>

        {/* Privacy Note */}
        <article className="bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60 rounded-2xl p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-surface-700 dark:text-surface-300">
            <h2 className="font-bold text-surface-900 dark:text-surface-100">
              Privacy and Browser-Side Processing
            </h2>
            <p className="leading-relaxed">
              Question paper editing, marks calculation, Undo/Redo, and document exports
              take place inside temporary browser memory. Examination content is not
              uploaded to any server and is not automatically stored in LocalStorage,
              SessionStorage, or IndexedDB. Any manual <code>.qpaper</code> or{" "}
              <code>.qbank</code> download stays entirely on your own device.
            </p>
          </div>
        </article>
      </section>

      {/* Reusable Companion Guide, FAQs, Privacy Guarantee & Related Tools */}
      <ToolSeoSection toolId="question-paper-maker" />
    </div>
  );
};
