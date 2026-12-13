/**
 * Question Paper Maker — Centralized Interface Localization Dictionary
 *
 * Complete English fallback dictionary + primary target language dictionaries
 * (English, Bengali, Hindi, Assamese, Odia, Urdu).
 * Missing keys in any translation automatically fall back to English.
 *
 * Note: Non-English UI strings are flagged for native-speaker review.
 */

import type { MarksValidationIssue } from "../engines/marks/types.ts";
import type { LanguageId, PrimaryLanguageId } from "../types/language.ts";

export interface UiDictionary {
  readonly appTitle: string;
  readonly appSubtitle: string;
  readonly newPaper: string;
  readonly openProject: string;
  readonly saveProject: string;
  readonly undo: string;
  readonly redo: string;
  readonly unsavedBadge: string;
  readonly privacyNotice: string;
  readonly questionEditorTitle: string;
  readonly questionEditorSubtitle: string;
  readonly marksSummaryTitle: string;
  readonly totalQuestionsLabel: string;
  readonly availableMarksLabel: string;
  readonly calculatedMarksLabel: string;
  readonly sectionsLabel: string;
  readonly addQuestion: string;
  readonly bulkAdd: string;
  readonly previewTitle: string;
  readonly provisionalBadge: string;
  readonly downloadPdf: string;
  readonly sampleLabel: string;
  readonly englishSample: string;
  readonly bengaliSample: string;
  readonly examSettingsTitle: string;
  readonly tabExamInfo: string;
  readonly tabLanguage: string;
  readonly tabLayout: string;
  readonly tabTemplates: string;
  readonly mobileTabQuestions: string;
  readonly mobileTabPreview: string;
  readonly mobileTabSettings: string;
  readonly interfaceLanguageLabel: string;
  readonly paperLanguageLabel: string;
  readonly typingLanguageLabel: string;
  readonly numeralModeLabel: string;
  readonly sectionNumberingLabel: string;
  readonly questionNumberingModeLabel: string;
  readonly questionNumberingStyleLabel: string;
  readonly mcqOptionNumberingLabel: string;
  readonly fontFamilyLabel: string;
  readonly phoneticTypingLabel: string;
  readonly voiceTypingLabel: string;
}

const EN_UI_DICTIONARY: UiDictionary = {
  appTitle: "Question Paper Maker",
  appSubtitle:
    "Browser-side examination paper workspace with instant preview and in-memory history.",
  newPaper: "New Paper",
  openProject: "Open Project",
  saveProject: "Save Project",
  undo: "Undo",
  redo: "Redo",
  unsavedBadge: "Unsaved in memory",
  privacyNotice:
    "Your question paper is processed directly in your browser. We do not automatically upload or save your examination content. Download your work before leaving this page.",
  questionEditorTitle: "Question Editor",
  questionEditorSubtitle: "Add sections and edit questions in your paper.",
  marksSummaryTitle: "Marks Summary",
  totalQuestionsLabel: "Questions",
  availableMarksLabel: "Available",
  calculatedMarksLabel: "Calculated Marks",
  sectionsLabel: "Sections",
  addQuestion: "Add Question",
  bulkAdd: "Bulk Add",
  previewTitle: "Live Question Paper",
  provisionalBadge: "Print-Ready Live Preview",
  downloadPdf: "Download PDF",
  sampleLabel: "Sample:",
  englishSample: "English Sample",
  bengaliSample: "Bengali Sample",
  examSettingsTitle: "Exam Settings",
  tabExamInfo: "Exam Info",
  tabLanguage: "Language",
  tabLayout: "Layout",
  tabTemplates: "Templates",
  mobileTabQuestions: "Questions",
  mobileTabPreview: "Preview",
  mobileTabSettings: "Settings",
  interfaceLanguageLabel: "Interface Language",
  paperLanguageLabel: "Question Paper Language",
  typingLanguageLabel: "Typing Language",
  numeralModeLabel: "Paper Numerals",
  sectionNumberingLabel: "Section Numbering",
  questionNumberingModeLabel: "Question Numbering",
  questionNumberingStyleLabel: "Question Numeral Style",
  mcqOptionNumberingLabel: "MCQ Option Labels",
  fontFamilyLabel: "Document Font",
  phoneticTypingLabel: "Phonetic Typing (English Keyboard)",
  voiceTypingLabel: "Voice Typing (Optional)",
};

