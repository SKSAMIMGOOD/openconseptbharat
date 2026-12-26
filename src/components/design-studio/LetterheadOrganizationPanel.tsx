"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  Building2,
  Eye,
  EyeOff,
  Palette,
  RefreshCw,
  RotateCcw,
  Sliders,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  DesignAsset,
  DesignDocument,
  DesignTemplateDefinition,
} from "@/types/design-studio";
import type { InMemoryAssetManager } from "@/lib/design-studio/asset-manager";
import { STUDIO_FOCUS_RING } from "@/lib/design-studio/action-colors";
import { getTemplatesByCategory } from "@/lib/design-studio/template-registry";
import { detectCustomAddedElements } from "@/lib/design-studio/smart-fields";
import {
  type LetterheadOptionalFieldKey,
  applyLetterheadLogoAsset,
  findElementBySmartKey,
  hasMappedElement,
  isOptionalFieldVisible,
  readLetterheadBrandColors,
  readOrganizationState,
  removeLetterheadLogo,
  restoreDeletedMappedField,
  switchLetterheadTemplatePreservingData,
  toggleOptionalFieldVisibility,
  updateDirectOrganizationField,
  updateLetterheadBrandColor,
  updateStructuredFooterField,
} from "@/lib/design-studio/letterhead-organization";

export interface LetterheadOrganizationPanelProps {
  document: DesignDocument;
  assetManager?: InMemoryAssetManager;
  onLiveDocumentChange: (doc: DesignDocument) => void;
  onCommitDocumentChange: (doc: DesignDocument) => void;
  onSwitchToAdvanced: () => void;
}

export const LetterheadOrganizationPanel: React.FC<
  LetterheadOrganizationPanelProps
