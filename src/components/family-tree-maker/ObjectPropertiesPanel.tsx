"use client";

import React, { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  ChevronRight,
  Edit2,
  Italic,
  Layers,
  Lock,
  RotateCcw,
  Trash2,
  Type,
  Underline,
  Unlock,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import { LocalizedTextInput } from "@/components/question-paper-maker/inputs/LocalizedTextInput";
import {
  FONT_CATALOG,
  requestFontFamily,
} from "@/lib/design-studio/multilingual";
import type {
  FamilyMember,
  FamilyTreeDocumentSettings,
  HeadingAlignment,
  IndependentTextObject,
  LayoutNode,
  MemberBoxBorderStyle,
  MemberBoxCornerStyle,
  MemberDetailVisibilityMode,
  MemberId,
  MemberNodeOverride,
} from "@/lib/family-tree-maker";
import { cn } from "@/lib/utils/cn";

interface ObjectPropertiesPanelProps {
  members: readonly FamilyMember[];
  layoutNodes: readonly LayoutNode[];
  settings: FamilyTreeDocumentSettings;
  selectedMemberId: MemberId | null;
  selectedTextObjectId: string | null;
  onSelectMember: (id: MemberId) => void;
  onSelectTextObject: (id: string) => void;
  onEditMemberDetails: (id: MemberId) => void;
  onUpdateMemberOverride: (
    memberId: MemberId,
    patch: Partial<MemberNodeOverride>,
    transactionId?: string
  ) => void;
  onResetMemberPosition: (memberId: MemberId) => void;
  onResetMemberAppearance: (memberId: MemberId) => void;
  onUpdateTextObject: (
    id: string,
    patch: Partial<IndependentTextObject>,
    transactionId?: string
  ) => void;
  onDeleteTextObject: (id: string) => void;
}

export const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({
  members,
  layoutNodes,
  settings,
  selectedMemberId,
  selectedTextObjectId,
  onSelectMember,
  onSelectTextObject,
  onEditMemberDetails,
  onUpdateMemberOverride,
  onResetMemberPosition,
  onResetMemberAppearance,
  onUpdateTextObject,
  onDeleteTextObject,
}) => {
  const [showObjectsList, setShowObjectsList] = useState(false);

  const selectedMember = members.find((m) => m.id === selectedMemberId) ?? null;
  const selectedNode =
    layoutNodes.find((n) => n.memberId === selectedMemberId) ?? null;
  const memberOverride: MemberNodeOverride = selectedMemberId
    ? settings.layoutOverrides?.[selectedMemberId] ?? {
        memberId: selectedMemberId,
      }
    : { memberId: "" };

  const textObjects = settings.independentTextObjects ?? [];
  const selectedTextObj =
    textObjects.find((t) => t.id === selectedTextObjectId) ?? null;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-surface-200 dark:divide-surface-800 text-xs">
      {/* Selected Member Properties */}
      {selectedMember && selectedNode ? (
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-surface-400 font-semibold">
                Member Box
              </div>
              <div className="text-sm font-bold text-surface-900 dark:text-surface-100 truncate">
                {selectedMember.fullName}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onEditMemberDetails(selectedMember.id)}
              className="text-amber-700 border-amber-300 hover:bg-amber-50 dark:text-amber-300 dark:border-amber-800"
            >
              <Edit2 className="w-3 h-3" />
              <span>Edit Info</span>
            </Button>
          </div>

          {/* Position & Lock */}
          <div className="space-y-2 pt-2 border-t border-surface-100 dark:border-surface-800">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-surface-700 dark:text-surface-300">
                Position & Size (pt)
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateMemberOverride(selectedMember.id, {
                    locked: !memberOverride.locked,
                  })
                }
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-medium",
                  memberOverride.locked
                    ? "border-amber-400 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                    : "border-surface-200 dark:border-surface-700 text-surface-600 dark:text-surface-300"
                )}
              >
                {memberOverride.locked ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <Unlock className="w-3 h-3" />
                )}
                <span>{memberOverride.locked ? "Locked" : "Unlocked"}</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[10px] text-surface-500">X (pt)</span>
                <input
                  type="number"
                  disabled={Boolean(memberOverride.locked)}
                  value={Math.round(memberOverride.xPt ?? selectedNode.x)}
                  onChange={(e) =>
                    onUpdateMemberOverride(
                      selectedMember.id,
                      { xPt: Number(e.target.value) },
                      `pos-${selectedMember.id}`
                    )
                  }
                  className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1 disabled:opacity-50"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-surface-500">Y (pt)</span>
                <input
                  type="number"
                  disabled={Boolean(memberOverride.locked)}
                  value={Math.round(memberOverride.yPt ?? selectedNode.y)}
                  onChange={(e) =>
                    onUpdateMemberOverride(
                      selectedMember.id,
                      { yPt: Number(e.target.value) },
                      `pos-${selectedMember.id}`
                    )
                  }
                  className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1 disabled:opacity-50"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-surface-500">Width (pt)</span>
                <input
                  type="number"
                  min={64}
                  max={400}
                  disabled={Boolean(memberOverride.locked)}
                  value={Math.round(
                    memberOverride.widthPt ?? selectedNode.width
                  )}
                  onChange={(e) =>
                    onUpdateMemberOverride(
                      selectedMember.id,
                      { widthPt: Math.max(64, Number(e.target.value) || 76) },
                      `size-${selectedMember.id}`
                    )
                  }
                  className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1 disabled:opacity-50"
                />
              </label>
              <label className="block">
                <span className="text-[10px] text-surface-500">
                  Height (pt)
                </span>
                <input
                  type="number"
                  min={30}
                  max={400}
                  disabled={Boolean(memberOverride.locked)}
                  value={Math.round(
                    memberOverride.heightPt ?? selectedNode.height
                  )}
                  onChange={(e) =>
                    onUpdateMemberOverride(
                      selectedMember.id,
                      {
                        heightPt: Math.max(30, Number(e.target.value) || 40),
                        autoHeight: false,
                      },
                      `size-${selectedMember.id}`
                    )
                  }
                  className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1 disabled:opacity-50"
                />
              </label>
            </div>
          </div>

          {/* Custom Display Content (Separate from Relationship Graph) */}
          <div className="space-y-2 pt-2 border-t border-surface-100 dark:border-surface-800">
            <span className="block font-semibold text-surface-700 dark:text-surface-300">
              Display Content (Visual Only)
            </span>
            <p className="text-[10px] text-surface-500">
              Display overrides do not alter family relationships.
            </p>
            <LocalizedTextInput
              placeholder="Custom display name (optional)"
              value={memberOverride.customDisplayName ?? ""}
              onChangeText={(val) =>
                onUpdateMemberOverride(
                  selectedMember.id,
                  { customDisplayName: val, showNameOverride: true },
                  `cname-${selectedMember.id}`
                )
              }
              ariaLabel="Custom Display Name"
              className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
            />
            <LocalizedTextInput
              placeholder="Custom relationship label (display only)"
              value={memberOverride.customDisplayLabel ?? ""}
              onChangeText={(val) =>
                onUpdateMemberOverride(
                  selectedMember.id,
                  { customDisplayLabel: val },
                  `clabel-${selectedMember.id}`
                )
              }
              ariaLabel="Custom Display Relationship Label"
              className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
            />
            <LocalizedTextInput
              multiline
              rows={2}
              placeholder="Additional text inside box (multiline)..."
              value={memberOverride.additionalText ?? ""}
              onChangeText={(val) =>
                onUpdateMemberOverride(
                  selectedMember.id,
                  { additionalText: val },
                  `addtext-${selectedMember.id}`
                )
              }
              ariaLabel="Additional Box Text"
              className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
            />

            <div className="space-y-1.5 pt-1">
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-surface-500">
                Box Content Visibility (Override Default)
              </span>
              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {(
                  [
                    {
                      label: "Relation",
                      value:
                        memberOverride.showRelationship ??
                        (memberOverride.hideGeneratedRelationshipLabel
                          ? "hide"
                          : "default"),
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showRelationship: mode,
                          hideGeneratedRelationshipLabel: mode === "hide",
                        }),
                    },
                    {
                      label: "Status",
                      value:
                        memberOverride.showStatus ??
                        (memberOverride.hideStatusLabel ? "hide" : "default"),
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showStatus: mode,
                          hideStatusLabel: mode === "hide",
                        }),
                    },
                    {
                      label: "Gender",
                      value: memberOverride.showGender ?? "default",
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showGender: mode,
                        }),
                    },
                    {
                      label: "Age",
                      value:
                        memberOverride.showAgeMode ??
                        (memberOverride.showAge ? "show" : "default"),
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showAgeMode: mode,
                          showAge: mode === "show",
                        }),
                    },
                    {
                      label: "Birth Date",
                      value:
                        memberOverride.showDobMode ??
                        (memberOverride.showDates ? "show" : "default"),
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showDobMode: mode,
                          showDates: undefined,
                        }),
                    },
                    {
                      label: "Death Date",
                      value:
                        memberOverride.showDodMode ??
                        (memberOverride.showDates ? "show" : "default"),
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showDodMode: mode,
                          showDates: undefined,
                        }),
                    },
                    {
                      label: "Address",
                      value: memberOverride.showAddressMode ?? "default",
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showAddressMode: mode,
                        }),
                    },
                    {
                      label: "Remarks",
                      value:
                        memberOverride.showRemarksMode ??
                        (memberOverride.showRemarks ? "show" : "default"),
                      onChange: (mode: MemberDetailVisibilityMode) =>
                        onUpdateMemberOverride(selectedMember.id, {
                          showRemarksMode: mode,
                          showRemarks: mode === "show",
                        }),
                    },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.label}
                    className="flex items-center justify-between gap-1 rounded-md border border-surface-200 dark:border-surface-800 px-1.5 py-1 bg-surface-50/60 dark:bg-surface-950/60"
                  >
                    <span className="truncate text-surface-700 dark:text-surface-300">
                      {item.label}
                    </span>
                    <select
                      aria-label={`${item.label} visibility`}
                      value={item.value}
                      onChange={(e) =>
                        item.onChange(
                          e.target.value as MemberDetailVisibilityMode
                        )
                      }
                      className="rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 px-1 py-0.5 text-[10px]"
                    >
                      <option value="default">Default</option>
                      <option value="show">Show</option>
                      <option value="hide">Hide</option>
                    </select>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Individual Typography & Box Appearance */}
          <div className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-surface-700 dark:text-surface-300">
                Typography & Box Style
              </span>
              <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(memberOverride.appearanceLocked)}
                  onChange={(e) =>
                    onUpdateMemberOverride(selectedMember.id, {
                      appearanceLocked: e.target.checked,
                    })
                  }
                />
                <span>Lock Style</span>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Member Font Family"
                disabled={Boolean(memberOverride.appearanceLocked)}
                value={
                  memberOverride.fontFamily ?? settings.typography.fontFamily
                }
                onChange={(e) => {
                  const fam = e.target.value;
                  requestFontFamily(fam);
                  onUpdateMemberOverride(selectedMember.id, {
                    fontFamily: fam,
                  });
                }}
                className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
              >
                {FONT_CATALOG.map((f) => (
                  <option key={f.family} value={f.family}>
                    {f.family}
                  </option>
                ))}
              </select>

              <input
                type="number"
                aria-label="Member Font Size"
                min={8}
                max={18}
                step={0.5}
                disabled={Boolean(memberOverride.appearanceLocked)}
                value={
                  memberOverride.fontSizePt ?? settings.typography.fontSizePt
                }
                onChange={(e) =>
                  onUpdateMemberOverride(selectedMember.id, {
                    fontSizePt: Math.max(8, Number(e.target.value) || 10),
                  })
                }
                className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                disabled={Boolean(memberOverride.appearanceLocked)}
                onClick={() =>
                  onUpdateMemberOverride(selectedMember.id, {
                    fontWeight:
                      (memberOverride.fontWeight ?? 600) >= 700 ? 400 : 700,
                  })
                }
                aria-label="Toggle Bold"
                className={cn(
                  "p-1.5 rounded border",
                  (memberOverride.fontWeight ?? 600) >= 700
                    ? "bg-violet-100 border-violet-400 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                    : "border-surface-200 dark:border-surface-700"
                )}
              >
                <Bold className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={Boolean(memberOverride.appearanceLocked)}
                onClick={() =>
                  onUpdateMemberOverride(selectedMember.id, {
                    fontStyle:
                      memberOverride.fontStyle === "italic"
                        ? "normal"
                        : "italic",
                  })
                }
                aria-label="Toggle Italic"
                className={cn(
                  "p-1.5 rounded border",
                  memberOverride.fontStyle === "italic"
                    ? "bg-violet-100 border-violet-400 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                    : "border-surface-200 dark:border-surface-700"
                )}
              >
                <Italic className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={Boolean(memberOverride.appearanceLocked)}
                onClick={() =>
                  onUpdateMemberOverride(selectedMember.id, {
                    underline: !memberOverride.underline,
                  })
                }
                aria-label="Toggle Underline"
                className={cn(
                  "p-1.5 rounded border",
                  memberOverride.underline
                    ? "bg-violet-100 border-violet-400 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                    : "border-surface-200 dark:border-surface-700"
                )}
              >
                <Underline className="w-3.5 h-3.5" />
              </button>

              {(["left", "center", "right"] as const).map((al) => {
                const Icon =
                  al === "left"
                    ? AlignLeft
                    : al === "center"
                      ? AlignCenter
                      : AlignRight;
                return (
                  <button
                    key={al}
                    type="button"
                    disabled={Boolean(memberOverride.appearanceLocked)}
                    onClick={() =>
                      onUpdateMemberOverride(selectedMember.id, {
                        textAlign: al as HeadingAlignment,
                      })
                    }
                    aria-label={`Align ${al}`}
                    className={cn(
                      "p-1.5 rounded border",
                      (memberOverride.textAlign ?? "center") === al
                        ? "bg-violet-100 border-violet-400 text-violet-800 dark:bg-violet-950 dark:text-violet-200"
                        : "border-surface-200 dark:border-surface-700"
                    )}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <select
                aria-label="Individual Box Border"
                disabled={Boolean(memberOverride.appearanceLocked)}
                value={
                  memberOverride.borderStyle ?? settings.display.boxBorderStyle
                }
                onChange={(e) =>
                  onUpdateMemberOverride(selectedMember.id, {
                    borderStyle: e.target.value as MemberBoxBorderStyle,
                  })
                }
                className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
              >
                <option value="solid">Bordered</option>
                <option value="double">Double Border</option>
                <option value="none">Borderless</option>
              </select>

              <select
                aria-label="Individual Box Corners"
                disabled={Boolean(memberOverride.appearanceLocked)}
                value={
                  memberOverride.boxCornerStyle ??
                  settings.display.boxCornerStyle ??
                  "rectangle"
                }
                onChange={(e) =>
                  onUpdateMemberOverride(selectedMember.id, {
                    boxCornerStyle: e.target.value as MemberBoxCornerStyle,
                  })
                }
                className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
              >
                <option value="rectangle">Rectangle</option>
                <option value="rounded">Rounded</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onResetMemberPosition(selectedMember.id)}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Position</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => onResetMemberAppearance(selectedMember.id)}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Style</span>
              </Button>
            </div>
          </div>
        </div>
      ) : selectedTextObj ? (
        /* Selected Independent Text Object Properties */
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Type className="w-4 h-4 text-violet-600 dark:text-violet-400" />
              <span className="text-sm font-bold text-surface-900 dark:text-surface-100">
                Standalone Text Object
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onDeleteTextObject(selectedTextObj.id)}
              className="text-red-600 hover:bg-red-50 dark:text-red-400"
              aria-label="Delete Text Object"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>

          <LocalizedTextInput
            multiline
            rows={3}
            value={selectedTextObj.text}
            onChangeText={(val) =>
              onUpdateTextObject(
                selectedTextObj.id,
                { text: val },
                `tobj-${selectedTextObj.id}`
              )
            }
            ariaLabel="Standalone Text Content"
            className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2.5 py-1.5"
          />

          <div className="grid grid-cols-2 gap-2">
            <select
              aria-label="Text Object Font"
              value={
                selectedTextObj.fontFamily ?? settings.typography.fontFamily
              }
              onChange={(e) => {
                requestFontFamily(e.target.value);
                onUpdateTextObject(selectedTextObj.id, {
                  fontFamily: e.target.value,
                });
              }}
              className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
            >
              {FONT_CATALOG.map((f) => (
                <option key={f.family} value={f.family}>
                  {f.family}
                </option>
              ))}
            </select>

            <input
              type="number"
              aria-label="Text Object Font Size"
              min={8}
              max={24}
              value={selectedTextObj.fontSizePt ?? 10}
              onChange={(e) =>
                onUpdateTextObject(selectedTextObj.id, {
                  fontSizePt: Math.max(8, Number(e.target.value) || 10),
                })
              }
              className="rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() =>
                onUpdateTextObject(selectedTextObj.id, {
                  fontWeight:
                    (selectedTextObj.fontWeight ?? 400) >= 700 ? 400 : 700,
                })
              }
              aria-label="Toggle Bold"
              className={cn(
                "p-1.5 rounded border",
                (selectedTextObj.fontWeight ?? 400) >= 700
                  ? "bg-violet-100 border-violet-400 text-violet-800"
                  : "border-surface-200 dark:border-surface-700"
              )}
            >
              <Bold className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                onUpdateTextObject(selectedTextObj.id, {
                  fontStyle:
                    selectedTextObj.fontStyle === "italic"
                      ? "normal"
                      : "italic",
                })
              }
              aria-label="Toggle Italic"
              className={cn(
                "p-1.5 rounded border",
                selectedTextObj.fontStyle === "italic"
                  ? "bg-violet-100 border-violet-400 text-violet-800"
                  : "border-surface-200 dark:border-surface-700"
              )}
            >
              <Italic className="w-3.5 h-3.5" />
            </button>
            <label className="inline-flex items-center gap-1 ml-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(selectedTextObj.showBorder)}
                onChange={(e) =>
                  onUpdateTextObject(selectedTextObj.id, {
                    showBorder: e.target.checked,
                  })
                }
              />
              <span>Border</span>
            </label>
            <label className="inline-flex items-center gap-1 ml-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(selectedTextObj.locked)}
                onChange={(e) =>
                  onUpdateTextObject(selectedTextObj.id, {
                    locked: e.target.checked,
                  })
                }
              />
              <span>Lock</span>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-[10px] text-surface-500">X (pt)</span>
              <input
                type="number"
                disabled={Boolean(selectedTextObj.locked)}
                value={Math.round(selectedTextObj.xPt)}
                onChange={(e) =>
                  onUpdateTextObject(
                    selectedTextObj.id,
                    { xPt: Number(e.target.value) },
                    `tpos-${selectedTextObj.id}`
                  )
                }
                className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
              />
            </label>
            <label className="block">
              <span className="text-[10px] text-surface-500">Y (pt)</span>
              <input
                type="number"
                disabled={Boolean(selectedTextObj.locked)}
                value={Math.round(selectedTextObj.yPt)}
                onChange={(e) =>
                  onUpdateTextObject(
                    selectedTextObj.id,
                    { yPt: Number(e.target.value) },
                    `tpos-${selectedTextObj.id}`
                  )
                }
                className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1"
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="p-5 text-center text-xs text-surface-500 dark:text-surface-400">
          Select a family member box or text object in the preview to customize
          its position, text, or formatting.
        </div>
      )}

      {/* Compact Collapsible Objects Manager (LayersPanel pattern) */}
      <div>
        <button
          type="button"
          onClick={() => setShowObjectsList((s) => !s)}
          aria-expanded={showObjectsList}
          className="w-full px-4 py-3 flex items-center justify-between font-bold text-surface-900 dark:text-surface-100 hover:bg-surface-50 dark:hover:bg-surface-800/50"
        >
          <span className="inline-flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
            Objects ({layoutNodes.length} members, {textObjects.length} text)
          </span>
          {showObjectsList ? (
            <ChevronDown className="w-4 h-4 text-surface-500" />
          ) : (
            <ChevronRight className="w-4 h-4 text-surface-500" />
          )}
        </button>

        {showObjectsList && (
          <div className="px-3 pb-3 space-y-1 max-h-56 overflow-y-auto">
            {textObjects.map((tObj) => (
              <div
                key={tObj.id}
                className={cn(
                  "flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-[11px]",
                  selectedTextObjectId === tObj.id
                    ? "border-violet-400 bg-violet-50/70 dark:bg-violet-950/40"
                    : "border-surface-200 dark:border-surface-800"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectTextObject(tObj.id)}
                  className="truncate flex-1 text-left font-medium"
                >
                  [Text P{tObj.pageNumber}] {tObj.text || "Empty text"}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteTextObject(tObj.id)}
                  aria-label="Delete text object"
                  className="text-red-600 p-0.5"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            {layoutNodes.map((n) => (
              <button
                key={n.memberId}
                type="button"
                onClick={() => onSelectMember(n.memberId)}
                className={cn(
                  "w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-[11px] text-left",
                  selectedMemberId === n.memberId
                    ? "border-blue-400 bg-blue-50/70 dark:bg-blue-950/40"
                    : "border-surface-200 dark:border-surface-800"
                )}
              >
                <span className="truncate">
                  [P{n.pageNumber}] {n.fullName}
                </span>
                {n.isLocked && (
                  <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
