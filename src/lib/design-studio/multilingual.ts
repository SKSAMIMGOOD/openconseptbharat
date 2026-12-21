/**
 * Design Studio — Shared Multilingual, Font & Localization Integration
 *
 * Reuses Question Paper Maker's centralized 15-language registry and on-demand
 * Noto font manager without duplicating font assets or transliteration engines.
 */

import type {
  DesignDocument,
  TemplateTextRole,
  TextDesignElement,
} from "../../types/design-studio.ts";
import {
  LANGUAGE_REGISTRY,
  getLanguageDefinition,
} from "../question-paper-maker/constants/languages.ts";
import type { LanguageId, ScriptId } from "../question-paper-maker/types/language.ts";
import {
  FONT_CATALOG,
  awaitFontsReady,
  buildFontFallbackStack,
  getRecommendedFontsForLanguage,
  requestFontFamily,
} from "../question-paper-maker/languages/font-manager.ts";

export {
  LANGUAGE_REGISTRY,
  FONT_CATALOG,
  getLanguageDefinition,
  requestFontFamily,
  awaitFontsReady,
  buildFontFallbackStack,
  getRecommendedFontsForLanguage,
};
export type { LanguageId, ScriptId };

/**
 * Localized default template fields for all 15 supported languages.
 */
export const PROJECT_COVER_DICTIONARY: Record<
  LanguageId,
  Record<TemplateTextRole, string>
