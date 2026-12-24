"use client";

import React, { useState } from "react";
import { ChevronDown, ChevronRight, UserPlus } from "lucide-react";
import { Button } from "@/components/common/Button";
import { LocalizedTextInput } from "@/components/question-paper-maker/inputs/LocalizedTextInput";
import {
  getFamilyTreeDictionary,
  type MemberInputFields,
} from "@/lib/family-tree-maker";
import type { LivingStatus, MemberGender } from "@/lib/family-tree-maker";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";

interface InitialSetupCardProps {
  language: LanguageId;
  onCreate: (input: MemberInputFields) => void;
}

export const InitialSetupCard: React.FC<InitialSetupCardProps> = ({
  language,
  onCreate,
}) => {
  const dict = getFamilyTreeDictionary(language);
  const [fullName, setFullName] = useState("");
  const [livingStatus, setLivingStatus] = useState<LivingStatus>("unknown");
  const [gender, setGender] = useState<MemberGender>("unspecified");
  const [showMore, setShowMore] = useState(false);
  const [age, setAge] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [dateOfDeath, setDateOfDeath] = useState("");
  const [address, setAddress] = useState("");
  const [remarks, setRemarks] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setLocalError(dict.validation.nameRequired);
      return;
    }
    setLocalError(null);
    onCreate({
      fullName: fullName.trim(),
      livingStatus,
      gender,
      age: age.trim() || undefined,
      dateOfBirth: dateOfBirth.trim() || undefined,
      dateOfDeath: dateOfDeath.trim() || undefined,
      address: address.trim() || undefined,
      remarks: remarks.trim() || undefined,
    });
  };

  return (
    <div className="max-w-xl mx-auto rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-6 sm:p-8 shadow-subtle">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950 border border-violet-200 dark:border-violet-800 flex items-center justify-center text-violet-700 dark:text-violet-300">
          <UserPlus className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-surface-900 dark:text-surface-100">
            Start Your Family Tree
          </h2>
          <p className="text-xs text-surface-500 dark:text-surface-400">
            Enter the first family member&apos;s name to begin creating your genealogy document.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="initial-member-name"
            className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
          >
            {dict.fields.fullName} <span className="text-rose-600">*</span>
          </label>
          <LocalizedTextInput
            id="initial-member-name"
            value={fullName}
            onChangeText={setFullName}
            placeholder="e.g. Rajesh Kumar Sharma"
            ariaLabel={dict.fields.fullName}
            className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3.5 py-2.5 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          {localError && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {localError}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="initial-living-status"
              className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
            >
              {dict.fields.livingStatus}
            </label>
            <select
              id="initial-living-status"
              value={livingStatus}
              onChange={(e) => setLivingStatus(e.target.value as LivingStatus)}
              className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="unknown">{dict.livingStatus.unknown}</option>
              <option value="living">{dict.livingStatus.living}</option>
              <option value="deceased">{dict.livingStatus.deceased}</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="initial-gender"
              className="block text-xs font-semibold text-surface-700 dark:text-surface-300 mb-1"
            >
              {dict.fields.gender}
            </label>
            <select
              id="initial-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value as MemberGender)}
              className="w-full rounded-xl border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-950 px-3 py-2 text-sm text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
            >
              <option value="unspecified">Unspecified</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>

        <div className="border-t border-surface-200 dark:border-surface-800 pt-3">
          <button
            type="button"
            onClick={() => setShowMore((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-surface-600 dark:text-surface-400 hover:text-surface-900 dark:hover:text-surface-200"
          >
            {showMore ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
            Additional Details (Optional)
          </button>

          {showMore && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-surface-600 dark:text-surface-400 mb-1">
                    {dict.fields.age}
                  </label>
                  <input
                    type="text"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 68"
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
            </div>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
        >
          {dict.actions.createFamilyTree}
        </Button>
      </form>
    </div>
  );
};
