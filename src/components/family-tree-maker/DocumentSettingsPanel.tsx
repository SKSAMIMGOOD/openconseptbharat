"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronRight, PanelRightClose, Sliders } from "lucide-react";
import { LocalizedTextInput } from "@/components/question-paper-maker/inputs/LocalizedTextInput";
import {
  FORMAL_TEMPLATES_LIST,
  getDictionaryCoverage,
  getDocumentFontFamilyForLanguage,
  getFamilyTreeDictionary,
  getSupportedDocumentLanguages,
  type AdaptiveLayoutMode,
  type AddressFieldKey,
  type DeceasedDisplayMode,
  type DocumentBorderStyle,
  type EstimatedMemberPreset,
  type FamilyTreeDocumentSettings,
  type FamilyTreeTemplateId,
  type FormalTemplateConfig,
  type HeadingAlignment,
  type LayoutDensityMode,
  type MemberBoxBorderStyle,
  type MemberBoxCornerStyle,
  type MemberTableColumnId,
} from "@/lib/family-tree-maker";
import { STANDARD_PAPER_SIZES } from "@/lib/question-paper-maker/constants/page-layout";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";
import type {
  PageOrientation,
  PaperSizeId,
} from "@/lib/question-paper-maker/types/page-layout";
import type {
  FamilyMember,
  IndependentTextObject,
  LayoutNode,
  MemberId,
  MemberNodeOverride,
} from "@/lib/family-tree-maker";
import { ObjectPropertiesPanel } from "./ObjectPropertiesPanel";

import { cn } from "@/lib/utils/cn";

interface DocumentSettingsPanelProps {
  settings: FamilyTreeDocumentSettings;
  members?: readonly FamilyMember[];
  layoutNodes?: readonly LayoutNode[];
  selectedMemberId?: MemberId | null;
  selectedTextObjectId?: string | null;
  activeTab?: "document" | "object";
  onTabChange?: (tab: "document" | "object") => void;
  onSelectMember?: (id: MemberId) => void;
  onSelectTextObject?: (id: string) => void;
  onEditMemberDetails?: (id: MemberId) => void;
  onUpdateMemberOverride?: (
    memberId: MemberId,
    patch: Partial<MemberNodeOverride>,
    transactionId?: string
  ) => void;
  onResetMemberPosition?: (memberId: MemberId) => void;
  onResetMemberAppearance?: (memberId: MemberId) => void;
  onResetAllPositions?: () => void;
  onClearAllCustomizations?: () => void;
  onUpdateTextObject?: (
    id: string,
    patch: Partial<IndependentTextObject>,
    transactionId?: string
  ) => void;
  onDeleteTextObject?: (id: string) => void;
  onUpdateSettings: (updates: Partial<FamilyTreeDocumentSettings>) => void;
  onCollapsePanel?: () => void;
}

type SettingsGroupId =
  | "document"
  | "page-layout"
  | "appearance"
  | "additional";

const ALL_TABLE_COLUMNS: MemberTableColumnId[] = [
  "serial",
  "fullName",
  "relationship",
  "parentOrSpouse",
  "livingStatus",
  "age",
  "dateOfBirth",
  "dateOfDeath",
  "address",
  "remarks",
];

const ADDRESS_KEYS: Exclude<AddressFieldKey, "customReference">[] = [
  "villageOrTown",
  "wardNumber",
  "panchayatOrMunicipality",
  "postOffice",
  "policeStation",
  "block",
  "subdivision",
  "district",
  "state",
  "pinCode",
];

