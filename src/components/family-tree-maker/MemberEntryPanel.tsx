"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Link2, UserPlus, Save } from "lucide-react";
import { Button } from "@/components/common/Button";
import { LocalizedTextInput } from "@/components/question-paper-maker/inputs/LocalizedTextInput";
import { LanguageInputToolbar } from "@/components/question-paper-maker/transliteration/LanguageInputToolbar";
import {
  getFamilyTreeDictionary,
  type AddRelatedMemberParams,
  type ConnectExistingMembersParams,
  type FamilyMember,
  type FamilyTreeData,
  type LivingStatus,
  type MemberGender,
  type MemberId,
  type MemberInputFields,
  type ParentChildNature,
  type SequentialRelationshipAction,
  type SpouseRelationshipStatus,
} from "@/lib/family-tree-maker";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";
import { cn } from "@/lib/utils/cn";

const QUICK_ACTIONS: {
  id: SequentialRelationshipAction;
  label: string;
}[] = [
  { id: "son", label: "Add Son" },
  { id: "daughter", label: "Add Daughter" },
  { id: "spouse", label: "Add Spouse" },
  { id: "father", label: "Add Father" },
  { id: "mother", label: "Add Mother" },
  { id: "child", label: "Add Child" },
  { id: "sibling", label: "Add Sibling" },
  { id: "other", label: "Other Relationship" },
];

interface MemberEntryPanelProps {
  tree: FamilyTreeData;
  anchorMember: FamilyMember | null;
  editingMember: FamilyMember | null;
  language: LanguageId;
  onAddRelatedMember: (params: AddRelatedMemberParams) => MemberId | null;
  onConnectExistingMembers: (params: ConnectExistingMembersParams) => boolean;
  onUpdateMember: (memberId: MemberId, updates: MemberInputFields) => boolean;
  onCancelEdit: () => void;
  onSelectMember: (memberId: MemberId) => void;
}