> = {
  en: {
    institutionName: "MODERN PUBLIC ACADEMY",
    academicSession: "Academic Session: 2025 – 2026",
    projectHeading: "SCHOOL PROJECT",
    practicalHeading: "PRACTICAL RECORD",
    subjectLine: "Subject: Science & Technology",
    topicLine: "Topic: Sustainable Energy & Environment",
    studentName: "Student Name: Aarav Sharma",
    classLine: "Class: X",
    sectionLine: "Section: A",
    rollNumber: "Roll No.: 14",
    registrationNumber: "Reg. No.: 2025/0142",
    submittedTo: "Submitted To: Mrs. Ananya Sen",
    teacherSignature: "Teacher's Signature",
    studentPhotoLabel: "Student Photo",
    schoolLogoLabel: "School Logo",
  },
  bn: {
    institutionName: "বিদ্যালয়ের নাম",
    academicSession: "শিক্ষাবর্ষ: ২০২৫ – ২০২৬",
    projectHeading: "বিদ্যালয় প্রকল্প",
    practicalHeading: "ব্যবহারিক খাতা",
    subjectLine: "বিষয়: বিজ্ঞান ও পরিবেশ",
    topicLine: "প্রকল্পের নাম: পরিবেশ সংরক্ষণ ও নবায়নযোগ্য শক্তি",
    studentName: "শিক্ষার্থীর নাম: অর্ণব চট্টোপাধ্যায়",
    classLine: "শ্রেণি: দশম",
    sectionLine: "বিভাগ: ক",
    rollNumber: "রোল নম্বর: ১৪",
    registrationNumber: "নিবন্ধন নম্বর: ২০২৫/০১৪২",
    submittedTo: "তত্ত্বাবধায়ক: শ্রীমতী অনন্যা সেন",
    teacherSignature: "শিক্ষকের স্বাক্ষর",
    studentPhotoLabel: "শিক্ষার্থীর ছবি",
    schoolLogoLabel: "বিদ্যালয়ের প্রতীক",
  },
  hi: {
    institutionName: "आदर्श पब्लिक विद्यालय",
    academicSession: "शैक्षणिक सत्र: 2025 – 2026",
    projectHeading: "विद्यालय परियोजना",
    practicalHeading: "प्रायोगिक पुस्तिका",
    subjectLine: "विषय: विज्ञान एवं पर्यावरण",
    topicLine: "परियोजना विषय: नवीकरणीय ऊर्जा और संरक्षण",
    studentName: "विद्यार्थी का नाम: आरव शर्मा",
    classLine: "कक्षा: दसवीं",
    sectionLine: "वर्ग: अ",
    rollNumber: "अनुक्रमांक: 14",
    registrationNumber: "पंजीकरण संख्या: 2025/0142",
    submittedTo: "प्रस्तुतकर्ता / शिक्षक: श्रीमती अनन्या सेन",
    teacherSignature: "शिक्षक के हस्ताक्षर",
    studentPhotoLabel: "छात्र का फोटो",
    schoolLogoLabel: "विद्यालय प्रतीक",
  },
  as: {
    institutionName: "আদৰ্শ বিদ্যালয়",
    academicSession: "শিক্ষাবৰ্ষ: ২০২৫ – ২০২৬",
    projectHeading: "বিদ্যালয় প্ৰকল্প",
    practicalHeading: "ব্যৱহাৰিক বহী",
    subjectLine: "বিষয়: বিজ্ঞান আৰু পৰিৱেশ",
    topicLine: "প্ৰকল্পৰ বিষয়: নৱীকৰণযোগ্য শক্তি সংৰক্ষণ",
    studentName: "শিক্ষাৰ্থীৰ নাম: অৰ্ণৱ বৰুৱা",
    classLine: "শ্ৰেণী: দশম",
    sectionLine: "শাখা: ক",
    rollNumber: "ৰোল নং: ১৪",
    registrationNumber: "পঞ্জীয়ন নং: ২০২৫/০১৪২",
    submittedTo: "তত্ত্বাৱধায়ক: শ্ৰীমতী অনন্যা দাস",
    teacherSignature: "শিক্ষকৰ স্বাক্ষৰ",
    studentPhotoLabel: "শিক্ষাৰ্থীৰ ফটো",
    schoolLogoLabel: "বিদ্যালয়ৰ প্ৰতীক",
  },
  or: {
    institutionName: "ଆଦର୍ଶ ବିଦ୍ୟାଳୟ",
    academicSession: "ଶିକ୍ଷାବର୍ଷ: ୨୦୨୫ – ୨୦୨୬",
    projectHeading: "ବିଦ୍ୟାଳୟ ପ୍ରକଳ୍ପ",
    practicalHeading: "ବ୍ୟବହାରିକ ଖାତା",
    subjectLine: "ବିଷୟ: ବିଜ୍ଞାନ ଓ ପରିବେଶ",
    topicLine: "ପ୍ରକଳ୍ପର ନାମ: ନବୀକରଣଯୋଗ୍ୟ ଶକ୍ତି ସଂରକ୍ଷଣ",
    studentName: "ଛାତ୍ର/ଛାତ୍ରୀଙ୍କ ନାମ: ଆରଭ ପଟ୍ଟନାୟକ",
    classLine: "ଶ୍ରେଣୀ: ଦଶମ",
    sectionLine: "ବିଭାଗ: କ",
    rollNumber: "କ୍ରମିକ ନମ୍ବର: ୧୪",
    registrationNumber: "ପଞ୍ଜୀକରଣ ନମ୍ବର: ୨୦୨୫/୦୧୪୨",
    submittedTo: "ଶିକ୍ଷକଙ୍କ ନାମ: ଶ୍ରୀମତୀ ଅନନ୍ୟା ସେନ୍",
    teacherSignature: "ଶିକ୍ଷକଙ୍କ ସ୍ୱାକ୍ଷର",
    studentPhotoLabel: "ଛାତ୍ରଙ୍କ ଫଟୋ",
    schoolLogoLabel: "ବିଦ୍ୟାଳୟ ପ୍ରତୀକ",
  },
  ur: {
    institutionName: "ماڈرن پبلک اکیڈمی",
    academicSession: "تعلیمی سال: 2025 – 2026",
    projectHeading: "اسکول پروجیکٹ",
    practicalHeading: "پریکٹیکل ریکارڈ",
    subjectLine: "مضمون: سائنس اور ماحولیات",
    topicLine: "موضوع: قابل تجدید توانائی اور ماحولیاتی تحفظ",
    studentName: "طالب علم کا نام: عارف خان",
    classLine: "جماعت: دہم",
    sectionLine: "سیکشن: الف",
    rollNumber: "رول نمبر: 14",
    registrationNumber: "رجسٹریشن نمبر: 2025/0142",
    submittedTo: "پیش کردہ برائے: محترمہ اننیا سین",
    teacherSignature: "استاد کے دستخط",
    studentPhotoLabel: "طالب علم کی تصویر",
    schoolLogoLabel: "اسکول لوگو",
  },
  ta: {
    institutionName: "மாடல் மேல்நிலைப் பள்ளி",
    academicSession: "கல்வியாண்டு: 2025 – 2026",
    projectHeading: "பள்ளித் திட்டப்பணி",
    practicalHeading: "செய்முறைப் பதிவேடு",
    subjectLine: "பாடம்: அறிவியல் மற்றும் சுற்றுச்சூழல்",
    topicLine: "தலைப்பு: புதுப்பிக்கத்தக்க ஆற்றல் பாதுகாப்பு",
    studentName: "மாணவர் பெயர்: ஆரவ் குமார்",
    classLine: "வகுப்பு: 10",
    sectionLine: "பிரிவு: அ",
    rollNumber: "வரிசை எண்: 14",
    registrationNumber: "பதிவு எண்: 2025/0142",
    submittedTo: "சமர்ப்பிப்பது: திருமதி. அனன்யா",
    teacherSignature: "ஆசிரியர் கையொப்பம்",
    studentPhotoLabel: "மாணவர் புகைப்படம்",
    schoolLogoLabel: "பள்ளி சின்னம்",
  },
  te: {
    institutionName: "ఆదర్శ పబ్లిక్ పాఠశాల",
    academicSession: "విద్యా సంవత్సరం: 2025 – 2026",
    projectHeading: "పాఠశాల ప్రాజెక్ట్",
    practicalHeading: "ప్రాక్టికల్ రికార్డు",
    subjectLine: "విషయం: విజ్ఞాన శాస్త్రం",
    topicLine: "అంశం: పునరుత్పాదక శక్తి మరియు పర్యావరణం",
    studentName: "విద్యార్థి పేరు: ఆరవ్ రావు",
    classLine: "తరగతి: 10",
    sectionLine: "విభాగం: ఎ",
    rollNumber: "రోల్ నం.: 14",
    registrationNumber: "రిజిస్ట్రేషన్ నం.: 2025/0142",
    submittedTo: "సమర్పించునది: శ్రీమతి అనన్య",
    teacherSignature: "ఉపాధ్యాయుని సంతకం",
    studentPhotoLabel: "విద్యార్థి ఫోటో",
    schoolLogoLabel: "పాఠశాల లోగో",
  },
  mr: {
    institutionName: "आदर्श माध्यमिक विद्यालय",
    academicSession: "शैक्षणिक वर्ष: २०२५ – २०२६",
    projectHeading: "शालेय प्रकल्प",
    practicalHeading: "प्रात्यक्षिक नोंदवही",
    subjectLine: "विषय: विज्ञान आणि तंत्रज्ञान",
    topicLine: "प्रकल्प विषय: शाश्वत ऊर्जा व पर्यावरण संवर्धन",
    studentName: "विद्यार्थ्याचे नाव: आरव देशमुख",
    classLine: "इयत्ता: १० वी",
    sectionLine: "तुकडी: अ",
    rollNumber: "हजेरी क्रमांक: १४",
    registrationNumber: "नोंदणी क्रमांक: २०२५/०१४२",
    submittedTo: "मार्गदर्शक शिक्षक: श्रीमती अनन्या कुलकर्णी",
    teacherSignature: "शिक्षकांची स्वाक्षरी",
    studentPhotoLabel: "विद्यार्थ्याचा फोटो",
    schoolLogoLabel: "शाळेचे बोधचिन्ह",
  },
  gu: {
    institutionName: "આદર્શ પબ્લિક શાળા",
    academicSession: "શૈક્ષણિક વર્ષ: ૨૦૨૫ – ૨૦૨૬",
    projectHeading: "શાળા પ્રોજેક્ટ",
    practicalHeading: "પ્રેક્ટિકલ નોંધપોથી",
    subjectLine: "વિષય: વિજ્ઞાન અને પર્યાવરણ",
    topicLine: "વિષયવસ્તુ: પુનઃપ્રાપ્ય ઊર્જા અને સંરક્ષણ",
    studentName: "વિદ્યાર્થીનું નામ: આરવ પટેલ",
    classLine: "ધોરણ: ૧૦",
    sectionLine: "વિભાગ: અ",
    rollNumber: "રોલ નંબર: ૧૪",
    registrationNumber: "નોંધણી નંબર: ૨૦૨૫/૦૧૪૨",
    submittedTo: "રજૂ કરનાર / શિક્ષક: શ્રીમતી અનન્યા શાહ",
    teacherSignature: "શિક્ષકની સહી",
    studentPhotoLabel: "વિદ્યાર્થીનો ફોટો",
    schoolLogoLabel: "શાળાનો લોગો",
  },
  kn: {
    institutionName: "ಆದರ್ಶ ಪಬ್ಲಿಕ್ ಶಾಲೆ",
    academicSession: "ಶೈಕ್ಷಣಿಕ ವರ್ಷ: 2025 – 2026",
    projectHeading: "ಶಾಲಾ ಯೋಜನೆ",
    practicalHeading: "ಪ್ರಾಯೋಗಿಕ ದಾಖಲೆ",
    subjectLine: "ವಿಷಯ: ವಿಜ್ಞಾನ ಮತ್ತು ಪರಿಸರ",
    topicLine: "ವಿಷಯಾಧಾರ: ನವೀಕರಿಸಬಹುದಾದ ಶಕ್ತಿ ಸಂರಕ್ಷಣೆ",
    studentName: "ವಿದ್ಯಾರ್ಥಿಯ ಹೆಸರು: ಆರವ್ ರಾವ್",
    classLine: "ತರಗತಿ: 10",
    sectionLine: "ವಿಭಾಗ: ಎ",
    rollNumber: "ರೋಲ್ ಸಂಖ್ಯೆ: 14",
    registrationNumber: "ನೋಂದಣಿ ಸಂಖ್ಯೆ: 2025/0142",
    submittedTo: "ಸಲ್ಲಿಸಿದವರು: ಶ್ರೀಮತಿ ಅನನ್ಯ",
    teacherSignature: "ಶಿಕ್ಷಕರ ಸಹಿ",
    studentPhotoLabel: "ವಿದ್ಯಾರ್ಥಿಯ ಭಾವಚಿತ್ರ",
    schoolLogoLabel: "ಶಾಲಾ ಲಾಂಛನ",
  },
  ml: {
    institutionName: "മോഡൽ പബ്ലിക് സ്കൂൾ",
    academicSession: "അധ്യയന വർഷം: 2025 – 2026",
    projectHeading: "സ്കൂൾ പ്രോജക്ട്",
    practicalHeading: "പ്രാക്ടിക്കൽ റെക്കോർഡ്",
    subjectLine: "വിഷയം: ശാസ്ത്രവും പരിസ്ഥിതിയും",
    topicLine: "വിഷയം: പുനരുപയോഗ ഊർജ്ജ സംരക്ഷണം",
    studentName: "വിദ്യാർത്ഥിയുടെ പേര്: ആരവ് നായർ",
    classLine: "ക്ലാസ്സ്: 10",
    sectionLine: "ഡിവിഷൻ: എ",
    rollNumber: "റോൾ നമ്പർ: 14",
    registrationNumber: "രജിസ്റ്റർ നമ്പർ: 2025/0142",
    submittedTo: "സമർപ്പിക്കുന്നത്: ശ്രീമതി അനന്യ",
    teacherSignature: "അധ്യാപകന്റെ ഒപ്പ്",
    studentPhotoLabel: "വിദ്യാർത്ഥിയുടെ ഫോട്ടോ",
    schoolLogoLabel: "സ്കൂൾ ലോഗോ",
  },
  pa: {
    institutionName: "ਆਦਰਸ਼ ਪਬਲਿਕ ਸਕੂਲ",
    academicSession: "ਅਕਾਦਮਿਕ ਸੈਸ਼ਨ: 2025 – 2026",
    projectHeading: "ਸਕੂਲ ਪ੍ਰੋਜੈਕਟ",
    practicalHeading: "ਪ੍ਰੈਕਟੀਕਲ ਰਿਕਾਰਡ",
    subjectLine: "ਵਿਸ਼ਾ: ਵਿਗਿਆਨ ਅਤੇ ਵਾਤਾਵਰਣ",
    topicLine: "ਵਿਸ਼ਾ: ਨਵਿਆਉਣਯੋਗ ਊਰਜਾ ਅਤੇ ਸੁਰੱਖਿਆ",
    studentName: "ਵਿਦਿਆਰਥੀ ਦਾ ਨਾਮ: ਆਰਵ ਸਿੰਘ",
    classLine: "ਜਮਾਤ: ਦਸਵੀਂ",
    sectionLine: "ਸੈਕਸ਼ਨ: ਏ",
    rollNumber: "ਰੋਲ ਨੰਬਰ: 14",
    registrationNumber: "ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਨੰਬਰ: 2025/0142",
    submittedTo: "ਅਧਿਆਪਕ: ਸ਼੍ਰੀਮਤੀ ਅਨਨਿਆ",
    teacherSignature: "ਅਧਿਆਪਕ ਦੇ ਦਸਤਖਤ",
    studentPhotoLabel: "ਵਿਦਿਆਰਥੀ ਦੀ ਫੋਟੋ",
    schoolLogoLabel: "ਸਕੂਲ ਲੋਗੋ",
  },
  sa: {
    institutionName: "आदर्शः विद्यालयः",
    academicSession: "शैक्षणिकं सत्रम्: २०२५ – २०२६",
    projectHeading: "विद्यालय-परियोजना",
    practicalHeading: "प्रयोगात्मक-पुस्तिका",
    subjectLine: "विषयः: विज्ञानम् पर्यावरणम् च",
    topicLine: "शीर्षकम्: नवीकरणीय-ऊर्जा-संरक्षणम्",
    studentName: "छात्रस्य नाम: आरवः शर्मा",
    classLine: "कक्षा: दशमी",
    sectionLine: "वर्गः: अ",
    rollNumber: "क्रमाङ्कः: १४",
    registrationNumber: "पञ्जीकरण-संख्या: २०२५/०१४२",
    submittedTo: "शिक्षिका: श्रीमती अनन्या",
    teacherSignature: "शिक्षकस्य हस्ताक्षरम्",
    studentPhotoLabel: "छात्रस्य चित्रम्",
    schoolLogoLabel: "विद्यालय-चिह्नम्",
  },
  ne: {
    institutionName: "आदर्श माध्यमिक विद्यालय",
    academicSession: "शैक्षिक सत्र: २०८२ – २०८३",
    projectHeading: "विद्यालय परियोजना",
    practicalHeading: "प्रयोगात्मक पुस्तिका",
    subjectLine: "विषय: विज्ञान तथा वातावरण",
    topicLine: "शीर्षक: नवीकरणीय ऊर्जा र संरक्षण",
    studentName: "विद्यार्थीको नाम: आरव शर्मा",
    classLine: "कक्षा: १०",
    sectionLine: "सेक्सन: क",
    rollNumber: "रोल नं.: १४",
    registrationNumber: "दर्ता नं.: २०८२/०१४२",
    submittedTo: "बुझाइएको शिक्षक: श्रीमती अनन्या",
    teacherSignature: "शिक्षकको हस्ताक्षर",
    studentPhotoLabel: "विद्यार्थीको फोटो",
    schoolLogoLabel: "विद्यालय लोगो",
  },
};

