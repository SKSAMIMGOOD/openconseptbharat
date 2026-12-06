"use client";

import React, { useCallback, useRef, useState } from "react";
import { UploadCloud, Plus, CheckCircle2, FileStack } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/common/Button";
import {
  BULK_CARD_ACCEPTED_INPUT_STRING,
  MAX_DOCUMENT_FILE_SIZE_MB,
} from "@/constants/bulk-card-crop";

export interface BulkCardDropzoneProps {
  onFilesSelected: (files: FileList | File[]) => void | Promise<void>;
  hasFiles?: boolean;
  disabled?: boolean;
  className?: string;
}

export const BulkCardDropzone: React.FC<BulkCardDropzoneProps> = ({
  onFilesSelected,
  hasFiles = false,
  disabled = false,
  className,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (disabled) return;
      setIsDragOver(true);
    },
    [disabled]
  );

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragOver(false);
      if (disabled) return;

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        void onFilesSelected(e.dataTransfer.files);
      }
    },
    [disabled, onFilesSelected]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        void onFilesSelected(e.target.files);
      }
      e.target.value = "";
    },
    [onFilesSelected]
  );

  const triggerBrowse = () => {
    if (disabled) return;
    fileInputRef.current?.click();
  };

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={BULK_CARD_ACCEPTED_INPUT_STRING}
        onChange={handleFileChange}
        disabled={disabled}
        className="hidden"
        aria-label="Upload multiple PDF, JPG, JPEG, or PNG document files"
      />

      {hasFiles ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerBrowse}
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerBrowse();
            }
          }}
          className={cn(
            "w-full rounded-2xl border-2 border-dashed p-4 sm:p-5 transition-all duration-150 cursor-pointer flex flex-col sm:flex-row items-center justify-between gap-4 bg-white dark:bg-surface-800/90 shadow-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
            isDragOver
              ? "border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 scale-[0.995]"
              : "border-surface-300 dark:border-surface-700 hover:border-brand-400 hover:bg-surface-50/60 dark:hover:bg-surface-800",
            disabled && "opacity-60 cursor-not-allowed"
          )}
        >
          <div className="flex items-center gap-3.5 text-center sm:text-left flex-col sm:flex-row">
            <div className="w-11 h-11 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200/60 dark:border-brand-800/60 flex items-center justify-center shrink-0">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-surface-900 dark:text-surface-100">
                Drop more PDF or image files here, or click to add
              </p>
              <p className="text-xs text-surface-500 dark:text-surface-400 mt-0.5">
                Supports multiple PDF, JPG, JPEG & PNG files • Max {MAX_DOCUMENT_FILE_SIZE_MB} MB per file
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              triggerBrowse();
            }}
            disabled={disabled}
            className="shrink-0 dark:bg-surface-800 dark:border-surface-600 dark:text-surface-100 dark:hover:bg-surface-700"
          >
            <FileStack className="w-4 h-4" />
            <span>Add Files</span>
          </Button>
        </div>
      ) : (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerBrowse}
          role="button"
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              triggerBrowse();
            }
          }}
          className={cn(
            "w-full bg-white dark:bg-surface-800/90 border-2 border-dashed rounded-3xl p-8 sm:p-12 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 shadow-subtle min-h-[300px] focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500",
            isDragOver
              ? "border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 scale-[0.99]"
              : "border-surface-300 dark:border-surface-700 hover:border-brand-400 hover:bg-surface-50/60 dark:hover:bg-surface-800",
            disabled && "opacity-60 cursor-not-allowed"
          )}
        >
          <div className="w-16 h-16 rounded-3xl bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4 shadow-sm border border-brand-100 dark:border-brand-800/50">
            <UploadCloud className="w-8 h-8" />
          </div>

          <h3 className="text-base sm:text-lg font-bold text-surface-900 dark:text-surface-100">
            Drag & Drop Multiple ID Documents
          </h3>
          <p className="text-xs sm:text-sm text-surface-500 dark:text-surface-400 mt-1.5 max-w-lg">
            Select or drop multiple Aadhaar, PAN (UTIITSL / NSDL), Voter ID, Ration Card, or Custom files together. Filenames automatically suggest card types while leaving ambiguous files selectable manually.
          </p>

          <div className="mt-5">
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={(e) => {
                e.stopPropagation();
                triggerBrowse();
              }}
              disabled={disabled}
            >
              <FileStack className="w-4 h-4" />
              <span>Select Multiple Files</span>
            </Button>
          </div>

          <div className="mt-6 flex items-center gap-2.5 flex-wrap justify-center text-xs text-surface-500 dark:text-surface-400">
            <span className="px-3 py-1 rounded-lg bg-surface-100 dark:bg-surface-700/60 font-medium text-surface-700 dark:text-surface-200">
              PDF, JPG, JPEG, PNG
            </span>
            <span>•</span>
            <span>Max {MAX_DOCUMENT_FILE_SIZE_MB} MB per file</span>
            <span>•</span>
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> 100% In-Browser Private
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