export const MemberEntryPanel: React.FC<MemberEntryPanelProps> = ({
  tree,
  anchorMember,
  editingMember,
  language,
  onAddRelatedMember,
  onConnectExistingMembers,
  onUpdateMember,
  onCancelEdit,
  onSelectMember,
}) => {
  const dict = getFamilyTreeDictionary(language);
  const nameInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const isSubmittingRef = useRef(false);

  const [mode, setMode] = useState<"new" | "existing">("new");
  const [action, setAction] = useState<SequentialRelationshipAction>("son");
  const [targetExistingId, setTargetExistingId] = useState<string>("");

  const [fullName, setFullName] = useState("");
  const [livingStatus, setLivingStatus] = useState<LivingStatus>("unknown");
  const [gender, setGender] = useState<MemberGender>("unspecified");
  const [age, setAge] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [dateOfDeath, setDateOfDeath] = useState("");
  const [address, setAddress] = useState("");
  const [remarks, setRemarks] = useState("");
  const [nature, setNature] = useState<ParentChildNature>("biological");
  const [spouseStatus, setSpouseStatus] =
    useState<SpouseRelationshipStatus>("married");
  const [customLabel, setCustomLabel] = useState("");
  const [coParentId, setCoParentId] = useState<string>("");
  const [sharedParentIds, setSharedParentIds] = useState<MemberId[]>([]);
  const [showAdditional, setShowAdditional] = useState(false);
  const [autoSelectNewMember, setAutoSelectNewMember] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const isEditMode = Boolean(editingMember);

  // Sync form when entering or leaving Edit mode
  useEffect(() => {
    if (editingMember) {
      setFullName(editingMember.fullName);
      setLivingStatus(editingMember.livingStatus);
      setGender(editingMember.gender ?? "unspecified");
      setAge(editingMember.age ?? "");
      setDateOfBirth(editingMember.dateOfBirth ?? "");
      setDateOfDeath(editingMember.dateOfDeath ?? "");
      setAddress(editingMember.address ?? "");
      setRemarks(editingMember.remarks ?? "");
      setLocalError(null);
    } else {
      setFullName("");
      setLivingStatus("unknown");
      setGender("unspecified");
      setAge("");
      setDateOfBirth("");
      setDateOfDeath("");
      setAddress("");
      setRemarks("");
      setCustomLabel("");
      setLocalError(null);
    }
  }, [editingMember]);

  // Spouses of the anchor member (for explicit co-parent selection)
  const anchorSpouses = useMemo(() => {
    if (!anchorMember) return [];
    const spouseIds = tree.relationships
      .filter(
        (r) =>
          r.kind === "spouse" &&
          (r.memberAId === anchorMember.id || r.memberBId === anchorMember.id)
      )
      .map((r) =>
        r.kind === "spouse"
          ? r.memberAId === anchorMember.id
            ? r.memberBId
            : r.memberAId
          : ""
      );
    return tree.members.filter((m) => spouseIds.includes(m.id));
  }, [tree.members, tree.relationships, anchorMember]);

  // Known parents of the anchor member (for explicit sibling shared-parent selection)
  const anchorParents = useMemo(() => {
    if (!anchorMember) return [];
    const parentIds = tree.relationships
      .filter((r) => r.kind === "parent-child" && r.childId === anchorMember.id)
      .map((r) => (r.kind === "parent-child" ? r.parentId : ""));
    return tree.members.filter((m) => parentIds.includes(m.id));
  }, [tree.members, tree.relationships, anchorMember]);

  useEffect(() => {
    setCoParentId("");
    setSharedParentIds(anchorParents.map((p) => p.id));
  }, [anchorMember?.id, anchorParents]);

  const existingCandidates = useMemo(() => {
    if (!anchorMember) return [];
    return tree.members.filter((m) => m.id !== anchorMember.id);
  }, [tree.members, anchorMember]);

  const resetForFastEntry = () => {
    setFullName("");
    setLivingStatus("unknown");
    setGender("unspecified");
    setAge("");
    setDateOfBirth("");
    setDateOfDeath("");
    setAddress("");
    setRemarks("");
    setCustomLabel("");
    setLocalError(null);
    setTimeout(() => nameInputRef.current?.focus(), 0);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;

    try {
      if (isEditMode && editingMember) {
        if (!fullName.trim()) {
          setLocalError(dict.validation.nameRequired);
          return;
        }
        const ok = onUpdateMember(editingMember.id, {
          fullName: fullName.trim(),
          livingStatus,
          gender,
          age: age.trim() || undefined,
          dateOfBirth: dateOfBirth.trim() || undefined,
          dateOfDeath: dateOfDeath.trim() || undefined,
          address: address.trim() || undefined,
          remarks: remarks.trim() || undefined,
        });
        if (ok) {
          onCancelEdit();
        }
        return;
      }

      if (!anchorMember) return;

      if (mode === "existing") {
        if (!targetExistingId) {
          setLocalError("Please select an existing member to connect.");
          return;
        }
        const ok = onConnectExistingMembers({
          anchorMemberId: anchorMember.id,
          targetMemberId: targetExistingId,
          action,
          nature,
          spouseStatus,
          customLabel: customLabel.trim() || undefined,
          coParentId: coParentId || null,
          sharedParentIds:
            action === "sibling" ? sharedParentIds : undefined,
        });
        if (ok) {
          setTargetExistingId("");
          setCustomLabel("");
          setLocalError(null);
        }
        return;
      }

      if (!fullName.trim()) {
        setLocalError(dict.validation.nameRequired);
        return;
      }

      const createdId = onAddRelatedMember({
        anchorMemberId: anchorMember.id,
        action,
        member: {
          fullName: fullName.trim(),
          livingStatus,
          gender: gender !== "unspecified" ? gender : undefined,
          age: age.trim() || undefined,
          dateOfBirth: dateOfBirth.trim() || undefined,
          dateOfDeath: dateOfDeath.trim() || undefined,
          address: address.trim() || undefined,
          remarks: remarks.trim() || undefined,
        },
        nature,
        spouseStatus,
        customLabel: customLabel.trim() || undefined,
        coParentId: coParentId || null,
        sharedParentIds: action === "sibling" ? sharedParentIds : undefined,
      });

      if (createdId) {
        resetForFastEntry();
        if (autoSelectNewMember && typeof createdId === "string") {
          onSelectMember(createdId);
        }
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  if (!anchorMember && !isEditMode) {
    return (
      <div className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-6 text-sm text-surface-500 dark:text-surface-400">
        Select a family member from the list to add relatives or edit details.
      </div>
    );
  }

  return (
    <section
      aria-label={isEditMode ? "Edit Family Member" : "Add Family Member"}
      className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-200 dark:border-surface-800 pb-3">
        <div className="flex items-center gap-2">
          {isEditMode ? (
            <Save className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          ) : (
            <UserPlus className="w-4 h-4 text-violet-600 dark:text-violet-400" />
          )}
          <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
            {isEditMode
              ? `Edit: ${editingMember?.fullName}`
              : `Add Relative to ${anchorMember?.fullName}`}
          </h2>
        </div>

        {!isEditMode && existingCandidates.length > 0 && (
          <div className="inline-flex rounded-lg border border-surface-200 dark:border-surface-700 p-0.5 bg-surface-50 dark:bg-surface-950 text-xs">
            <button
              type="button"
              onClick={() => setMode("new")}
              className={cn(
                "px-2.5 py-1 rounded-md font-medium transition-colors",
                mode === "new"
                  ? "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 shadow-sm"
                  : "text-surface-500 dark:text-surface-400"
              )}
            >
              New Member
            </button>
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={cn(
                "px-2.5 py-1 rounded-md font-medium transition-colors inline-flex items-center gap-1",
                mode === "existing"
                  ? "bg-white dark:bg-surface-800 text-surface-900 dark:text-surface-100 shadow-sm"
                  : "text-surface-500 dark:text-surface-400"
              )}
            >
              <Link2 className="w-3 h-3" />
              Connect Existing
            </button>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <LanguageInputToolbar />
        {!isEditMode && (
          <div>
            <label className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-2">
              Relationship to {anchorMember?.fullName}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {QUICK_ACTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAction(item.id)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-xs font-medium border text-left transition-colors",
                    action === item.id
                      ? "bg-violet-50 border-violet-400 text-violet-800 dark:bg-violet-950/70 dark:border-violet-600 dark:text-violet-200"
                      : "bg-white dark:bg-surface-950 border-surface-200 dark:border-surface-800 text-surface-700 dark:text-surface-300 hover:bg-surface-50 dark:hover:bg-surface-800"
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Explicit Co-Parent selector when adding a child and spouses exist */}
        {!isEditMode &&
          (action === "son" || action === "daughter" || action === "child") &&
          anchorSpouses.length > 0 && (
            <div>
              <label
                htmlFor="co-parent-select"
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                Other Parent (Optional — explicit selection)
              </label>
              <select
                id="co-parent-select"
                value={coParentId}
                onChange={(e) => setCoParentId(e.target.value)}
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100"
              >
                <option value="">None / Unspecified</option>
                {anchorSpouses.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}

        {/* Explicit Shared Parents selector when adding a sibling */}
        {!isEditMode && action === "sibling" && anchorParents.length > 0 && (
          <div>
            <span className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1">
              Shared Parents (Explicitly Selected)
            </span>
            <div className="flex flex-wrap gap-2">
              {anchorParents.map((p) => {
                const checked = sharedParentIds.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-950 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => {
                        setSharedParentIds((prev) =>
                          e.target.checked
                            ? [...prev, p.id]
                            : prev.filter((id) => id !== p.id)
                        );
                      }}
                    />
                    <span>{p.fullName}</span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {!isEditMode && mode === "existing" ? (
          <div>
            <label
              htmlFor="existing-member-select"
              className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
            >
              Select Existing Member <span className="text-rose-600">*</span>
            </label>
            <select
              id="existing-member-select"
              value={targetExistingId}
              onChange={(e) => setTargetExistingId(e.target.value)}
              className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100"
            >
              <option value="">-- Choose a member --</option>
              {existingCandidates.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="member-full-name"
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                {dict.fields.fullName} <span className="text-rose-600">*</span>
              </label>
              <LocalizedTextInput
                externalRef={nameInputRef}
                id="member-full-name"
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter full name (Unicode supported)"
                ariaLabel={dict.fields.fullName}
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3.5 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div>
              <label
                htmlFor="member-living-status"
                className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
              >
                {dict.fields.livingStatus}
              </label>
              <select
                id="member-living-status"
                value={livingStatus}
                onChange={(e) =>
                  setLivingStatus(e.target.value as LivingStatus)
                }
                className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100"
              >
                <option value="unknown">{dict.livingStatus.unknown}</option>
                <option value="living">{dict.livingStatus.living}</option>
                <option value="deceased">{dict.livingStatus.deceased}</option>
              </select>
            </div>
          </div>
        )}

        {localError && (
          <p className="text-xs text-rose-600 dark:text-rose-400">
            {localError}
          </p>
        )}

        {/* Collapsed Additional Details */}
        <div className="border-t border-surface-200 dark:border-surface-800 pt-3">
          <button
            type="button"
            onClick={() => setShowAdditional((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-200"
          >
            {showAdditional ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            Additional Details (Optional)
          </button>

          {showAdditional && (
            <div className="mt-3 space-y-3">
              {(isEditMode || mode === "new") && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        {dict.fields.gender}
                      </label>
                      <select
                        value={gender}
                        onChange={(e) =>
                          setGender(e.target.value as MemberGender)
                        }
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      >
                        <option value="unspecified">Unspecified</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        {dict.fields.age}
                      </label>
                      <input
                        type="text"
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        {dict.fields.dateOfBirth}
                      </label>
                      <input
                        type="text"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                        placeholder="YYYY-MM-DD"
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        {dict.fields.dateOfDeath}
                      </label>
                      <input
                        type="text"
                        value={dateOfDeath}
                        onChange={(e) => setDateOfDeath(e.target.value)}
                        placeholder="YYYY-MM-DD"
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        {dict.fields.address}
                      </label>
                      <LocalizedTextInput
                        value={address}
                        onChangeText={setAddress}
                        ariaLabel={dict.fields.address}
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                      {dict.fields.remarks}
                    </label>
                    <LocalizedTextInput
                      value={remarks}
                      onChangeText={setRemarks}
                      ariaLabel={dict.fields.remarks}
                      className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                    />
                  </div>
                </>
              )}

              {!isEditMode && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {action === "spouse" ? (
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        Spouse Status
                      </label>
                      <select
                        value={spouseStatus}
                        onChange={(e) =>
                          setSpouseStatus(
                            e.target.value as SpouseRelationshipStatus
                          )
                        }
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      >
                        <option value="married">Married</option>
                        <option value="divorced">Divorced</option>
                        <option value="widowed">Widowed</option>
                        <option value="separated">Separated</option>
                        <option value="unspecified">Unspecified</option>
                      </select>
                    </div>
                  ) : action !== "other" ? (
                    <div>
                      <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                        {dict.fields.relationshipNature}
                      </label>
                      <select
                        value={nature}
                        onChange={(e) =>
                          setNature(e.target.value as ParentChildNature)
                        }
                        className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                      >
                        <option value="biological">Biological</option>
                        <option value="adoptive">Adoptive</option>
                        <option value="step">Step</option>
                        <option value="guardian">Guardian</option>
                        <option value="unspecified">Unspecified</option>
                      </select>
                    </div>
                  ) : null}

                  <div>
                    <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                      {dict.fields.customLabel}
                    </label>
                    <LocalizedTextInput
                      value={customLabel}
                      onChangeText={setCustomLabel}
                      placeholder="Optional custom label"
                      ariaLabel={dict.fields.customLabel}
                      className="w-full rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-1.5 text-sm"
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {!isEditMode && mode === "new" ? (
            <label className="inline-flex items-center gap-2 text-xs text-surface-600 dark:text-surface-400 cursor-pointer">
              <input
                type="checkbox"
                checked={autoSelectNewMember}
                onChange={(e) => setAutoSelectNewMember(e.target.checked)}
              />
              <span>Select newly added member after adding</span>
            </label>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            {isEditMode && (
              <Button type="button" variant="secondary" onClick={onCancelEdit}>
                {dict.actions.cancel}
              </Button>
            )}
            <Button
              type="submit"
              variant="primary"
              className={
                isEditMode
                  ? "bg-amber-600 hover:bg-amber-700 text-white"
                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
              }
            >
              {isEditMode
                ? dict.actions.save
                : mode === "existing"
                  ? "Connect Member"
                  : dict.actions.addMember}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
};