/**
 * Detects Unicode scripts present in an arbitrary text string.
 */
export function detectScriptsInText(text: string): Set<ScriptId> {
  const scripts = new Set<ScriptId>(["Latn"]);
  if (!text) return scripts;

  if (/[\u0980-\u09FF]/.test(text)) scripts.add("Beng");
  if (/[\u0900-\u097F]/.test(text)) scripts.add("Deva");
  if (/[\u0B00-\u0B7F]/.test(text)) scripts.add("Orya");
  if (/[\u0B80-\u0BFF]/.test(text)) scripts.add("Taml");
  if (/[\u0C00-\u0C7F]/.test(text)) scripts.add("Telu");
  if (/[\u0A80-\u0AFF]/.test(text)) scripts.add("Gujr");
  if (/[\u0C80-\u0CFF]/.test(text)) scripts.add("Knda");
  if (/[\u0D00-\u0D7F]/.test(text)) scripts.add("Mlym");
  if (/[\u0A00-\u0A7F]/.test(text)) scripts.add("Guru");
  if (/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text)) {
    scripts.add("Arab");
  }
  return scripts;
}

/**
 * Returns true if the text contains RTL Arabic/Urdu characters.
 */
export function hasRtlScript(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text || "");
}

/**
 * Collects all Unicode scripts and explicitly referenced font families in a DesignDocument.
 */