const MiniTemplateThumb: React.FC<{
  layout: FormalTemplateConfig["thumbnailLayout"];
}> = ({ layout }) => (
  <svg
    viewBox="0 0 48 36"
    className="w-11 h-8 rounded border border-surface-300 bg-white shrink-0"
    aria-hidden="true"
  >
    <rect x="1.5" y="1.5" width="45" height="33" fill="none" stroke="#9CA3AF" strokeWidth="0.8" />
    <line x1="12" y1="5.5" x2="36" y2="5.5" stroke="#111827" strokeWidth="1.2" />
    {layout === "vertical" && (
      <>
        <rect x="18" y="9" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
        <line x1="24" y1="14" x2="24" y2="18.5" stroke="#374151" strokeWidth="0.7" />
        <line x1="13" y1="18.5" x2="35" y2="18.5" stroke="#374151" strokeWidth="0.7" />
        <rect x="7" y="21" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
        <rect x="29" y="21" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
      </>
    )}
    {layout === "horizontal" && (
      <>
        <rect x="5" y="14.5" width="10" height="6" fill="none" stroke="#111827" strokeWidth="0.9" />
        <line x1="15" y1="17.5" x2="22" y2="17.5" stroke="#374151" strokeWidth="0.7" />
        <line x1="22" y1="11" x2="22" y2="25" stroke="#374151" strokeWidth="0.7" />
        <rect x="26" y="8.5" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
        <rect x="26" y="22.5" width="12" height="5" fill="none" stroke="#111827" strokeWidth="0.9" />
      </>
    )}
    {layout === "compact" && (
      <>
        <rect x="19" y="8.5" width="10" height="3.8" fill="none" stroke="#111827" strokeWidth="0.8" />
        <line x1="10" y1="15" x2="38" y2="15" stroke="#374151" strokeWidth="0.7" />
        <rect x="5" y="17.5" width="9" height="3.8" fill="none" stroke="#111827" strokeWidth="0.8" />
        <rect x="19.5" y="17.5" width="9" height="3.8" fill="none" stroke="#111827" strokeWidth="0.8" />
        <rect x="34" y="17.5" width="9" height="3.8" fill="none" stroke="#111827" strokeWidth="0.8" />
      </>
    )}
    {layout === "table" && (
      <>
        <rect x="18" y="8.5" width="12" height="4" fill="none" stroke="#111827" strokeWidth="0.8" />
        <rect x="8" y="15" width="10" height="4" fill="none" stroke="#111827" strokeWidth="0.8" />
        <rect x="30" y="15" width="10" height="4" fill="none" stroke="#111827" strokeWidth="0.8" />
        <rect x="7" y="22" width="34" height="9" fill="none" stroke="#111827" strokeWidth="0.7" />
        <line x1="7" y1="25" x2="41" y2="25" stroke="#374151" strokeWidth="0.6" />
      </>
    )}
  </svg>
);

