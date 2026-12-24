/**
 * Free Family Tree Maker — Multilingual Dictionary & Font Helper
 *
 * Reuses `LanguageId` and `LANGUAGE_REGISTRY` from
 * `src/lib/question-paper-maker/` without rebuilding the multilingual system.
 *
 * English (`en`) is the default language and complete fallback.
 * Bengali (`bn`) and Hindi (`hi`) have full Phase 2 translations.
 * Remaining languages in the 15-language registry fall back cleanly to English
 * for missing keys and report `"english-fallback"` coverage honestly.
 */

import {
  getLanguageDefinition,
  LANGUAGE_REGISTRY,
} from "../../question-paper-maker/constants/languages.ts";
import type { LanguageId } from "../../question-paper-maker/types/language.ts";
import type { AddressFieldKey, MemberTableColumnId } from "../types/document.ts";
import type { LivingStatus } from "../types/family.ts";

export type RelationshipLabelKey =
  | "self"
  | "father"
  | "mother"
  | "parent"
  | "son"
  | "daughter"
  | "child"
  | "spouse"
  | "brother"
  | "sister"
  | "sibling"
  | "grandfather"
  | "grandmother"
  | "grandparent"
  | "grandson"
  | "granddaughter"
  | "grandchild"
  | "connectedRelative"
  | "multipleConnections"
  | "unrelated";

export interface FamilyTreeDictionary {
  document: {
    defaultDocumentTitle: string;
    deceasedPrefix: string;
    deceasedSuffix: string;
    declarationHeading: string;
    placeLabel: string;
    dateLabel: string;
    applicantSignature: string;
    witnessSignature1: string;
    witnessSignature2: string;
    preparedNotice: string;
  };
  addressFields: Record<AddressFieldKey, string>;
  tableColumns: Record<MemberTableColumnId, string>;
  relationships: Record<RelationshipLabelKey, string>;
  livingStatus: Record<LivingStatus, string>;
  fields: {
    fullName: string;
    gender: string;
    livingStatus: string;
    dateOfBirth: string;
    dateOfDeath: string;
    age: string;
    address: string;
    remarks: string;
    relationshipNature: string;
    customLabel: string;
  };
  actions: {
    createFamilyTree: string;
    addMember: string;
    editMember: string;
    deleteMember: string;
    save: string;
    cancel: string;
    undo: string;
    redo: string;
    startingAncestor: string;
    language: string;
  };
  validation: {
    nameRequired: string;
    selfReferencing: string;
    circularAncestry: string;
    duplicateConnection: string;
    parentSpouseConflict: string;
    missingMember: string;
    replacementRootRequired: string;
    invalidAge: string;
    invalidDateOrder: string;
  };
}