export function detectDocumentScriptsAndFonts(doc: DesignDocument): {
  scripts: Set<ScriptId>;
  fontFamilies: string[];
} {
  const scripts = new Set<ScriptId>(["Latn"]);
  const families = new Set<string>();

  for (const page of doc.pages) {
    for (const el of page.elements) {
      if (el.type === "text") {
        if (el.fontFamily) families.add(el.fontFamily);
        const textScripts = detectScriptsInText(el.text);
        textScripts.forEach((s) => scripts.add(s));
      }
    }
  }

  return { scripts, fontFamilies: Array.from(families) };
}

/**
 * Loads only the Noto/Google fonts actually required by scripts and font families
 * used in the document (plus an optional target language).
 */
export async function ensureDocumentFontsLoaded(
  doc: DesignDocument,
  extraLanguage?: LanguageId
): Promise<void> {
  const { scripts, fontFamilies } = detectDocumentScriptsAndFonts(doc);
  if (extraLanguage) {
    const def = getLanguageDefinition(extraLanguage);
    scripts.add(def.scriptId);
    fontFamilies.push(def.fontConfig.primaryFontFamily);
  }

  const requiredFamilies = new Set<string>(fontFamilies);
  for (const fontRes of FONT_CATALOG) {
    if (fontRes.scriptIds.some((s) => scripts.has(s))) {
      requiredFamilies.add(fontRes.family);
    }
  }

  await awaitFontsReady(Array.from(requiredFamilies));
}