const UI_OVERRIDES: Partial<Record<LanguageId, Partial<UiDictionary>>> = {
  bn: {
    // Flagged for native-speaker review
    appTitle: "প্রশ্নপত্র নির্মাতা",
    newPaper: "নতুন প্রশ্নপত্র",
    openProject: "প্রজেক্ট খুলুন",
    saveProject: "প্রজেক্ট সংরক্ষণ",
    undo: "পূর্বাবস্থায় ফেরান",
    redo: "পুনরায় করুন",
    unsavedBadge: "মেমরিতে অসংরক্ষিত",
    questionEditorTitle: "প্রশ্ন সম্পাদক",
    questionEditorSubtitle: "বিভাগ যোগ করুন এবং প্রশ্ন সম্পাদনা করুন।",
    marksSummaryTitle: "নম্বর সারসংক্ষেপ",
    totalQuestionsLabel: "প্রশ্ন",
    availableMarksLabel: "মোট উপলব্ধ",
    calculatedMarksLabel: "হিসাবকৃত নম্বর",
    sectionsLabel: "বিভাগসমূহ",
    addQuestion: "প্রশ্ন যোগ করুন",
    bulkAdd: "একসাথে যোগ",
    previewTitle: "লাইভ প্রশ্নপত্র",
    downloadPdf: "PDF ডাউনলোড",
    examSettingsTitle: "পরীক্ষার সেটিংস",
    tabExamInfo: "পরীক্ষার তথ্য",
    tabLanguage: "ভাষা",
    tabLayout: "লেআউট",
    tabTemplates: "টেমপ্লেট",
    mobileTabQuestions: "প্রশ্ন",
    mobileTabPreview: "প্রিভিউ",
    mobileTabSettings: "সেটিংস",
    interfaceLanguageLabel: "ইন্টারফেস ভাষা",
    paperLanguageLabel: "প্রশ্নপত্রের ভাষা",
    typingLanguageLabel: "টাইপিং ভাষা",
    numeralModeLabel: "সংখ্যা পদ্ধতি",
    sectionNumberingLabel: "বিভাগ নম্বর",
    questionNumberingModeLabel: "প্রশ্ন নম্বর ক্রম",
    mcqOptionNumberingLabel: "MCQ বিকল্প লেবেল",
    fontFamilyLabel: "ডকুমেন্ট ফন্ট",
    phoneticTypingLabel: "ফোনেটিক টাইপিং",
    voiceTypingLabel: "ভয়েস টাইপিং (ঐচ্ছিক)",
  },
  hi: {
    // Flagged for native-speaker review
    appTitle: "प्रश्नपत्र निर्माता",
    newPaper: "नया प्रश्नपत्र",
    openProject: "प्रोजेक्ट खोलें",
    saveProject: "प्रोजेक्ट सहेजें",
    undo: "पूर्ववत करें",
    redo: "फिर से करें",
    unsavedBadge: "मेमोरी में असहेजा",
    questionEditorTitle: "प्रश्न संपादक",
    questionEditorSubtitle: "खण्ड जोड़ें और प्रश्न संपादित करें।",
    marksSummaryTitle: "अंक सारांश",
    totalQuestionsLabel: "प्रश्न",
    availableMarksLabel: "उपलब्ध",
    calculatedMarksLabel: "गणित अंक",
    sectionsLabel: "खण्ड",
    addQuestion: "प्रश्न जोड़ें",
    bulkAdd: "थोक में जोड़ें",
    previewTitle: "लाइव प्रश्नपत्र",
    downloadPdf: "PDF डाउनलोड",
    examSettingsTitle: "परीक्षा सेटिंग्स",
    tabExamInfo: "परीक्षा जानकारी",
    tabLanguage: "भाषा",
    tabLayout: "लेआउट",
    tabTemplates: "टेम्पलेट्स",
    mobileTabQuestions: "प्रश्न",
    mobileTabPreview: "पूर्वावलोकन",
    mobileTabSettings: "सेटिंग्स",
    interfaceLanguageLabel: "इंटरफ़ेस भाषा",
    paperLanguageLabel: "प्रश्नपत्र की भाषा",
    typingLanguageLabel: "टाइपिंग भाषा",
    numeralModeLabel: "अंक प्रणाली",
    sectionNumberingLabel: "खण्ड क्रमांकन",
    questionNumberingModeLabel: "प्रश्न क्रमांकन",
    mcqOptionNumberingLabel: "MCQ विकल्प लेबल",
    fontFamilyLabel: "दस्तावेज़ फ़ॉन्ट",
    phoneticTypingLabel: "फ़ोनेटिक टाइपिंग",
    voiceTypingLabel: "वॉइस टाइपिंग (वैकल्पिक)",
  },
  as: {
    // Flagged for native-speaker review
    appTitle: "প্ৰশ্নকাকত নিৰ্মাতা",
    newPaper: "নতুন প্ৰশ্নকাকত",
    undo: "পূৰ্বাৱস্থা",
    redo: "পুনৰ কৰক",
    questionEditorTitle: "প্ৰশ্ন সম্পাদক",
    marksSummaryTitle: "নম্বৰ সাৰাংশ",
    sectionsLabel: "বিভাগসমূহ",
    addQuestion: "প্ৰশ্ন যোগ কৰক",
    previewTitle: "লাইভ প্ৰশ্নকাকত",
    examSettingsTitle: "পৰীক্ষাৰ ছেটিংছ",
    tabExamInfo: "পৰীক্ষাৰ তথ্য",
    tabLanguage: "ভাষা",
    tabLayout: "লেআউট",
    tabTemplates: "টেমপ্লেট",
    interfaceLanguageLabel: "ইণ্টাৰফেচ ভাষা",
    paperLanguageLabel: "প্ৰশ্নকাকতৰ ভাষা",
    typingLanguageLabel: "টাইপিং ভাষা",
  },
  or: {
    // Flagged for native-speaker review
    appTitle: "ପ୍ରଶ୍ନପତ୍ର ନିର୍ମାତା",
    newPaper: "ନୂଆ ପ୍ରଶ୍ନପତ୍ର",
    undo: "ପୂର୍ବବତ୍",
    redo: "ପୁନଃ କରନ୍ତୁ",
    questionEditorTitle: "ପ୍ରଶ୍ନ ସମ୍ପାଦକ",
    marksSummaryTitle: "ମାର୍କ ସାରାଂଶ",
    sectionsLabel: "ବିଭାଗ",
    addQuestion: "ପ୍ରଶ୍ନ ଯୋଡ଼ନ୍ତୁ",
    previewTitle: "ଲାଇଭ୍ ପ୍ରଶ୍ନପତ୍ର",
    examSettingsTitle: "ପରୀକ୍ଷା ସେଟିଂସ୍",
    tabExamInfo: "ପରୀକ୍ଷା ତଥ୍ୟ",
    tabLanguage: "ଭାଷା",
    tabLayout: "ଲେଆଉଟ୍",
    tabTemplates: "ଟେମ୍ପଲେଟ୍",
    interfaceLanguageLabel: "ଇଣ୍ଟରଫେସ୍ ଭାଷା",
    paperLanguageLabel: "ପ୍ରଶ୍ନପତ୍ର ଭାଷା",
    typingLanguageLabel: "ଟାଇପିଂ ଭାଷା",
  },
  ur: {
    // Flagged for native-speaker review
    appTitle: "سوالنامہ ساز",
    newPaper: "نیا پرچہ",
    openProject: "پروجیکٹ کھولیں",
    saveProject: "محفوظ کریں",
    undo: "واپس",
    redo: "دوبارہ",
    questionEditorTitle: "سوال ایڈیٹر",
    marksSummaryTitle: "نمبروں کا خلاصہ",
    sectionsLabel: "حصے",
    addQuestion: "سوال شامل کریں",
    previewTitle: "لائیو پرچہ",
    examSettingsTitle: "امتحان کی ترتیبات",
    tabExamInfo: "امتحان کی معلومات",
    tabLanguage: "زبان",
    tabLayout: "لے آؤٹ",
    tabTemplates: "ٹیمپلیٹس",
    mobileTabQuestions: "سوالات",
    mobileTabPreview: "پیش نظارہ",
    mobileTabSettings: "ترتیبات",
    interfaceLanguageLabel: "انٹرفیس زبان",
    paperLanguageLabel: "پرچے کی زبان",
    typingLanguageLabel: "ٹائپنگ زبان",
    numeralModeLabel: "اعداد کا نظام",
  },
  ta: {
    // Flagged for native-speaker review
    appTitle: "வினாத்தாள் உருவாக்கி",
    newPaper: "புதிய தாள்",
    openProject: "திட்டத்தைத் திற",
    saveProject: "திட்டத்தைச் சேமி",
    undo: "செயல்தவிர்",
    redo: "மீண்டும் செய்",
    questionEditorTitle: "வினா திருத்தி",
    marksSummaryTitle: "மதிப்பெண் சுருக்கம்",
    sectionsLabel: "பிரிவுகள்",
    addQuestion: "வினா சேர்",
    previewTitle: "நேரடி வினாத்தாள்",
    downloadPdf: "PDF பதிவிறக்கு",
    examSettingsTitle: "தேர்வு அமைப்புகள்",
    tabExamInfo: "தேர்வு விவரம்",
    tabLanguage: "மொழி",
    tabLayout: "வடிவமைப்பு",
    tabTemplates: "வார்ப்புருக்கள்",
    interfaceLanguageLabel: "இடைமுக மொழி",
    paperLanguageLabel: "வினாத்தாள் மொழி",
    typingLanguageLabel: "தட்டச்சு மொழி",
    numeralModeLabel: "எண் முறை",
  },
  te: {
    // Flagged for native-speaker review
    appTitle: "ప్రశ్నపత్రం తయారీ",
    newPaper: "కొత్త పేపర్",
    openProject: "ప్రాజెక్ట్ తెరువు",
    saveProject: "ప్రాజెక్ట్ సేవ్ చేయి",
    undo: "రద్దు చేయి",
    redo: "మళ్ళీ చేయి",
    questionEditorTitle: "ప్రశ్న సంపాదకుడు",
    marksSummaryTitle: "మార్కుల సారాంశం",
    sectionsLabel: "విభాగాలు",
    addQuestion: "ప్రశ్న జోడించు",
    previewTitle: "లైవ్ ప్రశ్నపత్రం",
    downloadPdf: "PDF డౌన్‌లోడ్",
    examSettingsTitle: "పరీక్ష సెట్టింగులు",
    tabExamInfo: "పరీక్ష వివరాలు",
    tabLanguage: "భాష",
    tabLayout: "లేఅవుట్",
    tabTemplates: "టెంప్లేట్లు",
    interfaceLanguageLabel: "ఇంటర్‌ఫేస్ భాష",
    paperLanguageLabel: "పేపర్ భాష",
    typingLanguageLabel: "టైపింగ్ భాష",
    numeralModeLabel: "సంఖ్యా విధానం",
  },
  mr: {
    // Flagged for native-speaker review
    appTitle: "प्रश्नपत्रिका निर्माता",
    newPaper: "नवीन पेपर",
    openProject: "प्रकल्प उघडा",
    saveProject: "प्रकल्प जतन करा",
    undo: "पूर्ववत करा",
    redo: "पुन्हा करा",
    questionEditorTitle: "प्रश्न संपादक",
    marksSummaryTitle: "गुण सारांश",
    sectionsLabel: "विभाग",
    addQuestion: "प्रश्न जोडा",
    previewTitle: "थेट प्रश्नपत्रिका",
    downloadPdf: "PDF डाउनलोड करा",
    examSettingsTitle: "परीक्षा सेटिंग्ज",
    tabExamInfo: "परीक्षा माहिती",
    tabLanguage: "भाषा",
    tabLayout: "मांडणी",
    tabTemplates: "नमुने",
    interfaceLanguageLabel: "इंटरफेस भाषा",
    paperLanguageLabel: "पेपर भाषा",
    typingLanguageLabel: "टायपिंग भाषा",
    numeralModeLabel: "अंक प्रणाली",
  },
  gu: {
    // Flagged for native-speaker review
    appTitle: "પ્રશ્નપત્ર નિર્માતા",
    newPaper: "નવું પેપર",
    openProject: "પ્રોજેક્ટ ખોલો",
    saveProject: "પ્રોજેક્ટ સાચવો",
    undo: "પાછું લો",
    redo: "ફરી કરો",
    questionEditorTitle: "પ્રશ્ન સંપાદક",
    marksSummaryTitle: "ગુણ સારાંશ",
    sectionsLabel: "વિભાગો",
    addQuestion: "પ્રશ્ન ઉમેરો",
    previewTitle: "લાઇવ પ્રશ્નપત્ર",
    downloadPdf: "PDF ડાઉનલોડ કરો",
    examSettingsTitle: "પરીક્ષા સેટિંગ્સ",
    tabExamInfo: "પરીક્ષા માહિતી",
    tabLanguage: "ભાષા",
    tabLayout: "લેઆઉટ",
    tabTemplates: "ટેમ્પલેટ્સ",
    interfaceLanguageLabel: "ઇન્ટરફેસ ભાષા",
    paperLanguageLabel: "પેપર ભાષા",
    typingLanguageLabel: "ટાઇપિંગ ભાષા",
    numeralModeLabel: "અંક પદ્ધતિ",
  },
  kn: {
    // Flagged for native-speaker review
    appTitle: "ಪ್ರಶ್ನೆಪತ್ರಿಕೆ ತಯಾರಕ",
    newPaper: "ಹೊಸ ಪತ್ರಿಕೆ",
    openProject: "ಪ್ರಾಜೆಕ್ಟ್ ತೆರೆಯಿರಿ",
    saveProject: "ಪ್ರಾಜೆಕ್ಟ್ ಉಳಿಸಿ",
    undo: "ರದ್ದುಮಾಡು",
    redo: "ಮತ್ತೆ ಮಾಡು",
    questionEditorTitle: "ಪ್ರಶ್ನೆ ಸಂಪಾದಕ",
    marksSummaryTitle: "ಅಂಕಗಳ ಸಾರಾಂಶ",
    sectionsLabel: "ವಿಭಾಗಗಳು",
    addQuestion: "ಪ್ರಶ್ನೆ ಸೇರಿಸಿ",
    previewTitle: "ಲೈವ್ ಪ್ರಶ್ನೆಪತ್ರಿಕೆ",
    downloadPdf: "PDF ಡೌನ್‌ಲೋಡ್",
    examSettingsTitle: "ಪರೀಕ್ಷಾ ಸೆಟ್ಟಿಂಗ್‌ಗಳು",
    tabExamInfo: "ಪರೀಕ್ಷಾ ಮಾಹಿತಿ",
    tabLanguage: "ಭಾಷೆ",
    tabLayout: "ವಿನ್ಯಾಸ",
    tabTemplates: "ಟೆಂಪ್ಲೇಟ್‌ಗಳು",
    interfaceLanguageLabel: "ಇಂಟರ್ಫೇಸ್ ಭಾಷೆ",
    paperLanguageLabel: "ಪತ್ರಿಕೆಯ ಭಾಷೆ",
    typingLanguageLabel: "ಟೈಪಿಂಗ್ ಭಾಷೆ",
    numeralModeLabel: "ಸಂಖ್ಯಾ ಪದ್ಧತಿ",
  },
  ml: {
    // Flagged for native-speaker review
    appTitle: "ചോദ്യപേപ്പർ നിർമ്മാതാവ്",
    newPaper: "പുതിയ പേപ്പർ",
    openProject: "പ്രോജക്റ്റ് തുറക്കുക",
    saveProject: "പ്രോജക്റ്റ് സേവ് ചെയ്യുക",
    undo: "പഴയപടിയാക്കുക",
    redo: "വീണ്ടും ചെയ്യുക",
    questionEditorTitle: "ചോദ്യ എഡിറ്റർ",
    marksSummaryTitle: "മാർക്ക് സംഗ്രഹം",
    sectionsLabel: "വിഭാഗങ്ങൾ",
    addQuestion: "ചോദ്യം ചേർക്കുക",
    previewTitle: "തത്സമയ ചോദ്യപേപ്പർ",
    downloadPdf: "PDF ഡൗൺലോഡ്",
    examSettingsTitle: "പരീക്ഷാ ക്രമീകരണങ്ങൾ",
    tabExamInfo: "പരീക്ഷാ വിവരങ്ങൾ",
    tabLanguage: "ഭാഷ",
    tabLayout: "ലേഔട്ട്",
    tabTemplates: "ടെംപ്ലേറ്റുകൾ",
    interfaceLanguageLabel: "ഇന്റർഫേസ് ഭാಷ",
    paperLanguageLabel: "പേപ്പർ ഭാഷ",
    typingLanguageLabel: "ടൈപ്പിംഗ് ഭാಷ",
    numeralModeLabel: "അക്ക സംവിധാനം",
  },
  pa: {
    // Flagged for native-speaker review (Gurmukhi)
    appTitle: "ਪ੍ਰਸ਼ਨ ਪੱਤਰ ਨਿਰਮਾਤਾ",
    newPaper: "ਨਵਾਂ ਪੇਪਰ",
    openProject: "ਪ੍ਰੋਜੈਕਟ ਖੋਲ੍ਹੋ",
    saveProject: "ਪ੍ਰੋਜੈਕਟ ਸੰਭਾਲੋ",
    undo: "ਪਹਿਲਾਂ ਵਰਗਾ",
    redo: "ਦੁਬਾਰਾ ਕਰੋ",
    questionEditorTitle: "ਪ੍ਰਸ਼ਨ ਸੰਪਾਦਕ",
    marksSummaryTitle: "ਅੰਕ ਸਾਰਾਂਸ਼",
    sectionsLabel: "ਭਾਗ",
    addQuestion: "ਪ੍ਰਸ਼ਨ ਜੋੜੋ",
    previewTitle: "ਲਾਈਵ ਪ੍ਰਸ਼ਨ ਪੱਤਰ",
    downloadPdf: "PDF ਡਾਊਨਲੋਡ",
    examSettingsTitle: "ਪ੍ਰੀਖਿਆ ਸੈਟਿੰਗਾਂ",
    tabExamInfo: "ਪ੍ਰੀਖਿਆ ਜਾਣਕਾਰੀ",
    tabLanguage: "ਭਾਸ਼ਾ",
    tabLayout: "ਲੇਆਉਟ",
    tabTemplates: "ਟੈਂਪਲੇਟ",
    interfaceLanguageLabel: "ਇੰਟਰਫੇਸ ਭਾਸ਼ਾ",
    paperLanguageLabel: "ਪੇਪਰ ਭਾਸ਼ਾ",
    typingLanguageLabel: "ਟਾਈਪਿੰਗ ਭਾਸ਼ਾ",
    numeralModeLabel: "ਅੰਕ ਪ੍ਰਣਾਲੀ",
  },
  sa: {
    // Flagged for native-speaker review
    appTitle: "प्रश्नपत्रनिर्माता",
    newPaper: "नूतनपत्रम्",
    openProject: "परियोजनां उद्घाटयतु",
    saveProject: "परियोजनां रक्षतु",
    undo: "पूर्ववत्",
    redo: "पुनः करोतु",
    questionEditorTitle: "प्रश्नसम्पादकः",
    marksSummaryTitle: "अङ्कसारांशः",
    sectionsLabel: "खण्डाः",
    addQuestion: "प्रश्नं योजयतु",
    previewTitle: "जीवन्तं प्रश्नपत्रम्",
    downloadPdf: "PDF अवाप्नोतु",
    examSettingsTitle: "परीक्षाविन्यासाः",
    tabExamInfo: "परीक्षाविवरणम्",
    tabLanguage: "भाषा",
    tabLayout: "पृष्ठविन्यासः",
    tabTemplates: "प्रारूपाणि",
    interfaceLanguageLabel: "अन्तराफलकभाषा",
    paperLanguageLabel: "प्रश्नपत्रभाषा",
    typingLanguageLabel: "टङ्कणभाषा",
    numeralModeLabel: "सङ्ख्यापद्धतिः",
  },
  ne: {
    // Flagged for native-speaker review
    appTitle: "प्रश्नपत्र निर्माता",
    newPaper: "नयाँ प्रश्नपत्र",
    openProject: "परियोजना खोल्नुहोस्",
    saveProject: "परियोजना सुरक्षित गर्नुहोस्",
    undo: "पूर्ववत्",
    redo: "पुनः गर्नुहोस्",
    questionEditorTitle: "प्रश्न सम्पादक",
    marksSummaryTitle: "अङ्क सारांश",
    sectionsLabel: "खण्डहरू",
    addQuestion: "प्रश्न थप्नुहोस्",
    previewTitle: "प्रत्यक्ष प्रश्नपत्र",
    downloadPdf: "PDF डाउनलोड",
    examSettingsTitle: "परीक्षा सेटिङहरू",
    tabExamInfo: "परीक्षा विवरण",
    tabLanguage: "भाषा",
    tabLayout: "लेआउट",
    tabTemplates: "टेम्प्लेटहरू",
    interfaceLanguageLabel: "इन्टरफेस भाषा",
    paperLanguageLabel: "प्रश्नपत्र भाषा",
    typingLanguageLabel: "टाइपिङ भाषा",
    numeralModeLabel: "अङ्क प्रणाली",
  },
};