export const EN_DICTIONARY: FamilyTreeDictionary = {
  document: {
    defaultDocumentTitle: "Family Genealogy",
    deceasedPrefix: "Late",
    deceasedSuffix: "Deceased",
    declarationHeading: "Declaration",
    placeLabel: "Place",
    dateLabel: "Date",
    applicantSignature: "Applicant's Signature",
    witnessSignature1: "Witness 1 Signature",
    witnessSignature2: "Witness 2 Signature",
    preparedNotice:
      "User-prepared supporting genealogy document. Office-specific acceptance requirements may vary.",
  },
  addressFields: {
    villageOrTown: "Village / Town",
    wardNumber: "Ward No.",
    panchayatOrMunicipality: "Gram Panchayat / Municipality",
    postOffice: "Post Office",
    policeStation: "Police Station",
    block: "Block",
    subdivision: "Subdivision",
    district: "District",
    state: "State",
    pinCode: "PIN Code",
    customReference: "Reference",
  },
  tableColumns: {
    serial: "Sl. No.",
    fullName: "Full Name",
    relationship: "Relationship",
    parentOrSpouse: "Parent / Spouse",
    livingStatus: "Status",
    age: "Age",
    dateOfBirth: "Date of Birth",
    dateOfDeath: "Date of Death",
    address: "Address",
    remarks: "Remarks",
  },
  relationships: {
    self: "Self (Starting Ancestor)",
    father: "Father",
    mother: "Mother",
    parent: "Parent",
    son: "Son",
    daughter: "Daughter",
    child: "Child",
    spouse: "Spouse",
    brother: "Brother",
    sister: "Sister",
    sibling: "Sibling",
    grandfather: "Grandfather",
    grandmother: "Grandmother",
    grandparent: "Grandparent",
    grandson: "Grandson",
    granddaughter: "Granddaughter",
    grandchild: "Grandchild",
    connectedRelative: "Connected Relative",
    multipleConnections: "Multiple Connections",
    unrelated: "Disconnected Branch",
  },
  livingStatus: {
    living: "Living",
    deceased: "Deceased",
    unknown: "Unknown",
  },
  fields: {
    fullName: "Full Name",
    gender: "Gender",
    livingStatus: "Living Status",
    dateOfBirth: "Date of Birth",
    dateOfDeath: "Date of Death",
    age: "Age",
    address: "Address",
    remarks: "Remarks",
    relationshipNature: "Relationship Nature",
    customLabel: "Custom Relationship Label",
  },
  actions: {
    createFamilyTree: "Create Family Tree",
    addMember: "Add Member",
    editMember: "Edit",
    deleteMember: "Delete",
    save: "Save",
    cancel: "Cancel",
    undo: "Undo",
    redo: "Redo",
    startingAncestor: "Starting Ancestor",
    language: "Document Language",
  },
  validation: {
    nameRequired: "Please enter a full name for the family member.",
    selfReferencing: "A member cannot be connected to themselves.",
    circularAncestry:
      "This connection would create a circular ancestry loop, which is not allowed.",
    duplicateConnection: "This relationship connection already exists.",
    parentSpouseConflict:
      "Two members cannot simultaneously have both a parent-child and a spouse relationship.",
    missingMember: "One or more selected family members could not be found.",
    replacementRootRequired:
      "Please select a new starting ancestor before removing the current one.",
    invalidAge: "Age must be a valid non-negative number.",
    invalidDateOrder: "Date of death cannot be earlier than date of birth.",
  },
};