export const DocumentSettingsPanel: React.FC<DocumentSettingsPanelProps> = ({
  settings,
  members = [],
  layoutNodes = [],
  selectedMemberId = null,
  selectedTextObjectId = null,
  activeTab = "document",
  onTabChange,
  onSelectMember,
  onSelectTextObject,
  onEditMemberDetails,
  onUpdateMemberOverride,
  onResetMemberPosition,
  onResetMemberAppearance,
  onResetAllPositions,
  onClearAllCustomizations,
  onUpdateTextObject,
  onDeleteTextObject,
  onUpdateSettings,
  onCollapsePanel,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<SettingsGroupId, boolean>>({
    document: true,
    "page-layout": false,
    appearance: false,
    additional: false,
  });

  const dict = getFamilyTreeDictionary(settings.language);
  const supportedLanguages = getSupportedDocumentLanguages();
  const langCoverage = getDictionaryCoverage(settings.language);
  const activeCols = settings.memberTable?.visibleColumns ?? [
    "serial",
    "fullName",
    "relationship",
    "parentOrSpouse",
    "livingStatus",
  ];

  const toggleGroup = (id: SettingsGroupId) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <aside
      aria-label="Document Settings"
      className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 flex flex-col min-h-0 h-full overflow-hidden"
    >
      <div className="px-2.5 py-2 border-b border-surface-200 dark:border-surface-800 flex items-center justify-between gap-1.5 shrink-0 bg-surface-50/70 dark:bg-surface-950/60">
        {onCollapsePanel && (
          <button
            type="button"
            onClick={onCollapsePanel}
            title="Collapse Properties panel"
            aria-label="Collapse Properties panel"
            className="hidden lg:inline-flex p-1 rounded-md text-surface-500 hover:text-surface-800 hover:bg-surface-200/70 dark:hover:bg-surface-800 shrink-0"
          >
            <PanelRightClose className="w-3.5 h-3.5" />
          </button>
        )}
        <div className="grid grid-cols-2 gap-1 flex-1 min-w-0 rounded-lg bg-surface-100 dark:bg-surface-900 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => onTabChange?.("document")}
            className={cn(
              "py-1.5 px-2 rounded-md font-semibold transition-colors inline-flex items-center justify-center gap-1",
              activeTab === "document"
                ? "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 shadow-sm"
                : "text-surface-500 dark:text-surface-400"
            )}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Document</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange?.("object")}
            className={cn(
              "py-1.5 px-2 rounded-md font-semibold transition-colors inline-flex items-center justify-center gap-1",
              activeTab === "object"
                ? "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 shadow-sm"
                : "text-surface-500 dark:text-surface-400"
            )}
          >
            <span>Object Properties</span>
          </button>
        </div>
      </div>

      {activeTab === "object" &&
      onUpdateMemberOverride &&
      onResetMemberPosition &&
      onResetMemberAppearance &&
      onUpdateTextObject &&
      onDeleteTextObject ? (
        <ObjectPropertiesPanel
          members={members}
          layoutNodes={layoutNodes}
          settings={settings}
          selectedMemberId={selectedMemberId}
          selectedTextObjectId={selectedTextObjectId}
          onSelectMember={(id) => onSelectMember?.(id)}
          onSelectTextObject={(id) => onSelectTextObject?.(id)}
          onEditMemberDetails={(id) => onEditMemberDetails?.(id)}
          onUpdateMemberOverride={onUpdateMemberOverride}
          onResetMemberPosition={onResetMemberPosition}
          onResetMemberAppearance={onResetMemberAppearance}
          onUpdateTextObject={onUpdateTextObject}
          onDeleteTextObject={onDeleteTextObject}
        />
      ) : (
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-surface-200 dark:divide-surface-800 text-xs">
        {/* 1. DOCUMENT GROUP */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup("document")}
            aria-expanded={openGroups.document}
            className="w-full px-4 py-3 flex items-center justify-between font-bold text-surface-900 dark:text-surface-100 hover:bg-surface-50 dark:hover:bg-surface-800/50"
          >
            <span>Document</span>
            {openGroups.document ? (
              <ChevronDown className="w-4 h-4 text-surface-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-surface-500" />
            )}
          </button>

          {openGroups.document && (
            <div className="px-4 pb-4 space-y-4">
              {/* Formal Templates */}
              <div className="space-y-1.5">
                <span className="block font-semibold text-surface-700 dark:text-surface-300">
                  Formal Template
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  {FORMAL_TEMPLATES_LIST.map((tpl) => {
                    const isSelected = tpl.id === settings.templateId;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            templateId: tpl.id as FamilyTreeTemplateId,
                          })
                        }
                        aria-pressed={isSelected}
                        className={cn(
                          "flex items-center gap-2.5 p-2 rounded-xl border text-left transition-colors",
                          isSelected
                            ? "border-violet-500 bg-violet-50/70 dark:bg-violet-950/40"
                            : "border-surface-200 dark:border-surface-800 hover:border-surface-300 dark:hover:border-surface-700"
                        )}
                      >
                        <MiniTemplateThumb layout={tpl.thumbnailLayout} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-surface-900 dark:text-surface-100 truncate">
                              {tpl.displayName}
                            </span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-surface-500 dark:text-surface-400 line-clamp-1">
                            {tpl.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Document Language */}
              <label className="block space-y-1">
                <span className="font-semibold text-surface-700 dark:text-surface-300">
                  {dict.actions.language}
                </span>
                <select
                  value={settings.language}
                  onChange={(e) => {
                    const nextLang = e.target.value as LanguageId;
                    onUpdateSettings({
                      language: nextLang,
                      typography: {
                        ...settings.typography,
                        fontFamily: getDocumentFontFamilyForLanguage(nextLang),
                      },
                    });
                  }}
                  className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
                >
                  {supportedLanguages.map((lang) => (
                    <option key={lang.id} value={lang.id}>
                      {lang.englishName} ({lang.nativeName})
                    </option>
                  ))}
                </select>
                {langCoverage === "english-fallback" && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    System labels for this script currently use English fallback; your personal names render in Unicode.
                  </p>
                )}
              </label>

              {/* Document Heading */}
              <div className="space-y-2">
                <label className="block">
                  <span className="font-semibold text-surface-700 dark:text-surface-300">
                    Document Title
                  </span>
                  <LocalizedTextInput
                    value={
                      settings.heading?.isCustomTitle
                        ? settings.documentTitle
                        : dict.document.defaultDocumentTitle
                    }
                    onChangeText={(nextTitle) =>
                      onUpdateSettings({
                        documentTitle: nextTitle,
                        heading: { ...settings.heading, isCustomTitle: true },
                      })
                    }
                    ariaLabel="Document Title"
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
                  />
                </label>
                {settings.heading?.isCustomTitle && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        documentTitle: dict.document.defaultDocumentTitle,
                        heading: { ...settings.heading, isCustomTitle: false },
                      })
                    }
                    className="text-[11px] text-violet-600 dark:text-violet-400 hover:underline"
                  >
                    Reset to localized default title
                  </button>
                )}
                <LocalizedTextInput
                  placeholder="Subtitle (optional)"
                  value={settings.heading?.subtitle ?? ""}
                  onChangeText={(nextSub) =>
                    onUpdateSettings({
                      heading: { ...settings.heading, subtitle: nextSub },
                    })
                  }
                  ariaLabel="Document Subtitle"
                  className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
                />
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label="Heading Alignment"
                    value={settings.heading?.alignment ?? "center"}
                    onChange={(e) =>
                      onUpdateSettings({
                        heading: {
                          ...settings.heading,
                          alignment: e.target.value as HeadingAlignment,
                        },
                      })
                    }
                    className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                  >
                    <option value="left">Align Left</option>
                    <option value="center">Align Center</option>
                    <option value="right">Align Right</option>
                  </select>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.heading?.showUnderline ?? true}
                      onChange={(e) =>
                        onUpdateSettings({
                          heading: {
                            ...settings.heading,
                            showUnderline: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>Underline</span>
                  </label>
                </div>
              </div>

              {/* Address Information */}
              <div className="space-y-2 pt-1 border-t border-surface-100 dark:border-surface-800">
                <label className="flex items-center justify-between font-semibold text-surface-700 dark:text-surface-300 cursor-pointer">
                  <span>Address Information</span>
                  <input
                    type="checkbox"
                    checked={settings.display.showAddressSection}
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          showAddressSection: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
                {settings.display.showAddressSection && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-1.5">
                      {ADDRESS_KEYS.map((key) => {
                        const isNumericField =
                          key === "wardNumber" || key === "pinCode";
                        const val = (settings.address?.[key] as string) ?? "";
                        const onVal = (nextVal: string) =>
                          onUpdateSettings({
                            address: {
                              ...settings.address,
                              [key]: nextVal,
                            },
                          });
                        return isNumericField ? (
                          <input
                            key={key}
                            type="text"
                            placeholder={dict.addressFields[key]}
                            value={val}
                            onChange={(e) => onVal(e.target.value)}
                            className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                          />
                        ) : (
                          <LocalizedTextInput
                            key={key}
                            placeholder={dict.addressFields[key]}
                            value={val}
                            onChangeText={onVal}
                            ariaLabel={dict.addressFields[key]}
                            className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                          />
                        );
                      })}
                    </div>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer text-surface-600 dark:text-surface-400">
                      <input
                        type="checkbox"
                        checked={Boolean(
                          settings.address?.showEmptyHandwrittenLines
                        )}
                        onChange={(e) =>
                          onUpdateSettings({
                            address: {
                              ...settings.address,
                              showEmptyHandwrittenLines: e.target.checked,
                            },
                          })
                        }
                      />
                      <span>Blank lines for handwritten completion</span>
                    </label>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. PAGE LAYOUT GROUP */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup("page-layout")}
            aria-expanded={openGroups["page-layout"]}
            className="w-full px-4 py-3 flex items-center justify-between font-bold text-surface-900 dark:text-surface-100 hover:bg-surface-50 dark:hover:bg-surface-800/50"
          >
            <span>Page Layout</span>
            {openGroups["page-layout"] ? (
              <ChevronDown className="w-4 h-4 text-surface-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-surface-500" />
            )}
          </button>

          {openGroups["page-layout"] && (
            <div className="px-4 pb-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Paper Size
                  </span>
                  <select
                    value={settings.page.paperSize}
                    onChange={(e) =>
                      onUpdateSettings({
                        page: {
                          ...settings.page,
                          paperSize: e.target.value as PaperSizeId,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    {Object.values(STANDARD_PAPER_SIZES).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Orientation
                  </span>
                  <select
                    value={settings.page.orientation}
                    onChange={(e) =>
                      onUpdateSettings({
                        page: {
                          ...settings.page,
                          orientation: e.target.value as PageOrientation,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </label>
              </div>

              <div>
                <span className="block text-surface-600 dark:text-surface-400 mb-1">
                  Page Margins (mm)
                </span>
                <div className="grid grid-cols-4 gap-1.5">
                  {(
                    [
                      ["topMm", "Top"],
                      ["rightMm", "Right"],
                      ["bottomMm", "Bottom"],
                      ["leftMm", "Left"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="block">
                      <span className="text-[10px] text-surface-500">
                        {label}
                      </span>
                      <input
                        type="number"
                        min={5}
                        max={40}
                        value={settings.page.marginsMm[key]}
                        onChange={(e) =>
                          onUpdateSettings({
                            page: {
                              ...settings.page,
                              marginsMm: {
                                ...settings.page.marginsMm,
                                [key]: Math.max(
                                  5,
                                  Math.min(40, Number(e.target.value) || 15)
                                ),
                              },
                            },
                          })
                        }
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-1.5 py-1"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 items-center">
                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Layout Density
                  </span>
                  <select
                    value={settings.display.layoutDensity}
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          layoutDensity: e.target.value as LayoutDensityMode,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    <option value="automatic">Automatic</option>
                    <option value="compact">Compact</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={settings.page.multipageEnabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        page: {
                          ...settings.page,
                          multipageEnabled: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Multipage</span>
                </label>
              </div>

              {/* Paper Locks & Planned Adaptive Mode (Phase A Foundation) */}
              <div className="pt-2 border-t border-surface-100 dark:border-surface-800 space-y-2">
                <div className="flex flex-wrap gap-3">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.planning?.isPaperSizeLocked)}
                      onChange={(e) =>
                        onUpdateSettings({
                          planning: {
                            ...(settings.planning ?? {
                              estimatedMembers: "unsure",
                              expectedGenerations: "unsure",
                              preferredPaperSize: "auto",
                              preferredOrientation: "auto",
                              autoOptimizeLayout: true,
                              isPaperSizeLocked: false,
                              isOrientationLocked: false,
                              skipped: false,
                            }),
                            isPaperSizeLocked: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>Lock paper size</span>
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.planning?.isOrientationLocked)}
                      onChange={(e) =>
                        onUpdateSettings({
                          planning: {
                            ...(settings.planning ?? {
                              estimatedMembers: "unsure",
                              expectedGenerations: "unsure",
                              preferredPaperSize: "auto",
                              preferredOrientation: "auto",
                              autoOptimizeLayout: true,
                              isPaperSizeLocked: false,
                              isOrientationLocked: false,
                              skipped: false,
                            }),
                            isOrientationLocked: e.target.checked,
                          },
                        })
                      }
                    />
                    <span>Lock orientation</span>
                  </label>
                </div>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Estimated Members (Planning)
                  </span>
                  <select
                    value={String(settings.planning?.estimatedMembers ?? "unsure")}
                    onChange={(e) => {
                      const raw = e.target.value;
                      const val: EstimatedMemberPreset =
                        raw === "unsure" || raw === "custom"
                          ? raw
                          : (Number(raw) as EstimatedMemberPreset);
                      onUpdateSettings({
                        planning: {
                          ...(settings.planning ?? {
                            estimatedMembers: "unsure",
                            expectedGenerations: "unsure",
                            preferredPaperSize: "auto",
                            preferredOrientation: "auto",
                            autoOptimizeLayout: true,
                            isPaperSizeLocked: false,
                            isOrientationLocked: false,
                            skipped: false,
                          }),
                          estimatedMembers: val,
                        },
                      });
                    }}
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                  >
                    <option value="unsure">Not sure</option>
                    <option value="5">5</option>
                    <option value="10">10</option>
                    <option value="15">15</option>
                    <option value="20">20</option>
                    <option value="30">30</option>
                    <option value="50">50</option>
                    <option value="100">100</option>
                    <option value="custom">Custom</option>
                  </select>
                </label>

                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.planning?.autoOptimizeLayout ?? true}
                    onChange={(e) =>
                      onUpdateSettings({
                        planning: {
                          ...(settings.planning ?? {
                            estimatedMembers: "unsure",
                            expectedGenerations: "unsure",
                            preferredPaperSize: "auto",
                            preferredOrientation: "auto",
                            autoOptimizeLayout: true,
                            isPaperSizeLocked: false,
                            isOrientationLocked: false,
                            skipped: false,
                          }),
                          autoOptimizeLayout: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Automatically optimize page orientation and layout</span>
                </label>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Layout Strategy
                  </span>
                  <select
                    value={settings.layoutMode ?? "smart-auto"}
                    onChange={(e) =>
                      onUpdateSettings({
                        layoutMode: e.target.value as AdaptiveLayoutMode,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                  >
                    <option value="smart-auto">Smart Auto (Recommended)</option>
                    <option value="flexible-branches">Flexible Branches</option>
                    <option value="traditional">Traditional</option>
                    <option value="manual-positioning">
                      Manual Positioning
                    </option>
                  </select>
                </label>

                {(onResetAllPositions || onClearAllCustomizations) && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {onResetAllPositions && (
                      <button
                        type="button"
                        onClick={onResetAllPositions}
                        className="px-2 py-1 rounded border border-surface-300 dark:border-surface-700 text-[11px] font-medium hover:bg-surface-50 dark:hover:bg-surface-800"
                      >
                        Reset All Positions
                      </button>
                    )}
                    {onClearAllCustomizations && (
                      <button
                        type="button"
                        onClick={onClearAllCustomizations}
                        className="px-2 py-1 rounded border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 text-[11px] font-medium hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        Clear All Customizations
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 3. APPEARANCE GROUP */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup("appearance")}
            aria-expanded={openGroups.appearance}
            className="w-full px-4 py-3 flex items-center justify-between font-bold text-surface-900 dark:text-surface-100 hover:bg-surface-50 dark:hover:bg-surface-800/50"
          >
            <span>Appearance</span>
            {openGroups.appearance ? (
              <ChevronDown className="w-4 h-4 text-surface-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-surface-500" />
            )}
          </button>

          {openGroups.appearance && (
            <div className="px-4 pb-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Name Size (pt)
                  </span>
                  <input
                    type="number"
                    min={8.5}
                    max={14}
                    step={0.5}
                    value={settings.typography.fontSizePt}
                    onChange={(e) =>
                      onUpdateSettings({
                        typography: {
                          ...settings.typography,
                          fontSizePt: Number(e.target.value) || 10,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  />
                </label>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Box Border
                  </span>
                  <select
                    value={settings.display.boxBorderStyle}
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          boxBorderStyle: e.target
                            .value as MemberBoxBorderStyle,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    <option value="solid">Bordered</option>
                    <option value="double">Double</option>
                    <option value="none">Borderless</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Box Corners
                  </span>
                  <select
                    value={settings.display.boxCornerStyle ?? "rectangle"}
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          boxCornerStyle: e.target
                            .value as MemberBoxCornerStyle,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    <option value="rectangle">Rectangle</option>
                    <option value="rounded">Slightly Rounded</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Document Border
                  </span>
                  <select
                    value={settings.documentBorder?.style ?? "single"}
                    onChange={(e) =>
                      onUpdateSettings({
                        documentBorder: {
                          style: e.target.value as DocumentBorderStyle,
                          thicknessPt:
                            settings.documentBorder?.thicknessPt ?? 0.8,
                          insetPt: settings.documentBorder?.insetPt ?? 10,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    <option value="none">No Border</option>
                    <option value="single">Single Thin</option>
                    <option value="double">Double Line</option>
                  </select>
                </label>
              </div>

              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.display.showRelationshipLabels}
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          showRelationshipLabels: e.target.checked,
                        },
                      })
                    }
                  />
                  <span>Show relationship labels in boxes</span>
                </label>

                <div className="pt-1 space-y-1.5">
                  <span className="block text-[11px] font-medium text-surface-600 dark:text-surface-400">
                    Member Box Content (Global Defaults)
                  </span>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px]">
                    {(
                      [
                        ["showDeceasedStatus", "Living/Deceased Status"],
                        ["showGender", "Gender"],
                        ["showAge", "Age"],
                        ["showDateOfBirth", "Date of Birth"],
                        ["showDateOfDeath", "Date of Death"],
                        ["showAddress", "Address"],
                        ["showRemarks", "Remarks"],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(settings.display[key])}
                          onChange={(e) =>
                            onUpdateSettings({
                              display: {
                                ...settings.display,
                                [key]: e.target.checked,
                              },
                            })
                          }
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <span className="text-surface-600 dark:text-surface-400">
                    Deceased Status Display
                  </span>
                  <select
                    value={settings.display.deceasedDisplayMode ?? "prefix"}
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          deceasedDisplayMode: e.target
                            .value as DeceasedDisplayMode,
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1.5"
                  >
                    <option value="prefix">
                      Prefix ({dict.document.deceasedPrefix})
                    </option>
                    <option value="suffix">
                      Suffix ({dict.document.deceasedSuffix})
                    </option>
                    <option value="separate-line">Separate Line</option>
                    <option value="hidden">Hidden</option>
                  </select>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* 4. ADDITIONAL INFORMATION GROUP */}
        <div>
          <button
            type="button"
            onClick={() => toggleGroup("additional")}
            aria-expanded={openGroups.additional}
            className="w-full px-4 py-3 flex items-center justify-between font-bold text-surface-900 dark:text-surface-100 hover:bg-surface-50 dark:hover:bg-surface-800/50"
          >
            <span>Additional Information</span>
            {openGroups.additional ? (
              <ChevronDown className="w-4 h-4 text-surface-500" />
            ) : (
              <ChevronRight className="w-4 h-4 text-surface-500" />
            )}
          </button>

          {openGroups.additional && (
            <div className="px-4 pb-4 space-y-4">
              {/* Member Table */}
              <div className="space-y-2">
                <label className="flex items-center justify-between font-semibold text-surface-700 dark:text-surface-300 cursor-pointer">
                  <span>Member Details Table</span>
                  <input
                    type="checkbox"
                    checked={
                      settings.display.showMemberDetailsTable ||
                      settings.templateId === "chart-with-member-table"
                    }
                    onChange={(e) =>
                      onUpdateSettings({
                        display: {
                          ...settings.display,
                          showMemberDetailsTable: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_TABLE_COLUMNS.map((col) => {
                    const checked = activeCols.includes(col);
                    return (
                      <label
                        key={col}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-surface-200 dark:border-surface-700 cursor-pointer text-[11px]"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...activeCols, col]
                              : activeCols.filter((c) => c !== col);
                            onUpdateSettings({
                              memberTable: {
                                ...settings.memberTable,
                                visibleColumns: next,
                              },
                            });
                          }}
                        />
                        <span>{dict.tableColumns[col]}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Declaration */}
              <div className="space-y-2 pt-2 border-t border-surface-100 dark:border-surface-800">
                <label className="flex items-center justify-between font-semibold text-surface-700 dark:text-surface-300 cursor-pointer">
                  <span>Declaration</span>
                  <input
                    type="checkbox"
                    checked={settings.declaration.showDeclaration}
                    onChange={(e) =>
                      onUpdateSettings({
                        declaration: {
                          ...settings.declaration,
                          showDeclaration: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
                {settings.declaration.showDeclaration && (
                  <LocalizedTextInput
                    multiline
                    rows={2}
                    value={settings.declaration.declarationText}
                    onChangeText={(nextDecl) =>
                      onUpdateSettings({
                        declaration: {
                          ...settings.declaration,
                          declarationText: nextDecl,
                        },
                      })
                    }
                    ariaLabel="Declaration Text"
                    className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
                  />
                )}
              </div>

              {/* Place, Date & Signatures */}
              <div className="space-y-2 pt-2 border-t border-surface-100 dark:border-surface-800">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="font-semibold text-surface-700 dark:text-surface-300">
                    Place & Date
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.declaration.showPlaceAndDate}
                    onChange={(e) =>
                      onUpdateSettings({
                        declaration: {
                          ...settings.declaration,
                          showPlaceAndDate: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
                {settings.declaration.showPlaceAndDate && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <LocalizedTextInput
                      placeholder={dict.document.placeLabel}
                      value={settings.declaration.place}
                      onChangeText={(nextPlace) =>
                        onUpdateSettings({
                          declaration: {
                            ...settings.declaration,
                            place: nextPlace,
                          },
                        })
                      }
                      ariaLabel={dict.document.placeLabel}
                      className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                    />
                    <input
                      type="text"
                      placeholder={dict.document.dateLabel}
                      value={settings.declaration.date}
                      onChange={(e) =>
                        onUpdateSettings({
                          declaration: {
                            ...settings.declaration,
                            date: e.target.value,
                          },
                        })
                      }
                      className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                    />
                  </div>
                )}

                <label className="flex items-center justify-between cursor-pointer pt-1">
                  <span className="font-semibold text-surface-700 dark:text-surface-300">
                    Signature Spaces
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.declaration.showApplicantSignature}
                    onChange={(e) =>
                      onUpdateSettings({
                        declaration: {
                          ...settings.declaration,
                          showApplicantSignature: e.target.checked,
                        },
                      })
                    }
                  />
                </label>
                {settings.declaration.showApplicantSignature && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <select
                      aria-label="Number of signature spaces"
                      value={settings.declaration.signatureCount ?? 1}
                      onChange={(e) =>
                        onUpdateSettings({
                          declaration: {
                            ...settings.declaration,
                            signatureCount: Number(e.target.value) as 1 | 2 | 3,
                          },
                        })
                      }
                      className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                    >
                      <option value={1}>1 Space</option>
                      <option value={2}>2 Spaces</option>
                      <option value={3}>3 Spaces</option>
                    </select>
                    <select
                      aria-label="Signature alignment"
                      value={settings.declaration.signatureAlignment ?? "right"}
                      onChange={(e) =>
                        onUpdateSettings({
                          declaration: {
                            ...settings.declaration,
                            signatureAlignment: e.target
                              .value as HeadingAlignment,
                          },
                        })
                      }
                      className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
                    >
                      <option value="left">Left</option>
                      <option value="center">Center</option>
                      <option value="right">Right</option>
                    </select>
                  </div>
                )}

                <label className="flex items-center justify-between cursor-pointer pt-1">
                  <span className="font-semibold text-surface-700 dark:text-surface-300">
                    Page Numbering
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.page.pageNumbering.enabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        page: {
                          ...settings.page,
                          pageNumbering: {
                            ...settings.page.pageNumbering,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
      )}
    </aside>
  );
};