/**
 * Returns the primary font family for a given LanguageId.
 */
export function getFontForLanguage(languageId: LanguageId): string {
  return getLanguageDefinition(languageId).fontConfig.primaryFontFamily;
}

/**
 * Checks whether a text element's current text still matches the default
 * template text in ANY of the 15 supported languages.
 */
export function isUntouchedTemplateText(
  role: TemplateTextRole,
  currentText: string
): boolean {
  const normalized = (currentText || "").trim();
  return LANGUAGE_REGISTRY.some(
    (lang) =>
      (PROJECT_COVER_DICTIONARY[lang.id][role] || "").trim() === normalized
  );
}

/**
 * Applies a Design Language change to a DesignDocument without resetting
 * layouts, colors, borders, shapes, images, or user-customized text.
 */
export function applyDesignLanguageToDocument(
  doc: DesignDocument,
  nextLanguage: LanguageId,
  mode: "untouched-only" | "replace-all" = "untouched-only"
): {
  document: DesignDocument;
  updatedCount: number;
  skippedCustomCount: number;
} {
  const langDef = getLanguageDefinition(nextLanguage);
  const targetFont = langDef.fontConfig.primaryFontFamily;
  const targetDir = langDef.direction;
  const dict = PROJECT_COVER_DICTIONARY[nextLanguage] ?? PROJECT_COVER_DICTIONARY.en;

  let updatedCount = 0;
  let skippedCustomCount = 0;

  const nextPages = doc.pages.map((page) => ({
    ...page,
    elements: page.elements.map((el) => {
      if (el.type !== "text" || !el.templateRole) return el;

      const textEl = el as TextDesignElement;
      const role = textEl.templateRole;
      if (!role) return el;
      const untouched = isUntouchedTemplateText(role, textEl.text);
      if (!untouched && mode === "untouched-only") {
        skippedCustomCount += 1;
        return el;
      }

      const nextText = dict[role];
      if (!nextText) return el;

      updatedCount += 1;
      return {
        ...textEl,
        text: nextText,
        fontFamily: targetFont,
        direction: targetDir,
      };
    }),
  }));

  return {
    document: {
      ...doc,
      metadata: {
        ...doc.metadata,
        designLanguage: nextLanguage,
        updatedAt: new Date().toISOString(),
      },
      pages: nextPages,
    },
    updatedCount,
    skippedCustomCount,
  };
}