const BN_DICTIONARY: FamilyTreeDictionary = {
  document: {
    defaultDocumentTitle: "পারিবারিক বংশতালিকা",
    deceasedPrefix: "প্রয়াত",
    deceasedSuffix: "মৃত",
    declarationHeading: "ঘোষণাপত্র",
    placeLabel: "স্থান",
    dateLabel: "তারিখ",
    applicantSignature: "আবেদনকারীর স্বাক্ষর",
    witnessSignature1: "সাক্ষী ১-এর স্বাক্ষর",
    witnessSignature2: "সাক্ষী ২-এর স্বাক্ষর",
    preparedNotice:
      "ব্যবহারকারী কর্তৃক প্রস্তুতকৃত সহায়ক বংশতালিকা নথি। দপ্তরভেদে গ্রহণযোগ্যতার নিয়ম ভিন্ন হতে পারে।",
  },
  addressFields: {
    villageOrTown: "গ্রাম / শহর",
    wardNumber: "ওয়ার্ড নং",
    panchayatOrMunicipality: "গ্রাম পঞ্চায়েত / পৌরসভা",
    postOffice: "ডাকঘর",
    policeStation: "থানা",
    block: "ব্লক",
    subdivision: "মহকুমা",
    district: "জেলা",
    state: "রাজ্য",
    pinCode: "পিন কোড",
    customReference: "সূত্র",
  },
  tableColumns: {
    serial: "ক্র. নং",
    fullName: "পূর্ণ নাম",
    relationship: "সম্পর্ক",
    parentOrSpouse: "পিতা-মাতা / স্বামী-স্ত্রী",
    livingStatus: "অবস্থা",
    age: "বয়স",
    dateOfBirth: "জন্ম তারিখ",
    dateOfDeath: "মৃত্যু তারিখ",
    address: "ঠিকানা",
    remarks: "মন্তব্য",
  },
  relationships: {
    self: "স্বয়ং (মূল পূর্বপুরুষ)",
    father: "পিতা",
    mother: "মাতা",
    parent: "অভিভাবক",
    son: "পুত্র",
    daughter: "কন্যা",
    child: "সন্তান",
    spouse: "স্বামী / স্ত্রী",
    brother: "ভাই",
    sister: "বোন",
    sibling: "সহোদর / সহোদরা",
    grandfather: "পিতামহ / মাতামহ",
    grandmother: "পিতামহী / মাতামহী",
    grandparent: "পিতামহ-মাতামহ",
    grandson: "নাতি",
    granddaughter: "নাতনি",
    grandchild: "নাতি / নাতনি",
    connectedRelative: "সম্পর্কিত আত্মীয়",
    multipleConnections: "একাধিক সম্পর্ক",
    unrelated: "বিচ্ছিন্ন শাখা",
  },
  livingStatus: {
    living: "জীবিত",
    deceased: "মৃত",
    unknown: "অজানা",
  },
  fields: {
    fullName: "পূর্ণ নাম",
    gender: "লিঙ্গ",
    livingStatus: "জীবিত অবস্থা",
    dateOfBirth: "জন্ম তারিখ",
    dateOfDeath: "মৃত্যু তারিখ",
    age: "বয়স",
    address: "ঠিকানা",
    remarks: "মন্তব্য",
    relationshipNature: "সম্পর্কের ধরন",
    customLabel: "কাস্টম সম্পর্কের নাম",
  },
  actions: {
    createFamilyTree: "বংশতালিকা তৈরি করুন",
    addMember: "সদস্য যোগ করুন",
    editMember: "সম্পাদনা",
    deleteMember: "মুছুন",
    save: "সংরক্ষণ করুন",
    cancel: "বাতিল",
    undo: "পূর্বাবস্থায় ফিরুন",
    redo: "পুনরায় করুন",
    startingAncestor: "মূল পূর্বপুরুষ",
    language: "নথির ভাষা",
  },
  validation: {
    nameRequired: "অনুগ্রহ করে সদস্যের পূর্ণ নাম লিখুন।",
    selfReferencing: "একজন সদস্যকে নিজের সাথে যুক্ত করা যাবে না।",
    circularAncestry:
      "এই সংযোগটি বংশতালিকায় চক্রাকার সম্পর্ক তৈরি করবে, যা অনুমোদিত নয়।",
    duplicateConnection: "এই সম্পর্কটি ইতিমধ্যেই বিদ্যমান।",
    parentSpouseConflict:
      "দুজন সদস্যের মধ্যে একই সাথে পিতা-মাতা/সন্তান এবং স্বামী-স্ত্রীর সম্পর্ক থাকতে পারে না।",
    missingMember: "নির্বাচিত এক বা একাধিক সদস্যকে খুঁজে পাওয়া যায়নি।",
    replacementRootRequired:
      "বর্তমান মূল পূর্বপুরুষকে অপসারণের আগে অনুগ্রহ করে নতুন মূল পূর্বপুরুষ নির্বাচন করুন।",
    invalidAge: "বয়স অবশ্যই একটি বৈধ অ-ঋণাত্মক সংখ্যা হতে হবে।",
    invalidDateOrder: "মৃত্যুর তারিখ জন্মের তারিখের আগে হতে পারে না।",
  },
};

