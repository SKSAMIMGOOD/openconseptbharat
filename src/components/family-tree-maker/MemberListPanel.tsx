"use client";

import React, { useMemo, useState } from "react";
import { Edit2, Plus, Search, Star, Trash2, UserPlus, Users } from "lucide-react";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import {
  getFamilyTreeDictionary,
  resolveRelationshipToMember,
  resolveRelationshipToRoot,
  type FamilyTreeData,
  type MemberId,
} from "@/lib/family-tree-maker";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";
import { cn } from "@/lib/utils/cn";

interface MemberListPanelProps {
  tree: FamilyTreeData;
  selectedMemberId: MemberId | null;
  language: LanguageId;
  onSelectMember: (memberId: MemberId) => void;
  onOpenAddForm: () => void;
  onAddRelated: (memberId: MemberId) => void;
  onEditMember: (memberId: MemberId) => void;
  onDeleteMember: (memberId: MemberId) => void;
  onChangeRoot: (memberId: MemberId) => void;
}

export const MemberListPanel: React.FC<MemberListPanelProps> = ({
  tree,
  selectedMemberId,
  language,
  onSelectMember,
  onOpenAddForm,
  onAddRelated,
  onEditMember,
  onDeleteMember,
  onChangeRoot,
}) => {
  const dict = getFamilyTreeDictionary(language);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tree.members;
    return tree.members.filter((m) => m.fullName.toLowerCase().includes(q));
  }, [tree.members, searchQuery]);

  return (
    <section
      aria-label="Family Members Panel"
      className="rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 flex flex-col min-h-0 h-full overflow-hidden"
    >
      <div className="p-3.5 border-b border-surface-200 dark:border-surface-800 space-y-2.5 shrink-0 bg-surface-50/70 dark:bg-surface-950/60">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <h2 className="text-sm font-bold text-surface-900 dark:text-surface-100">
              Family Members
            </h2>
            <Badge variant="brand" size="sm">
              {tree.members.length}
            </Badge>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={onOpenAddForm}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Add Member</span>
          </Button>
        </div>

        {/* Starting Ancestor Selector */}
        {tree.members.length > 0 && (
          <label className="flex items-center gap-2 text-xs text-surface-600 dark:text-surface-300">
            <Star className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="font-medium shrink-0">
              {dict.actions.startingAncestor}:
            </span>
            <select
              value={tree.rootMemberId ?? ""}
              onChange={(e) => {
                if (e.target.value) onChangeRoot(e.target.value);
              }}
              aria-label={dict.actions.startingAncestor}
              className="flex-1 min-w-0 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-950 px-2 py-1 text-xs text-surface-900 dark:text-surface-100"
            >
              {tree.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fullName}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-surface-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search members by name..."
            aria-label="Search family members by name"
            className="w-full rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-950 pl-8 pr-3 py-1.5 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Independent Scrollable List */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-surface-100 dark:divide-surface-800">
        {filteredMembers.length === 0 ? (
          <div className="p-8 text-center text-xs text-surface-500 dark:text-surface-400">
            {tree.members.length === 0
              ? "No family members added yet."
              : "No family members match your search."}
          </div>
        ) : (
          filteredMembers.map((member) => {
            const isSelected = member.id === selectedMemberId;
            const isRoot = member.id === tree.rootMemberId;
            const relToRoot = resolveRelationshipToRoot(
              tree,
              member.id,
              language
            );
            const relToSelected =
              selectedMemberId && selectedMemberId !== member.id
                ? resolveRelationshipToMember(
                    tree,
                    selectedMemberId,
                    member.id,
                    language
                  )
                : null;

            return (
              <div
                key={member.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectMember(member.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectMember(member.id);
                  }
                }}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "p-3 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-blue-500",
                  isSelected
                    ? "bg-blue-50/80 dark:bg-blue-950/35 border-l-2 border-l-blue-600"
                    : "hover:bg-surface-50 dark:hover:bg-surface-800/50"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="text-xs sm:text-sm font-semibold text-surface-900 dark:text-surface-100 break-words"
                        title={member.fullName}
                      >
                        {member.fullName}
                      </span>
                      {isRoot && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                          <Star className="w-2.5 h-2.5" />
                          Root
                        </span>
                      )}
                      {member.livingStatus !== "unknown" && (
                        <Badge
                          variant={
                            member.livingStatus === "living"
                              ? "success"
                              : "neutral"
                          }
                          size="sm"
                        >
                          {dict.livingStatus[member.livingStatus]}
                        </Badge>
                      )}
                    </div>

                    <div className="text-[11px] text-surface-600 dark:text-surface-400 space-y-0.5">
                      {!isRoot && tree.rootMemberId && (
                        <p>
                          <span className="text-surface-400 dark:text-surface-500">
                            To ancestor:
                          </span>{" "}
                          <span className="font-medium text-surface-700 dark:text-surface-300">
                            {relToRoot.label}
                          </span>
                        </p>
                      )}
                      {relToSelected && (
                        <p>
                          <span className="text-surface-400 dark:text-surface-500">
                            To selected:
                          </span>{" "}
                          <span className="font-medium text-blue-700 dark:text-blue-300">
                            {relToSelected.label}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Semantic Action Buttons: Green (+), Amber (Edit), Red (Delete) */}
                  <div
                    className="flex items-center gap-0.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onAddRelated(member.id)}
                      title={`Add relative to ${member.fullName}`}
                      aria-label={`Add relative to ${member.fullName}`}
                      className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditMember(member.id)}
                      title={`Edit ${member.fullName}`}
                      aria-label={`Edit ${member.fullName}`}
                      className="p-1.5 rounded-lg text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/50 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMember(member.id)}
                      title={`Delete ${member.fullName}`}
                      aria-label={`Delete ${member.fullName}`}
                      className="p-1.5 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
