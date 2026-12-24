"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, X } from "lucide-react";
import { Button } from "@/components/common/Button";
import {
  analyzeMemberDeletion,
  getFamilyTreeDictionary,
  type FamilyMember,
  type FamilyTreeData,
  type MemberId,
} from "@/lib/family-tree-maker";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";

interface SafeDeleteModalProps {
  tree: FamilyTreeData;
  member: FamilyMember | null;
  language: LanguageId;
  onCancel: () => void;
  onConfirmDelete: (
    memberId: MemberId,
    replacementRootId?: MemberId | null
  ) => void;
}

export const SafeDeleteModal: React.FC<SafeDeleteModalProps> = ({
  tree,
  member,
  language,
  onCancel,
  onConfirmDelete,
}) => {
  const dict = getFamilyTreeDictionary(language);
  const [replacementRootId, setReplacementRootId] = useState<string>("");

  useEffect(() => {
    setReplacementRootId("");
  }, [member?.id]);

  if (!member) return null;

  const impact = analyzeMemberDeletion(tree, member.id);
  const remainingMembers = tree.members.filter((m) => m.id !== member.id);
  const needsReplacementRoot =
    impact.clearsRootMember && remainingMembers.length > 0;
  const branchCount = impact.disconnectedBranchesAfterRemoval.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="safe-delete-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3
                id="safe-delete-title"
                className="text-base font-bold text-surface-900 dark:text-surface-100"
              >
                Remove {member.fullName}?
              </h3>
              <p className="text-xs text-surface-500 dark:text-surface-400">
                Only this member and their direct links will be removed.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close delete confirmation"
            className="p-1 rounded-lg text-surface-400 hover:text-surface-700 dark:hover:text-surface-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-xl bg-surface-50 dark:bg-surface-950 border border-surface-200 dark:border-surface-800 p-3.5 text-xs text-surface-700 dark:text-surface-300 space-y-2">
          <p>
            <strong>Affected connections:</strong>{" "}
            {impact.affectedRelationships.length} relationship link(s) will be
            removed.
          </p>
          <p>
            Other family members (including children, parents, and spouses) will{" "}
            <strong>not</strong> be deleted.
          </p>
          {branchCount > 1 && (
            <p className="text-amber-700 dark:text-amber-300">
              Removing this member will split the family into {branchCount}{" "}
              disconnected branches. You can reconnect them later or use Undo.
            </p>
          )}
        </div>

        {needsReplacementRoot && (
          <div>
            <label
              htmlFor="replacement-root-select"
              className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
            >
              Select New {dict.actions.startingAncestor}{" "}
              <span className="text-rose-600">*</span>
            </label>
            <select
              id="replacement-root-select"
              value={replacementRootId}
              onChange={(e) => setReplacementRootId(e.target.value)}
              className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100"
            >
              <option value="">-- Choose a remaining member --</option>
              {remainingMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onCancel}>
            {dict.actions.cancel}
          </Button>
          <Button
            type="button"
            variant="danger"
            disabled={needsReplacementRoot && !replacementRootId}
            onClick={() =>
              onConfirmDelete(
                member.id,
                needsReplacementRoot ? replacementRootId : undefined
              )
            }
          >
            {dict.actions.deleteMember}
          </Button>
        </div>
      </div>
    </div>
  );
};
