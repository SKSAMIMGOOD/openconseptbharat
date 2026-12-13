/**
 * Question Paper Maker — Multilingual & Script Architecture Types
 */

export type PrimaryLanguageId = "en" | "bn" | "hi" | "as" | "or" | "ur";

export type ExtendedLanguageId =
  | "ta"
  | "te"
  | "mr"
  | "gu"
  | "kn"
  | "ml"
  | "pa"
  | "sa"
  | "ne";

export type LanguageId = PrimaryLanguageId | ExtendedLanguageId;

export type TextDirection = "ltr" | "rtl";

export type NumberingSystemId =
  | "latn"
  | "beng"
  | "deva"
  | "orya"
  | "arab"
  | "arabext"
  | "tamldec"
  | "telu"
  | "gujr"
  | "knda"
  | "mlym"
  | "guru";

export type ScriptId =
  | "Latn"
  | "Beng"
  | "Deva"
  | "Orya"
  | "Arab"
  | "Taml"
  | "Telu"
  | "Gujr"
  | "Knda"
  | "Mlym"
  | "Guru";

export type NumeralMode = "auto" | "english" | "native";

export type SectionNumberingStyle =
  | "alpha-upper"
  | "alpha-lower"
  | "numeric"
  | "roman-upper"
  | "roman-lower"
  | "localized";

export type QuestionNumberingMode = "per-section" | "continuous";

export type QuestionNumberingStyle =
  | "auto"
  | "english"
  | "native"
  | "roman-upper";

export type McqOptionNumberingStyle =
  | "alpha-lower"
  | "alpha-upper"
  | "numeric"
  | "localized";

/**
 * Capability readiness status.
 * Phase 06 strictly marks unimplemented transliteration & voice recognition
 * capabilities as "planned" or "unavailable".
 */
export type LanguageCapabilityStatus = "available" | "planned" | "unavailable";

export interface LanguageFontConfig {
  readonly primaryFontFamily: string;
  readonly fallbackFonts: readonly string[];
  readonly fontResourceIds: readonly string[];
  readonly license: string;
  /** Technical integration note for later phases */
  readonly integrationNote: string;
}

export interface LanguageCapabilityProfile {
  readonly interfaceTranslation: boolean;
  readonly paperRendering: boolean;
  readonly transliteration: LanguageCapabilityStatus;
  readonly transliterationEngineNote: string;
  readonly voiceRecognition: LanguageCapabilityStatus;
  readonly voiceRecognitionBcp47: string;
}

export interface LanguageDefaultLabels {
  readonly section: string;
  readonly marks: string;
  readonly fullMarks: string;
  readonly time: string;
  readonly generalInstructions: string;
  readonly orLabel: string;
  readonly page: string;
  readonly answerKey: string;
}

export interface LanguageDefinition {
  readonly id: LanguageId;
  readonly tier: "primary" | "extended";
  readonly bcp47: string;
  readonly scriptId: ScriptId;
  readonly englishName: string;
  readonly nativeName: string;
  readonly direction: TextDirection;
  readonly numberingSystem: NumberingSystemId;
  readonly supportedNumberingSystems: readonly NumberingSystemId[];
  readonly defaultNumeralMode: NumeralMode;
  readonly fontConfig: LanguageFontConfig;
  readonly capabilities: LanguageCapabilityProfile;
  readonly defaultLabels: LanguageDefaultLabels;
}

/**
 * Independent language & numbering settings on a Question Paper document.
 * Changing interfaceLanguage or paperLanguage must never overwrite or auto-translate
 * user-authored question content.
 */
export interface LanguageConfiguration {
  /** Language of the editor chrome / UI labels (workspace preference) */
  interfaceLanguage: LanguageId;
  /** Primary language of the question paper headers and default labels */
  paperLanguage: LanguageId;
  /** Active keyboard / phonetic typing target language (input preference for Phase 07) */
  typingLanguage: LanguageId;
  /** Numeral display mode on the question paper */
  numeralMode?: NumeralMode;
  /** Section heading numbering style */
  sectionNumberingStyle?: SectionNumberingStyle;
  /** Question numbering reset mode */
  questionNumberingMode?: QuestionNumberingMode;
  /** Question numbering script/style */
  questionNumberingStyle?: QuestionNumberingStyle;
  /** MCQ option label style */
  mcqOptionNumberingStyle?: McqOptionNumberingStyle;
}