export function getUiDictionary(languageId: LanguageId): UiDictionary {
  const override = UI_OVERRIDES[languageId];
  return override ? { ...EN_UI_DICTIONARY, ...override } : EN_UI_DICTIONARY;
}

export function formatLocalizedValidationIssue(
  issue: MarksValidationIssue,
  languageId: LanguageId
): string {
  if (languageId === "bn") {
    if (issue.code === "AMBIGUOUS_OPTIONAL_MARKS") {
      return "এই ঐচ্ছিক বিভাগে প্রশ্নগুলোর নম্বর ভিন্ন। মোট নম্বর নির্বাচিত প্রশ্নের ওপর নির্ভর করবে।";
    }
    if (issue.code === "ATTEMPT_EXCEEDS_AVAILABLE") {
      return `উত্তর দেওয়ার সংখ্যা (${issue.params?.attemptCount ?? ""}) উপলব্ধ প্রশ্নের চেয়ে বেশি (${issue.params?.availableCount ?? ""})।`;
    }
    if (issue.code === "PASSING_MARKS_EXCEED_TOTAL") {
      return "পাশ নম্বর মোট পূর্ণমানের চেয়ে বেশি হতে পারবে না।";
    }
  }
  if (languageId === "hi") {
    if (issue.code === "AMBIGUOUS_OPTIONAL_MARKS") {
      return "इस वैकल्पिक खण्ड के प्रश्नों के अंक अलग-अलग हैं। कुल अंक चुने गए प्रश्नों पर निर्भर करेंगे।";
    }
    if (issue.code === "ATTEMPT_EXCEEDS_AVAILABLE") {
      return `हल करने वाले प्रश्नों की संख्या (${issue.params?.attemptCount ?? ""}) उपलब्ध प्रश्नों (${issue.params?.availableCount ?? ""}) से अधिक है।`;
    }
    if (issue.code === "PASSING_MARKS_EXCEED_TOTAL") {
      return "उत्तीर्णांक कुल पूर्णांक से अधिक नहीं हो सकते।";
    }
  }
  return issue.message;
}
