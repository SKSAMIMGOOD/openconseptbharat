"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import {
  createStableId,
  type EmbeddedAssetMetadata,
  type QuestionAttachment,
} from "@/lib/question-paper-maker";

export interface ImageAttachmentEditorProps {
  attachments: QuestionAttachment[];
  assets: Record<string, EmbeddedAssetMetadata>;
  onUploadAsset?: (
    file: File
  ) => Promise<{ ok: boolean; metadata?: EmbeddedAssetMetadata; error?: string }>;
  getAssetObjectUrl?: (assetId: string) => string | undefined;
  onChange: (attachments: QuestionAttachment[]) => void;
  allowLabels?: boolean;
}

export const ImageAttachmentEditor: React.FC<ImageAttachmentEditorProps> = ({
  attachments,
  assets,
  onUploadAsset,
  getAssetObjectUrl,
  onChange,
  allowLabels = false,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onUploadAsset) return;
    setUploadError(null);
    const res = await onUploadAsset(file);
    if (!res.ok || !res.metadata) {
      setUploadError(res.error ?? "Could not load image.");
      return;
    }
    const nextAttachment: QuestionAttachment = {
      id: createStableId("att"),
      assetId: res.metadata.id,
      placement: "below",
      widthPercent: 60,
      alignment: "center",
      showBorder: false,
      grayscale: false,
      caption: "",
      labels: [],
    };
    onChange([...attachments, nextAttachment]);
  };

  return (
    <div className="space-y-2 rounded-lg border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-900 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-surface-700 dark:text-surface-300">
          Images / Figures ({attachments.length})
        </span>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={handleFileChange}
        />
        <button
          type="button"
          disabled={!onUploadAsset}
          onClick={() => fileRef.current?.click()}
          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-surface-300 dark:border-surface-700 text-[11px] font-medium text-surface-700 dark:text-surface-200 hover:bg-surface-50 disabled:opacity-50"
        >
          <ImagePlus className="w-3.5 h-3.5 text-brand-500" />
          <span>Add Image</span>
        </button>
      </div>

      {uploadError && (
        <p className="text-[11px] text-red-600">{uploadError}</p>
      )}

      {attachments.map((att, idx) => {
        const meta = assets[att.assetId];
        const previewUrl = getAssetObjectUrl?.(att.assetId);
        return (
          <div
            key={att.id}
            className="rounded border border-surface-200 dark:border-surface-700 p-2 space-y-2 bg-surface-50/50 dark:bg-surface-950/40"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {previewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={meta?.fileName ?? `Figure ${idx + 1}`}
                    style={{ filter: att.grayscale ? "grayscale(100%)" : undefined }}
                    className="w-10 h-10 object-contain rounded border border-surface-200 bg-white shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-surface-800 dark:text-surface-200 truncate">
                    {meta?.fileName ?? `Figure ${idx + 1}`}
                  </div>
                  {meta?.width && meta?.height && (
                    <div className="text-[10px] text-surface-500">
                      {meta.width} × {meta.height} px
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                aria-label="Remove image"
                onClick={() => onChange(attachments.filter((a) => a.id !== att.id))}
                className="p-1 rounded text-surface-500 hover:text-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
              <label className="space-y-0.5">
                <span className="text-surface-500">Width ({att.widthPercent ?? 60}%)</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={att.widthPercent ?? 60}
                  onChange={(e) =>
                    onChange(
                      attachments.map((a) =>
                        a.id === att.id
                          ? { ...a, widthPercent: Number(e.target.value) }
                          : a
                      )
                    )
                  }
                  className="w-full"
                />
              </label>

              <label className="space-y-0.5">
                <span className="text-surface-500">Alignment</span>
                <select
                  value={att.alignment ?? "center"}
                  onChange={(e) =>
                    onChange(
                      attachments.map((a) =>
                        a.id === att.id
                          ? {
                              ...a,
                              alignment: e.target.value as "left" | "center" | "right",
                            }
                          : a
                      )
                    )
                  }
                  className="w-full h-7 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                >
                  <option value="left">Left</option>
                  <option value="center">Center</option>
                  <option value="right">Right</option>
                </select>
              </label>

              <label className="space-y-0.5">
                <span className="text-surface-500">Placement</span>
                <select
                  value={att.placement}
                  onChange={(e) =>
                    onChange(
                      attachments.map((a) =>
                        a.id === att.id
                          ? {
                              ...a,
                              placement: e.target.value as QuestionAttachment["placement"],
                            }
                          : a
                      )
                    )
                  }
                  className="w-full h-7 px-1.5 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
                >
                  <option value="above">Above prompt</option>
                  <option value="below">Below prompt</option>
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(att.showBorder)}
                  onChange={(e) =>
                    onChange(
                      attachments.map((a) =>
                        a.id === att.id ? { ...a, showBorder: e.target.checked } : a
                      )
                    )
                  }
                />
                <span>Border</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(att.grayscale)}
                  onChange={(e) =>
                    onChange(
                      attachments.map((a) =>
                        a.id === att.id ? { ...a, grayscale: e.target.checked } : a
                      )
                    )
                  }
                />
                <span>Grayscale</span>
              </label>
            </div>

            <input
              type="text"
              value={att.caption ?? ""}
              onChange={(e) =>
                onChange(
                  attachments.map((a) =>
                    a.id === att.id ? { ...a, caption: e.target.value } : a
                  )
                )
              }
              placeholder="Optional figure caption..."
              className="w-full h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
            />

            {allowLabels && (
              <input
                type="text"
                value={(att.labels ?? []).join(", ")}
                onChange={(e) =>
                  onChange(
                    attachments.map((a) =>
                      a.id === att.id
                        ? {
                            ...a,
                            labels: e.target.value
                              .split(",")
                              .map((s) => s.trim())
                              .filter(Boolean),
                          }
                        : a
                    )
                  )
                }
                placeholder="Diagram labels (comma-separated, e.g. A: Root, B: Stem)"
                className="w-full h-7 px-2 rounded border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-[11px]"
              />
            )}
          </div>
        );
      })}
    </div>
  );
};