> = ({
  document: doc,
  assetManager,
  onLiveDocumentChange,
  onCommitDocumentChange,
  onSwitchToAdvanced,
}) => {
  const state = useMemo(() => readOrganizationState(doc), [doc]);
  const brandColors = useMemo(() => readLetterheadBrandColors(doc), [doc]);
  const letterheadTemplates = useMemo(
    () => getTemplatesByCategory("letterhead"),
    []
  );

  const uploadedLogoEl = findElementBySmartKey(doc, "letterheadLogo");
  const hasUploadedLogo = Boolean(uploadedLogoEl);
  const logoPlaceholderExists = hasMappedElement(doc, "logoPlaceholder");

  const [pendingTemplateSwitch, setPendingTemplateSwitch] =
    useState<DesignTemplateDefinition | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const scheduleCommit = (nextDoc: DesignDocument) => {
    onLiveDocumentChange(nextDoc);
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      onCommitDocumentChange(nextDoc);
    }, 350);
  };

  const handleDirectField = (
    key: "organizationName" | "tagline" | "address" | "referenceNumber" | "date",
    value: string
  ) => {
    scheduleCommit(updateDirectOrganizationField(doc, key, value));
  };

  const handleFooterField = (
    key:
      | "phone"
      | "email"
      | "website"
      | "registrationNumber"
      | "gstin"
      | "additionalContact",
    value: string
  ) => {
    scheduleCommit(updateStructuredFooterField(doc, key, value));
  };

  const handleToggleVisibility = (field: LetterheadOptionalFieldKey) => {
    onCommitDocumentChange(toggleOptionalFieldVisibility(doc, field));
  };

  const handleRestoreField = (
    key:
      | "organizationName"
      | "tagline"
      | "address"
      | "referenceNumber"
      | "date"
      | "footerContact"
      | "logo"
  ) => {
    onCommitDocumentChange(restoreDeletedMappedField(doc, key));
  };

  const handleLogoFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setLogoError(null);

    try {
      let asset: DesignAsset;
      if (assetManager) {
        asset = await assetManager.ingestImageFile(file);
      } else {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read logo file"));
          reader.readAsDataURL(file);
        });
        asset = {
          id: `asset-${Date.now().toString(36)}`,
          name: file.name,
          type: "image",
          mimeType: file.type || "image/png",
          url: dataUrl,
          width: 400,
          height: 400,
        };
      }
      onCommitDocumentChange(applyLetterheadLogoAsset(doc, asset));
    } catch (err) {
      setLogoError(
        err instanceof Error ? err.message : "Could not load logo image."
      );
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    const tpl = letterheadTemplates.find((t) => t.id === templateId);
    if (!tpl || tpl.id === doc.metadata.templateId) return;

    const customCount = detectCustomAddedElements(doc);
    if (customCount > 0) {
      setPendingTemplateSwitch(tpl);
      return;
    }
    onCommitDocumentChange(switchLetterheadTemplatePreservingData(doc, tpl));
  };

  const inputClass =
    "w-full px-2.5 py-1.5 text-xs rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 text-surface-900 dark:text-surface-100 placeholder-surface-400 focus:outline-none focus:ring-2 focus:ring-brand-500";

  const renderVisibilityToggle = (
    field: LetterheadOptionalFieldKey,
    label: string
  ) => {
    const visible = isOptionalFieldVisible(doc, field);
    return (
      <button
        type="button"
        onClick={() => handleToggleVisibility(field)}
        title={visible ? `Hide ${label}` : `Show ${label}`}
        aria-label={visible ? `Hide ${label}` : `Show ${label}`}
        aria-pressed={visible}
        className={`p-1 rounded hover:bg-surface-100 dark:hover:bg-surface-800 text-surface-500 dark:text-surface-400 ${STUDIO_FOCUS_RING}`}
      >
        {visible ? (
          <Eye className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <EyeOff className="w-3.5 h-3.5 text-surface-400" />
        )}
      </button>
    );
  };

  const renderDeletedRestore = (
    fieldKey:
      | "organizationName"
      | "tagline"
      | "address"
      | "referenceNumber"
      | "date"
      | "footerContact"
      | "logo",
    label: string
  ) => (
    <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200">
      <span>{label} removed from canvas</span>
      <button
        type="button"
        onClick={() => handleRestoreField(fieldKey)}
        className="inline-flex items-center gap-1 font-semibold underline hover:no-underline shrink-0"
      >
        <RotateCcw className="w-3 h-3" />
        Restore
      </button>
    </div>
  );

  return (
    <div
      className="flex flex-col gap-4"
      data-testid="letterhead-organization-panel"
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-surface-200 dark:border-surface-800">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-brand-600 dark:text-brand-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-surface-800 dark:text-surface-100">
            Organization Details
          </h2>
        </div>
        <button
          type="button"
          onClick={onSwitchToAdvanced}
          className={`inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline ${STUDIO_FOCUS_RING}`}
        >
          <Sliders className="w-3 h-3" />
          <span>Advanced</span>
        </button>
      </div>

      {/* Template Switcher */}
      <div className="space-y-1.5">
        <label
          htmlFor="lh-template-switcher"
          className="block text-[11px] font-semibold text-surface-600 dark:text-surface-300"
        >
          Letterhead Template
        </label>
        <select
          id="lh-template-switcher"
          value={doc.metadata.templateId || ""}
          onChange={(e) => handleTemplateSelect(e.target.value)}
          className={inputClass}
          data-testid="lh-template-switcher"
        >
          {!doc.metadata.templateId && (
            <option value="">Blank / Custom Canvas</option>
          )}
          {letterheadTemplates.map((tpl) => (
            <option key={tpl.id} value={tpl.id}>
              {tpl.title}
            </option>
          ))}
        </select>

        {pendingTemplateSwitch && (
          <div
            className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 text-[11px] text-amber-900 dark:text-amber-100 space-y-2"
            role="alert"
          >
            <div className="flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
              <span>
                You have custom objects on this canvas. Switching to{" "}
                <strong>{pendingTemplateSwitch.title}</strong> will replace the
                layout while preserving your organization details and logo.
              </span>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingTemplateSwitch(null)}
                className="px-2 py-1 rounded bg-white dark:bg-surface-900 border border-amber-300 dark:border-amber-700 font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onCommitDocumentChange(
                    switchLetterheadTemplatePreservingData(
                      doc,
                      pendingTemplateSwitch
                    )
                  );
                  setPendingTemplateSwitch(null);
                }}
                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                Switch Template
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 1. Basic Information */}
      <section className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Basic Information
        </h3>

        <div className="space-y-1">
          <label
            htmlFor="lh-org-name-input"
            className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
          >
            Organization / Company Name
          </label>
          {hasMappedElement(doc, "organizationName") ? (
            <input
              id="lh-org-name-input"
              type="text"
              value={state.organizationName}
              onChange={(e) =>
                handleDirectField("organizationName", e.target.value)
              }
              placeholder="YOUR COMPANY NAME"
              className={inputClass}
              data-testid="lh-input-org-name"
            />
          ) : (
            renderDeletedRestore("organizationName", "Organization Name")
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="lh-tagline-input"
              className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
            >
              Tagline / Description
            </label>
            {hasMappedElement(doc, "tagline") &&
              renderVisibilityToggle("tagline", "Tagline")}
          </div>
          {hasMappedElement(doc, "tagline") ? (
            <input
              id="lh-tagline-input"
              type="text"
              value={state.tagline}
              onChange={(e) => handleDirectField("tagline", e.target.value)}
              placeholder="Professional Services & Solutions"
              className={inputClass}
              data-testid="lh-input-tagline"
            />
          ) : (
            renderDeletedRestore("tagline", "Tagline")
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="lh-address-input"
              className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
            >
              Organization Address
            </label>
            {hasMappedElement(doc, "address") &&
              renderVisibilityToggle("address", "Address")}
          </div>
          {hasMappedElement(doc, "address") ? (
            <textarea
              id="lh-address-input"
              rows={2}
              value={state.address}
              onChange={(e) => handleDirectField("address", e.target.value)}
              placeholder="123 Main Road, City, State"
              className={inputClass}
              data-testid="lh-input-address"
            />
          ) : (
            renderDeletedRestore("address", "Organization Address")
          )}
        </div>
      </section>

      {/* 2. Logo */}
      <section className="space-y-2 pt-2 border-t border-surface-100 dark:border-surface-800">
        <div className="flex items-center justify-between">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
            Logo
          </h3>
          {(hasUploadedLogo || logoPlaceholderExists) &&
            renderVisibilityToggle("logo", "Logo")}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={handleLogoFileChange}
          className="hidden"
          data-testid="lh-logo-file-input"
        />

        {!hasUploadedLogo && !logoPlaceholderExists ? (
          renderDeletedRestore("logo", "Logo Placeholder")
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white transition-colors ${STUDIO_FOCUS_RING}`}
              data-testid="lh-upload-logo-btn"
            >
              {hasUploadedLogo ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Replace Logo</span>
                </>
              ) : (
                <>
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Logo</span>
                </>
              )}
            </button>
            {hasUploadedLogo && (
              <button
                type="button"
                onClick={() =>
                  onCommitDocumentChange(removeLetterheadLogo(doc))
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 ${STUDIO_FOCUS_RING}`}
                data-testid="lh-remove-logo-btn"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            )}
          </div>
        )}
        {logoError && (
          <p className="text-[11px] text-red-600 dark:text-red-400">
            {logoError}
          </p>
        )}
      </section>

      {/* 3. Contact Information */}
      <section className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Contact Information
        </h3>

        {!hasMappedElement(doc, "footerContact") ? (
          renderDeletedRestore("footerContact", "Footer Contact Block")
        ) : (
          <>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="lh-phone-input"
                  className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
                >
                  Phone Number
                </label>
                {renderVisibilityToggle("phone", "Phone Number")}
              </div>
              <input
                id="lh-phone-input"
                type="text"
                value={state.phone}
                onChange={(e) => handleFooterField("phone", e.target.value)}
                placeholder="+91 XXXXX XXXXX"
                className={inputClass}
                data-testid="lh-input-phone"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="lh-email-input"
                  className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
                >
                  Email Address
                </label>
                {renderVisibilityToggle("email", "Email Address")}
              </div>
              <input
                id="lh-email-input"
                type="email"
                value={state.email}
                onChange={(e) => handleFooterField("email", e.target.value)}
                placeholder="info@example.com"
                className={inputClass}
                data-testid="lh-input-email"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="lh-website-input"
                  className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
                >
                  Website
                </label>
                {renderVisibilityToggle("website", "Website")}
              </div>
              <input
                id="lh-website-input"
                type="text"
                value={state.website}
                onChange={(e) => handleFooterField("website", e.target.value)}
                placeholder="www.example.com"
                className={inputClass}
                data-testid="lh-input-website"
              />
            </div>
          </>
        )}
      </section>

      {/* 4. Optional Information */}
      <section className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Optional Information
        </h3>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="lh-regno-input"
                className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
              >
                Reg. Number
              </label>
              {renderVisibilityToggle(
                "registrationNumber",
                "Registration Number"
              )}
            </div>
            <input
              id="lh-regno-input"
              type="text"
              value={state.registrationNumber}
              onChange={(e) =>
                handleFooterField("registrationNumber", e.target.value)
              }
              placeholder="Optional"
              className={inputClass}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label
                htmlFor="lh-gstin-input"
                className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
              >
                GSTIN
              </label>
              {renderVisibilityToggle("gstin", "GSTIN")}
            </div>
            <input
              id="lh-gstin-input"
              type="text"
              value={state.gstin}
              onChange={(e) => handleFooterField("gstin", e.target.value)}
              placeholder="Optional"
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="lh-additional-contact-input"
            className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
          >
            Additional Contact Information
          </label>
          <input
            id="lh-additional-contact-input"
            type="text"
            value={state.additionalContact}
            onChange={(e) =>
              handleFooterField("additionalContact", e.target.value)
            }
            placeholder="Branch office, helpline, etc."
            className={inputClass}
          />
        </div>
      </section>

      {/* 5. Document Fields */}
      <section className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800">
        <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
          Document Fields
        </h3>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="lh-ref-input"
              className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
            >
              Reference Number
            </label>
            {hasMappedElement(doc, "referenceNumber") &&
              renderVisibilityToggle("referenceNumber", "Reference Number")}
          </div>
          {hasMappedElement(doc, "referenceNumber") ? (
            <input
              id="lh-ref-input"
              type="text"
              value={state.referenceNumber}
              onChange={(e) =>
                handleDirectField("referenceNumber", e.target.value)
              }
              placeholder="Ref. No: __________"
              className={inputClass}
              data-testid="lh-input-ref"
            />
          ) : (
            renderDeletedRestore("referenceNumber", "Reference Number")
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label
              htmlFor="lh-date-input"
              className="block text-[11px] font-medium text-surface-700 dark:text-surface-200"
            >
              Date
            </label>
            {hasMappedElement(doc, "date") &&
              renderVisibilityToggle("date", "Date")}
          </div>
          {hasMappedElement(doc, "date") ? (
            <input
              id="lh-date-input"
              type="text"
              value={state.date}
              onChange={(e) => handleDirectField("date", e.target.value)}
              placeholder="Date: __________"
              className={inputClass}
              data-testid="lh-input-date"
            />
          ) : (
            renderDeletedRestore("date", "Date")
          )}
        </div>
      </section>

      {/* 6. Brand Customization */}
      <section className="space-y-2.5 pt-2 border-t border-surface-100 dark:border-surface-800 pb-2">
        <div className="flex items-center gap-1.5">
          <Palette className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-surface-500 dark:text-surface-400">
            Brand Colors
          </h3>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 cursor-pointer">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-surface-700 dark:text-surface-200">
                Primary
              </div>
              <div className="text-[10px] font-mono text-surface-500 uppercase">
                {brandColors.primary}
              </div>
            </div>
            <input
              type="color"
              value={brandColors.primary}
              onChange={(e) =>
                onCommitDocumentChange(
                  updateLetterheadBrandColor(doc, "primary", e.target.value)
                )
              }
              aria-label="Primary Brand Color"
              className="w-7 h-7 rounded border border-surface-300 cursor-pointer p-0 shrink-0"
              data-testid="lh-color-primary"
            />
          </label>

          <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-800 cursor-pointer">
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-surface-700 dark:text-surface-200">
                Secondary
              </div>
              <div className="text-[10px] font-mono text-surface-500 uppercase">
                {brandColors.secondary}
              </div>
            </div>
            <input
              type="color"
              value={brandColors.secondary}
              onChange={(e) =>
                onCommitDocumentChange(
                  updateLetterheadBrandColor(doc, "secondary", e.target.value)
                )
              }
              aria-label="Secondary Brand Color"
              className="w-7 h-7 rounded border border-surface-300 cursor-pointer p-0 shrink-0"
              data-testid="lh-color-secondary"
            />
          </label>
        </div>
      </section>
    </div>
  );
};