const HI_DICTIONARY: FamilyTreeDictionary = {
  document: {
    defaultDocumentTitle: "पारिवारिक वंशावली",
    deceasedPrefix: "स्वर्गीय",
    deceasedSuffix: "दिवंगत",
    declarationHeading: "घोषणा",
    placeLabel: "स्थान",
    dateLabel: "दिनांक",
    applicantSignature: "आवेदक के हस्ताक्षर",
    witnessSignature1: "गवाह 1 के हस्ताक्षर",
    witnessSignature2: "गवाह 2 के हस्ताक्षर",
    preparedNotice:
      "उपयोगकर्ता द्वारा तैयार सहायक वंशावली दस्तावेज़। कार्यालय के अनुसार आवश्यकताएँ भिन्न हो सकती हैं।",
  },
  addressFields: {
    villageOrTown: "ग्राम / नगर",
    wardNumber: "वार्ड संख्या",
    panchayatOrMunicipality: "ग्राम पंचायत / नगर पालिका",
    postOffice: "डाकघर",
    policeStation: "थाना",
    block: "प्रखंड / ब्लॉक",
    subdivision: "अनुमंडल",
    district: "जिला",
    state: "राज्य",
    pinCode: "पिन कोड",
    customReference: "संदर्भ",
  },
  tableColumns: {
    serial: "क्र. सं.",
    fullName: "पूरा नाम",
    relationship: "संबंध",
    parentOrSpouse: "माता-पिता / जीवनसाथी",
    livingStatus: "स्थिति",
    age: "आयु",
    dateOfBirth: "जन्म तिथि",
    dateOfDeath: "मृत्यु तिथि",
    address: "पता",
    remarks: "टिप्पणी",
  },
  relationships: {
    self: "स्वयं (प्रारंभिक पूर्वज)",
    father: "पिता",
    mother: "माता",
    parent: "अभिभावक",
    son: "पुत्र",
    daughter: "पुत्री",
    child: "संतान",
    spouse: "पति / पत्नी",
    brother: "भाई",
    sister: "बहन",
    sibling: "भाई / बहन",
    grandfather: "दादा / नाना",
    grandmother: "दादी / नानी",
    grandparent: "दादा-दादी / नाना-नानी",
    grandson: "पोता / नाती",
    granddaughter: "पोती / नातिन",
    grandchild: "पोता-पोती / नाती-नातिन",
    connectedRelative: "संबंधित परिजन",
    multipleConnections: "एकाधिक संबंध",
    unrelated: "पृथक शाखा",
  },
  livingStatus: {
    living: "जीवित",
    deceased: "दिवंगत",
    unknown: "अज्ञात",
  },
  fields: {
    fullName: "पूरा नाम",
    gender: "लिंग",
    livingStatus: "जीवित स्थिति",
    dateOfBirth: "जन्म तिथि",
    dateOfDeath: "मृत्यु तिथि",
    age: "आयु",
    address: "पता",
    remarks: "टिप्पणी",
    relationshipNature: "संबंध का प्रकार",
    customLabel: "कस्टम संबंध लेबल",
  },
  actions: {
    createFamilyTree: "वंशावली बनाएं",
    addMember: "सदस्य जोड़ें",
    editMember: "संपादित करें",
    deleteMember: "हटाएं",
    save: "सहेजें",
    cancel: "रद्द करें",
    undo: "पूर्ववत करें",
    redo: "पुनः करें",
    startingAncestor: "प्रारंभिक पूर्वज",
    language: "दस्तावेज़ की भाषा",
  },
  validation: {
    nameRequired: "कृपया परिवार के सदस्य का पूरा नाम दर्ज करें।",
    selfReferencing: "किसी सदस्य को स्वयं से नहीं जोड़ा जा सकता।",
    circularAncestry:
      "यह संबंध वंशावली में चक्रीय लूप बनाएगा, जो मान्य नहीं है।",
    duplicateConnection: "यह संबंध पहले से मौजूद है।",
    parentSpouseConflict:
      "दो सदस्यों के बीच एक साथ माता-पिता/संतान और पति-पत्नी का संबंध नहीं हो सकता।",
    missingMember: "चयनित एक या अधिक सदस्य नहीं मिले।",
    replacementRootRequired:
      "वर्तमान प्रारंभिक पूर्वज को हटाने से पहले कृपया नया प्रारंभिक पूर्वज चुनें।",
    invalidAge: "आयु एक वैध गैर-नकारात्मक संख्या होनी चाहिए।",
    invalidDateOrder: "मृत्यु तिथि जन्म तिथि से पहले नहीं हो सकती।",
  },
};

const DICTIONARY_MAP: Partial<Record<LanguageId, FamilyTreeDictionary>> = {
  en: EN_DICTIONARY,
  bn: BN_DICTIONARY,
  hi: HI_DICTIONARY,
};

export type DictionaryCoverageStatus = "complete" | "english-fallback";

export function getFamilyTreeDictionary(
  language: LanguageId = "en"
): FamilyTreeDictionary {
  return DICTIONARY_MAP[language] ?? EN_DICTIONARY;
}

export function getDictionaryCoverage(
  language: LanguageId
): DictionaryCoverageStatus {
  return DICTIONARY_MAP[language] ? "complete" : "english-fallback";
}

export function getSupportedDocumentLanguages() {
  return LANGUAGE_REGISTRY.map((lang) => ({
    id: lang.id,
    englishName: lang.englishName,
    nativeName: lang.nativeName,
    direction: lang.direction,
    fontFamily: lang.fontConfig.primaryFontFamily,
    coverage: getDictionaryCoverage(lang.id),
  }));
}

export function getDocumentFontFamilyForLanguage(language: LanguageId): string {
  return getLanguageDefinition(language).fontConfig.primaryFontFamily;
}
