"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Trash2, RefreshCw } from "lucide-react";
import {
  getEducationCategory,
  getInstitutionNameFieldLabel,
  type EducationLevelId,
  type ExaminationInfo,
  type InstitutionInfo,
} from "@/lib/question-paper-maker";
import { LocalizedTextInput } from "../inputs/LocalizedTextInput";

export interface InstitutionDetailsGroupProps {
  institution: InstitutionInfo;
  educationLevelId: EducationLevelId;
  department: string;
  logoObjectUrl?: string;
  onUpdateInstitution: (
    patch: Partial<InstitutionInfo>,
    transactionId?: string
  ) => void;
  onUpdateDepartment: (department: string) => void;
  onUploadLogo: (file: File) => Promise<{ ok: boolean; error?: string }>;
  onRemoveLogo: () => void;
}

export const InstitutionDetailsGroup: React.FC<InstitutionDetailsGroupProps> = ({
  institution,
  educationLevelId,
  department,
  logoObjectUrl,
  onUpdateInstitution,
  onUpdateDepartment,
  onUploadLogo,
  onRemoveLogo,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const category = getEducationCategory(educationLevelId);
  const nameLabel = getInstitutionNameFieldLabel(educationLevelId);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLogoError(null);
    const result = await onUploadLogo(file);
    if (!result.ok) {
      setLogoError(result.error || "Failed to load logo image.");
    }
  };

  return (
    <fieldset className="space-y-2.5">
      <legend className="text-xs font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400">
        Institution Details
      </legend>

      <div className="space-y-1">
        <label
          htmlFor="qpm-institution-name"
          className="block text-xs font-medium text-surface-700 dark:text-surface-300"
        >
          {nameLabel}
        </label>
        <LocalizedTextInput
          id="qpm-institution-name"
          value={institution.name}
          onChangeText={(name) =>
            onUpdateInstitution({ name }, "institution-name")
          }
          placeholder={`Enter ${nameLabel.toLowerCase()}...`}
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div className="space-y-1">
        <label
          htmlFor="qpm-institution-address"
          className="block text-xs font-medium text-surface-700 dark:text-surface-300"
        >
          Address <span className="text-surface-400 font-normal">(Optional)</span>
        </label>
        <LocalizedTextInput
          id="qpm-institution-address"
          value={institution.address}
          onChangeText={(address) =>
            onUpdateInstitution({ address }, "institution-address")
          }
          placeholder="City, State or full address..."
          className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      {category.supportsDepartment && (
        <div className="space-y-1">
          <label
            htmlFor="qpm-department"
            className="block text-xs font-medium text-surface-700 dark:text-surface-300"
          >
            Department{" "}
            <span className="text-surface-400 font-normal">(Optional)</span>
          </label>
          <input
            id="qpm-department"
            type="text"
            value={department}
            onChange={(e) => onUpdateDepartment(e.target.value)}
            placeholder="e.g. Computer Science, Physics..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-xs text-surface-900 dark:text-surface-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
          />
        </div>
      )}

      {/* Institution Logo (session memory only) */}
      <div className="space-y-1.5">
        <span className="block text-xs font-medium text-surface-700 dark:text-surface-300">
          Institution Logo{" "}
          <span className="text-surface-400 font-normal">(Optional)</span>
        </span>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload institution logo"
        />

        {institution.logoAssetId && logoObjectUrl ? (
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50">
            <div className="flex items-center gap-2 min-w-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoObjectUrl}
                alt="Institution logo preview"
                className="w-9 h-9 object-contain rounded border border-surface-200 bg-white shrink-0"
              />
              <span className="text-[11px] text-surface-600 dark:text-surface-300 truncate">
                Logo loaded in session memory
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Replace logo"
                aria-label="Replace institution logo"
                className="p-1.5 rounded-md text-surface-600 dark:text-surface-300 hover:bg-surface-200/70 dark:hover:bg-surface-700/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setLogoError(null);
                  onRemoveLogo();
                }}
                title="Remove logo"
                aria-label="Remove institution logo"
                className="p-1.5 rounded-md text-surface-600 dark:text-surface-300 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-surface-300 dark:border-surface-700 text-xs font-medium text-surface-600 dark:text-surface-300 hover:border-brand-400 hover:text-brand-600 dark:hover:text-brand-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            <span>Upload Logo (PNG, JPG, WebP, SVG)</span>
          </button>
        )}

        {logoError && (
          <p className="text-[11px] text-red-600 dark:text-red-400" role="alert">
            {logoError}
          </p>
        )}
      </div>
    </fieldset>
  );
};
