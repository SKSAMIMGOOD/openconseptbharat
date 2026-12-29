"use client";

import React, { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Eye, Sliders, Users, X } from "lucide-react";
import { Button } from "@/components/common/Button";
import { NotificationBanner } from "@/components/common/NotificationBanner";
import { PrivacyNotice } from "@/components/common/PrivacyNotice";
import { useNotification } from "@/hooks/useNotification";
import {
  addRelatedMemberOperation,
  composeFamilyTreeDocument,
  connectExistingMembersOperation,
  FAMILY_TREE_PRINT_NOTE,
  getDocumentFontFamilyForLanguage,
  importFamilyTreeProjectFile,
  printFamilyTreeDocument,
  removeMemberOperation,
  serializeFamilyTreeProjectToBlob,
  updateMemberOperation,
  useFamilyTreeState,
  validateForFamilyTreeExport,
  type AddRelatedMemberParams,
  type ConnectExistingMembersParams,
  type FamilyTreeData,
  type FamilyTreeDocumentSettings,
  type MemberId,
  type MemberInputFields,
} from "@/lib/family-tree-maker";
import { triggerBlobDownload } from "@/lib/question-paper-maker/services/export/download-utils";
import { recordToolUsage } from "@/lib/utils/recent-tools";
import { TransliterationProvider } from "@/components/question-paper-maker/transliteration/TransliterationProvider";
import { LanguageInputToolbar } from "@/components/question-paper-maker/transliteration/LanguageInputToolbar";
import { FONT_CATALOG } from "@/lib/question-paper-maker/languages/font-manager";
import type { LanguageId } from "@/lib/question-paper-maker/types/language";
import { cn } from "@/lib/utils/cn";
import { InitialSetupCard } from "./InitialSetupCard";
import { MemberListPanel } from "./MemberListPanel";
import { MemberEntryPanel } from "./MemberEntryPanel";
import { SafeDeleteModal } from "./SafeDeleteModal";
import { GenealogyPreviewPanel } from "./GenealogyPreviewPanel";
import { DocumentSettingsPanel } from "./DocumentSettingsPanel";
import { WorkspaceToolbar } from "./WorkspaceToolbar";
import { ResetConfirmModal } from "./ResetConfirmModal";
import { ExportDialog } from "./ExportDialog";
import { FloatingMemberEntryWindow } from "./FloatingMemberEntryWindow";
import { SmartPlanningCard } from "./SmartPlanningCard";

type MobileTabId = "members" | "preview" | "settings";

class PreviewErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-6 text-xs text-amber-900 dark:text-amber-200 space-y-2">
          <p className="font-bold">Preview rendering encountered an error.</p>
          <p>
            Your family data is safe in memory. You can edit members or reset
            problematic settings and retry.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="underline font-semibold"
          >
            Retry Preview
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export const FamilyTreeWorkspace: React.FC = () => {
  const {
    workspace,
    tree,
    settings,
    ui,
    canUndo,
    canRedo,
    createInitialMember,
    setRootMember,
    addRelatedMember,
    connectExistingMembers,
    updateMember,
    removeMember,
    updateDocumentSettings,
    selectMember,
    selectTextObject,
    updateMemberOverride,
    resetMemberPosition,
    resetMemberAppearance,
    resetAllPositions,
    clearAllCustomizations,
    addTextObject,
    updateTextObject,
    deleteTextObject,
    undo,
    redo,
    resetProject,
    loadProject,
    markProjectSaved,
  } = useFamilyTreeState();

  const { notifications, notify, removeNotification } = useNotification();
  const [mobileTab, setMobileTab] = useState<MobileTabId>("members");
  const [rightPanelTab, setRightPanelTab] = useState<"document" | "object">(
    "document"
  );
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [entryAnchorMemberId, setEntryAnchorMemberId] = useState<MemberId | null>(
    null
  );
  const [editingMemberId, setEditingMemberId] = useState<MemberId | null>(null);
  const [deletingMemberId, setDeletingMemberId] = useState<MemberId | null>(
    null
  );
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [exportDialogFormat, setExportDialogFormat] = useState<
    "pdf" | "png" | null
  >(null);
  const [isPrinting, setIsPrinting] = useState(false);
  const [activePreviewPage, setActivePreviewPage] = useState(1);
  const [previewMode, setPreviewMode] = useState<"planning" | "printable">(
    "planning"
  );
  const [pendingSlotConversion, setPendingSlotConversion] = useState<{
    slotId: string;
    xPt: number;
    yPt: number;
    pageNumber: number;
  } | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    tree: FamilyTreeData;
    settings: FamilyTreeDocumentSettings;
  } | null>(null);
  const [fontVersion, setFontVersion] = useState(0);
  const [typingLanguage, setTypingLanguage] = useState<LanguageId>("en");
  const prevEffectiveOrientRef = useRef(settings.page.orientation);
  const lastOrientNoticeRef = useRef<string>("");

  // Non-sensitive desktop workspace panel layout preferences
  const workspaceRef = useRef<HTMLDivElement>(null);
  const [leftSidebarWidth, setLeftSidebarWidth] = useState<number>(240);
  const [rightSidebarWidth, setRightSidebarWidth] = useState<number>(276);
  const [leftCollapsed, setLeftCollapsed] = useState<boolean>(false);
  const [rightCollapsed, setRightCollapsed] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isResizingSidebar, setIsResizingSidebar] = useState<boolean>(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("ftm-workspace-layout-prefs-v1");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<{
        leftWidth: number;
        rightWidth: number;
        leftCollapsed: boolean;
        rightCollapsed: boolean;
      }>;
      if (
        typeof parsed.leftWidth === "number" &&
        parsed.leftWidth >= 200 &&
        parsed.leftWidth <= 340
      ) {
        setLeftSidebarWidth(parsed.leftWidth);
      }
      if (
        typeof parsed.rightWidth === "number" &&
        parsed.rightWidth >= 230 &&
        parsed.rightWidth <= 380
      ) {
        setRightSidebarWidth(parsed.rightWidth);
      }
      if (typeof parsed.leftCollapsed === "boolean") {
        setLeftCollapsed(parsed.leftCollapsed);
      }
      if (typeof parsed.rightCollapsed === "boolean") {
        setRightCollapsed(parsed.rightCollapsed);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "ftm-workspace-layout-prefs-v1",
        JSON.stringify({
          leftWidth: leftSidebarWidth,
          rightWidth: rightSidebarWidth,
          leftCollapsed,
          rightCollapsed,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }, [leftSidebarWidth, rightSidebarWidth, leftCollapsed, rightCollapsed]);

  const startSidebarResize = useCallback(
    (side: "left" | "right", startClientX: number) => {
      const containerW = workspaceRef.current?.clientWidth ?? 1280;
      const initialW = side === "left" ? leftSidebarWidth : rightSidebarWidth;
      const otherW =
        side === "left"
          ? rightCollapsed
            ? 0
            : rightSidebarWidth
          : leftCollapsed
            ? 0
            : leftSidebarWidth;
      const minW = side === "left" ? 200 : 230;
      const maxAllowedByCenter = Math.max(minW, containerW - otherW - 420);
      const maxW = Math.min(side === "left" ? 340 : 380, maxAllowedByCenter);

      setIsResizingSidebar(true);

      const onMove = (ev: PointerEvent) => {
        const delta = ev.clientX - startClientX;
        const nextW =
          side === "left" ? initialW + delta : initialW - delta;
        const clamped = Math.round(Math.max(minW, Math.min(maxW, nextW)));
        if (side === "left") setLeftSidebarWidth(clamped);
        else setRightSidebarWidth(clamped);
      };

      const onUp = () => {
        setIsResizingSidebar(false);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onUp);
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      window.addEventListener("pointercancel", onUp);
    },
    [leftSidebarWidth, rightSidebarWidth, leftCollapsed, rightCollapsed]
  );

  const nudgeSidebarWidth = useCallback(
    (side: "left" | "right", delta: number) => {
      const containerW = workspaceRef.current?.clientWidth ?? 1280;
      const otherW =
        side === "left"
          ? rightCollapsed
            ? 0
            : rightSidebarWidth
          : leftCollapsed
            ? 0
            : leftSidebarWidth;
      const minW = side === "left" ? 200 : 230;
      const maxW = Math.min(
        side === "left" ? 340 : 380,
        Math.max(minW, containerW - otherW - 420)
      );
      if (side === "left") {
        setLeftSidebarWidth((w) => Math.max(minW, Math.min(maxW, w + delta)));
      } else {
        setRightSidebarWidth((w) => Math.max(minW, Math.min(maxW, w + delta)));
      }
    },
    [leftSidebarWidth, rightSidebarWidth, leftCollapsed, rightCollapsed]
  );

  const present = workspace.history.present;

  useEffect(() => {
    recordToolUsage("family-tree-maker");
  }, []);

  // Load language font on-demand (without sending any user text)
  useEffect(() => {
    const family = getDocumentFontFamilyForLanguage(settings.language);
    const fontDef = FONT_CATALOG.find((f) => f.family === family);
    if (fontDef?.stylesheetUrl && typeof document !== "undefined") {
      const linkId = `ftm-font-${fontDef.id}`;
      if (!document.getElementById(linkId)) {
        const link = document.createElement("link");
        link.id = linkId;
        link.rel = "stylesheet";
        link.href = fontDef.stylesheetUrl;
        document.head.appendChild(link);
      }
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          setFontVersion((v) => v + 1);
        });
      }
    }
  }, [settings.language]);

  const composedDoc = useMemo(
    () =>
      composeFamilyTreeDocument(tree, settings, {
        previousEffectiveOrientation: prevEffectiveOrientRef.current,
        includePlanningSpace: previewMode === "planning",
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tree, settings, fontVersion, previewMode]
  );

  const printableDoc = useMemo(
    () =>
      previewMode === "printable"
        ? composedDoc
        : composeFamilyTreeDocument(tree, settings, {
            previousEffectiveOrientation: prevEffectiveOrientRef.current,
            includePlanningSpace: false,
          }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tree, settings, fontVersion, previewMode, composedDoc]
  );

  useEffect(() => {
    const meta = composedDoc.layout.effectiveMeta;
    if (!meta) return;
    prevEffectiveOrientRef.current = meta.effectiveOrientation;
    if (
      tree.members.length > 1 &&
      meta.autoAdjustedOrientation &&
      lastOrientNoticeRef.current !==
        `${meta.effectivePaperSize}-${meta.effectiveOrientation}`
    ) {
      lastOrientNoticeRef.current = `${meta.effectivePaperSize}-${meta.effectiveOrientation}`;
      notify({
        type: "info",
        title: "Layout Optimized",
        message: `Layout optimized — switched to ${meta.effectivePaperSize} ${meta.effectiveOrientation} to fit your family tree.`,
        duration: 4000,
      });
    }
  }, [composedDoc.layout.effectiveMeta, tree.members.length, notify]);

  // Unsaved-project browser unload protection
  useEffect(() => {
    if (typeof window === "undefined") return;
    const hasUnsaved = tree.members.length > 0 && ui.isDirty;
    if (!hasUnsaved) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [tree.members.length, ui.isDirty]);

  const handleSaveProject = useCallback(() => {
    const blob = serializeFamilyTreeProjectToBlob(tree, settings);
    triggerBlobDownload(blob, "Family-Genealogy.project.json");
    markProjectSaved();
    notify({
      type: "success",
      title: "Project Backup Downloaded",
      message:
        "Saved as unencrypted Family-Genealogy.project.json. This file contains your personal family data.",
      duration: 5000,
    });
  }, [tree, settings, markProjectSaved, notify]);

  const showBackupReminder = useCallback(() => {
    const reminderId = "ftm-backup-reminder";
    notify({
      id: reminderId,
      type: "info",
      title: "All set! Keep a copy before you go.",
      message:
        "Your family tree stays on your device, and we don't save your project. PDF/PNG files do not store editable project data.",
      duration: 0,
      actions: [
        {
          label: "Save Project",
          variant: "primary",
          onClick: () => {
            handleSaveProject();
            removeNotification(reminderId);
          },
        },
        {
          label: "Dismiss",
          variant: "secondary",
          onClick: () => removeNotification(reminderId),
        },
      ],
    });
  }, [handleSaveProject, notify, removeNotification]);

  const handleOpenProjectFile = async (file: File) => {
    const res = await importFamilyTreeProjectFile(file);
    if (!res.ok || !res.tree || !res.settings) {
      notify({
        type: "error",
        title: "Cannot Open Project",
        message: res.error || "Invalid Family Tree Maker project file.",
      });
      return;
    }

    if (tree.members.length > 0 && ui.isDirty) {
      setPendingImport({ tree: res.tree, settings: res.settings });
      return;
    }

    loadProject(res.tree, res.settings);
    notify({
      type: "success",
      title: "Project Loaded",
      message: `Restored ${res.tree.members.length} family member(s) into memory.`,
      duration: 3500,
    });
  };

  const handlePrint = async () => {
    if (isPrinting) return;
    const validation = validateForFamilyTreeExport(tree, settings, printableDoc);
    if (!validation.canExport) {
      notify({
        type: "error",
        title: "Cannot Print",
        message: validation.errors[0] || "Document validation failed.",
      });
      return;
    }
    setIsPrinting(true);
    try {
      const res = await printFamilyTreeDocument(printableDoc, settings);
      if (!res.ok) {
        notify({
          type: "error",
          title: "Print Failed",
          message: res.error || "Unable to open print dialog.",
        });
      } else {
        notify({
          type: "info",
          title: "Print Dialog Opened",
          message: FAMILY_TREE_PRINT_NOTE,
          duration: 5000,
        });
      }
    } finally {
      setIsPrinting(false);
    }
  };

  const selectedMember = useMemo(
    () => tree.members.find((m) => m.id === ui.selectedMemberId) ?? null,
    [tree.members, ui.selectedMemberId]
  );

  const entryAnchorMember = useMemo(
    () =>
      tree.members.find(
        (m) => m.id === (entryAnchorMemberId ?? ui.selectedMemberId)
      ) ?? null,
    [tree.members, entryAnchorMemberId, ui.selectedMemberId]
  );

  const editingMember = useMemo(
    () => tree.members.find((m) => m.id === editingMemberId) ?? null,
    [tree.members, editingMemberId]
  );

  const deletingMember = useMemo(
    () => tree.members.find((m) => m.id === deletingMemberId) ?? null,
    [tree.members, deletingMemberId]
  );

  const handleAddRelatedMember = (
    params: AddRelatedMemberParams
  ): MemberId | null => {
    const check = addRelatedMemberOperation(present, params);
    if (!check.ok || !check.createdMemberId) {
      notify({
        type: "error",
        title: "Cannot Add Member",
        message: check.error || "Invalid relationship operation.",
      });
      return null;
    }
    addRelatedMember(params);
    if (pendingSlotConversion) {
      updateMemberOverride(check.createdMemberId, {
        xPt: pendingSlotConversion.xPt,
        yPt: pendingSlotConversion.yPt,
        pageNumber: pendingSlotConversion.pageNumber,
      });
      if (settings.planning?.slotOverrides?.[pendingSlotConversion.slotId]) {
        const nextOverrides = { ...settings.planning.slotOverrides };
        delete nextOverrides[pendingSlotConversion.slotId];
        updateDocumentSettings({
          planning: {
            ...settings.planning,
            slotOverrides: nextOverrides,
          },
        });
      }
      setPendingSlotConversion(null);
    }
    notify({
      type: "success",
      title: "Member Added",
      message: `"${params.member.fullName.trim()}" added to the family tree.`,
      duration: 2800,
    });
    return check.createdMemberId;
  };

  const handleConnectExisting = (
    params: ConnectExistingMembersParams
  ): boolean => {
    const check = connectExistingMembersOperation(present, params);
    if (!check.ok) {
      notify({
        type: "error",
        title: "Cannot Connect Members",
        message: check.error || "Invalid relationship connection.",
      });
      return false;
    }
    connectExistingMembers(params);
    notify({
      type: "success",
      title: "Relationship Added",
      message: "Existing family members connected.",
      duration: 2800,
    });
    return true;
  };

  const handleUpdateMember = (
    memberId: MemberId,
    updates: MemberInputFields
  ): boolean => {
    const check = updateMemberOperation(present, memberId, updates);
    if (!check.ok) {
      notify({
        type: "error",
        title: "Cannot Update Member",
        message: check.error || "Invalid member details.",
      });
      return false;
    }
    updateMember(memberId, updates);
    notify({
      type: "success",
      title: "Member Updated",
      message: `"${updates.fullName.trim()}" saved.`,
      duration: 2500,
    });
    return true;
  };

  const handleConfirmDelete = (
    memberId: MemberId,
    replacementRootId?: MemberId | null
  ) => {
    const check = removeMemberOperation(present, memberId, replacementRootId);
    if (!check.ok) {
      notify({
        type: "error",
        title: "Cannot Remove Member",
        message: check.error || "Unable to remove member.",
      });
      return;
    }
    removeMember(memberId, replacementRootId);
    setDeletingMemberId(null);
    if (editingMemberId === memberId) {
      setEditingMemberId(null);
      setIsEntryModalOpen(false);
    }
    notify({
      type: "info",
      title: "Member Deleted",
      message:
        "Member and direct links removed. Remaining branches preserved (Undo available).",
      duration: 3500,
    });
  };

  const handleApplySuggestion = (
    type: "landscape" | "larger-paper" | "compact-mode" | "enable-multipage"
  ) => {
    if (type === "landscape") {
      updateDocumentSettings({
        page: { ...settings.page, orientation: "landscape" },
      });
    } else if (type === "larger-paper") {
      updateDocumentSettings({
        page: { ...settings.page, paperSize: "A3" },
      });
    } else if (type === "compact-mode") {
      updateDocumentSettings({
        templateId: "compact-hierarchy",
        display: { ...settings.display, layoutDensity: "compact" },
      });
    } else if (type === "enable-multipage") {
      updateDocumentSettings({
        page: { ...settings.page, multipageEnabled: true },
      });
    }
  };

  const handleLanguageChange = (nextLang: LanguageId) => {
    updateDocumentSettings({
      language: nextLang,
      typography: {
        ...settings.typography,
        fontFamily: getDocumentFontFamilyForLanguage(nextLang),
      },
    });
  };

  return (
    <TransliterationProvider
      typingLanguage={typingLanguage}
      onChangeTypingLanguage={setTypingLanguage}
    >
      <div className="flex-1 flex flex-col min-h-0 space-y-3">
        <NotificationBanner
          notifications={notifications}
          onDismiss={removeNotification}
        />

        <WorkspaceToolbar
          memberCount={tree.members.length}
          language={settings.language}
          canUndo={canUndo}
          canRedo={canRedo}
          isPrinting={isPrinting}
          onUndo={undo}
          onRedo={redo}
          onLanguageChange={handleLanguageChange}
          onOpenExport={(fmt) => setExportDialogFormat(fmt)}
          onPrint={handlePrint}
          onSaveProject={handleSaveProject}
          onOpenProjectFile={handleOpenProjectFile}
          onRequestReset={() => setIsResetModalOpen(true)}
        />

        <LanguageInputToolbar />

      {tree.members.length === 0 ? (
        <div className="py-4 space-y-5">
          <SmartPlanningCard
            settings={settings}
            onUpdateSettings={updateDocumentSettings}
          />
          <InitialSetupCard
            language={settings.language}
            onCreate={(input) => {
              createInitialMember(input);
              notify({
                type: "success",
                title: "Family Tree Created",
                message: `"${input.fullName}" set as the starting ancestor.`,
                duration: 3000,
              });
            }}
          />
          <PrivacyNotice />
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Tab Bar (< lg) */}
          <div
            role="tablist"
            aria-label="Workspace Sections"
            className="lg:hidden grid grid-cols-3 gap-1 rounded-xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-1 shrink-0"
          >
            {(
              [
                { id: "members", label: "Members", icon: Users },
                { id: "preview", label: "Preview", icon: Eye },
                { id: "settings", label: "Settings", icon: Sliders },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = mobileTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileTab(tab.id)}
                  className={cn(
                    "flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors",
                    active
                      ? "bg-blue-600 text-white shadow-sm"
                      : "text-surface-600 dark:text-surface-300 hover:bg-surface-100 dark:hover:bg-surface-800"
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* 3-Panel Independent-Scroll Desktop Workspace / Tabbed Mobile Workspace */}
          <div
            ref={workspaceRef}
            style={
              {
                "--ftm-left-w": `${leftSidebarWidth}px`,
                "--ftm-right-w": `${rightSidebarWidth}px`,
              } as React.CSSProperties
            }
            className={cn(
              "flex-1 min-h-0 flex flex-col lg:flex-row lg:items-stretch gap-3 lg:gap-0 lg:flex-none lg:h-[clamp(560px,calc(100dvh-10.5rem),980px)] lg:max-h-[clamp(560px,calc(100dvh-10.5rem),980px)] lg:overflow-hidden",
              isResizingSidebar && "select-none"
            )}
          >
            {/* Left Panel — Family Members */}
            <div
              className={cn(
                "min-h-0 h-[70vh] lg:h-full lg:shrink-0",
                mobileTab === "members" ? "block" : "hidden",
                leftCollapsed || isFullscreen
                  ? "lg:hidden"
                  : "lg:block lg:w-[var(--ftm-left-w)]"
              )}
            >
              <MemberListPanel
                tree={tree}
                selectedMemberId={ui.selectedMemberId}
                language={settings.language}
                onSelectMember={(id) => selectMember(id)}
                onOpenAddForm={() => {
                  setEditingMemberId(null);
                  setEntryAnchorMemberId(ui.selectedMemberId);
                  setIsEntryModalOpen(true);
                }}
                onAddRelated={(id) => {
                  selectMember(id);
                  setEntryAnchorMemberId(id);
                  setEditingMemberId(null);
                  setIsEntryModalOpen(true);
                }}
                onEditMember={(id) => {
                  selectMember(id);
                  setEditingMemberId(id);
                  setIsEntryModalOpen(true);
                }}
                onDeleteMember={(id) => setDeletingMemberId(id)}
                onChangeRoot={(id) => setRootMember(id)}
                onCollapsePanel={() => setLeftCollapsed(true)}
              />
            </div>

            {/* Left Resize Handle (Desktop Only) */}
            {!leftCollapsed && !isFullscreen && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Family Members panel"
                tabIndex={0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startSidebarResize("left", e.clientX);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    nudgeSidebarWidth("left", e.shiftKey ? -20 : -10);
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    nudgeSidebarWidth("left", e.shiftKey ? 20 : 10);
                  }
                }}
                className="hidden lg:flex w-2 shrink-0 items-center justify-center cursor-col-resize group focus:outline-none"
                title="Drag to resize Family Members panel"
              >
                <div className="w-0.5 h-12 rounded-full bg-surface-200 dark:bg-surface-700 group-hover:bg-violet-500 group-focus:bg-violet-500 transition-colors" />
              </div>
            )}

            {/* Center Panel — Live Document Preview */}
            <div
              className={cn(
                "min-h-0 min-w-0 flex-1 h-[70vh] lg:h-full",
                mobileTab === "preview" ? "block" : "hidden lg:block",
                isFullscreen &&
                  "lg:fixed lg:inset-0 lg:z-50 lg:h-screen lg:bg-surface-100 dark:lg:bg-surface-950 lg:p-3"
              )}
            >
              <PreviewErrorBoundary>
                <GenealogyPreviewPanel
                  tree={tree}
                  document={composedDoc}
                  settings={settings}
                  selectedMemberId={ui.selectedMemberId}
                  selectedTextObjectId={ui.selectedTextObjectId}
                  leftCollapsed={leftCollapsed}
                  rightCollapsed={rightCollapsed}
                  onToggleLeftCollapsed={() => setLeftCollapsed((c) => !c)}
                  onToggleRightCollapsed={() => setRightCollapsed((c) => !c)}
                  isFullscreen={isFullscreen}
                  onToggleFullscreen={() => setIsFullscreen((f) => !f)}
                  onSelectMember={(id) => selectMember(id)}
                  onSelectTextObject={(id) => {
                    selectTextObject(id);
                    if (id) setRightPanelTab("object");
                  }}
                  onEditMemberDetails={(id) => {
                    selectMember(id);
                    setEditingMemberId(id);
                    setIsEntryModalOpen(true);
                  }}
                  onUpdateMemberOverride={updateMemberOverride}
                  onResetMemberPosition={resetMemberPosition}
                  onAddTextObject={(pageNum) => {
                    addTextObject({
                      id: `txt_${Date.now().toString(36)}`,
                      pageNumber: pageNum,
                      xPt: composedDoc.layout.availableAreaPt.x + 12,
                      yPt: composedDoc.layout.availableAreaPt.y + 12,
                      widthPt: 150,
                      heightPt: 36,
                      text: "Administrative Note",
                      fontSizePt: 10,
                      showBorder: true,
                    });
                    setRightPanelTab("object");
                  }}
                  onUpdateTextObject={updateTextObject}
                  onToggleManualMode={() =>
                    updateDocumentSettings({
                      layoutMode:
                        settings.layoutMode === "manual-positioning"
                          ? "smart-auto"
                          : "manual-positioning",
                    })
                  }
                  onOptimizeLayout={() => {
                    updateDocumentSettings({ layoutMode: "smart-auto" });
                    notify({
                      type: "info",
                      title: "Layout Optimized",
                      message:
                        "Recalculated automatic positions while preserving locked boxes.",
                      duration: 2500,
                    });
                  }}
                  onInvalidPlacement={(reason) =>
                    notify({
                      type: "warning",
                      title: "Placement Restored",
                      message: reason,
                      duration: 3000,
                    })
                  }
                  onPageChange={setActivePreviewPage}
                  previewMode={previewMode}
                  onPreviewModeChange={setPreviewMode}
                  onUpdatePlanningSlotOverride={(slotId, patch) => {
                    if (!settings.planning) return;
                    updateDocumentSettings({
                      planning: {
                        ...settings.planning,
                        slotOverrides: {
                          ...(settings.planning.slotOverrides ?? {}),
                          [slotId]: patch,
                        },
                      },
                    });
                  }}
                  onSelectPlanningSlot={(slot) => {
                    if (slot) {
                      setPendingSlotConversion({
                        slotId: slot.slotId,
                        xPt: slot.x,
                        yPt: slot.y,
                        pageNumber: slot.pageNumber,
                      });
                    }
                    setEditingMemberId(null);
                    setEntryAnchorMemberId(ui.selectedMemberId);
                    setIsEntryModalOpen(true);
                  }}
                  onApplySuggestion={handleApplySuggestion}
                />
              </PreviewErrorBoundary>
            </div>

            {/* Right Resize Handle (Desktop Only) */}
            {!rightCollapsed && !isFullscreen && (
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Properties panel"
                tabIndex={0}
                onPointerDown={(e) => {
                  e.preventDefault();
                  startSidebarResize("right", e.clientX);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowLeft") {
                    e.preventDefault();
                    nudgeSidebarWidth("right", e.shiftKey ? 20 : 10);
                  } else if (e.key === "ArrowRight") {
                    e.preventDefault();
                    nudgeSidebarWidth("right", e.shiftKey ? -20 : -10);
                  }
                }}
                className="hidden lg:flex w-2 shrink-0 items-center justify-center cursor-col-resize group focus:outline-none"
                title="Drag to resize Properties panel"
              >
                <div className="w-0.5 h-12 rounded-full bg-surface-200 dark:bg-surface-700 group-hover:bg-violet-500 group-focus:bg-violet-500 transition-colors" />
              </div>
            )}

            {/* Right Panel — Document Settings */}
            <div
              className={cn(
                "min-h-0 h-[70vh] lg:h-full lg:shrink-0",
                mobileTab === "settings" ? "block" : "hidden",
                rightCollapsed || isFullscreen
                  ? "lg:hidden"
                  : "lg:block lg:w-[var(--ftm-right-w)]"
              )}
            >
              <DocumentSettingsPanel
                settings={settings}
                members={tree.members}
                layoutNodes={composedDoc.layout.nodes}
                selectedMemberId={ui.selectedMemberId}
                selectedTextObjectId={ui.selectedTextObjectId}
                activeTab={rightPanelTab}
                onTabChange={setRightPanelTab}
                onSelectMember={(id) => selectMember(id)}
                onSelectTextObject={(id) => selectTextObject(id)}
                onEditMemberDetails={(id) => {
                  selectMember(id);
                  setEditingMemberId(id);
                  setIsEntryModalOpen(true);
                }}
                onUpdateMemberOverride={updateMemberOverride}
                onResetMemberPosition={resetMemberPosition}
                onResetMemberAppearance={resetMemberAppearance}
                onResetAllPositions={resetAllPositions}
                onClearAllCustomizations={clearAllCustomizations}
                onUpdateTextObject={updateTextObject}
                onDeleteTextObject={deleteTextObject}
                onUpdateSettings={updateDocumentSettings}
                onCollapsePanel={() => setRightCollapsed(true)}
              />
            </div>
          </div>

          <PrivacyNotice />
        </>
      )}

      {/* Floating Add Relative Window (desktop) / Responsive Modal (mobile) */}
      {isEntryModalOpen && !editingMember && (
        <FloatingMemberEntryWindow
          isOpen={isEntryModalOpen && !editingMember}
          title={
            entryAnchorMember
              ? `Add Relative to ${entryAnchorMember.fullName}`
              : "Add Family Member"
          }
          onClose={() => {
            setIsEntryModalOpen(false);
            setEntryAnchorMemberId(null);
          }}
        >
          <MemberEntryPanel
            tree={tree}
            anchorMember={entryAnchorMember}
            editingMember={null}
            language={settings.language}
            onAddRelatedMember={handleAddRelatedMember}
            onConnectExistingMembers={handleConnectExisting}
            onUpdateMember={handleUpdateMember}
            onCancelEdit={() => {
              setIsEntryModalOpen(false);
              setEntryAnchorMemberId(null);
            }}
            onSelectMember={(id) => {
              selectMember(id);
              setEntryAnchorMemberId(id);
            }}
          />
        </FloatingMemberEntryWindow>
      )}

      {/* Edit Member Modal */}
      {isEntryModalOpen && editingMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Family Member"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 sm:p-4"
        >
          <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">
            <button
              type="button"
              onClick={() => {
                setIsEntryModalOpen(false);
                setEditingMemberId(null);
              }}
              aria-label="Close member form"
              className="absolute right-4 top-4 z-10 p-1.5 rounded-lg text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 bg-white/80 dark:bg-surface-900/80"
            >
              <X className="w-4 h-4" />
            </button>
            <MemberEntryPanel
              tree={tree}
              anchorMember={selectedMember}
              editingMember={editingMember}
              language={settings.language}
              onAddRelatedMember={handleAddRelatedMember}
              onConnectExistingMembers={handleConnectExisting}
              onUpdateMember={handleUpdateMember}
              onCancelEdit={() => {
                setIsEntryModalOpen(false);
                setEditingMemberId(null);
              }}
              onSelectMember={(id) => selectMember(id)}
            />
          </div>
        </div>
      )}

      <SafeDeleteModal
        tree={tree}
        member={deletingMember}
        language={settings.language}
        onCancel={() => setDeletingMemberId(null)}
        onConfirmDelete={handleConfirmDelete}
      />

      <ResetConfirmModal
        isOpen={isResetModalOpen}
        memberCount={tree.members.length}
        onCancel={() => setIsResetModalOpen(false)}
        onConfirmReset={() => {
          setIsResetModalOpen(false);
          setEditingMemberId(null);
          setDeletingMemberId(null);
          setIsEntryModalOpen(false);
          resetProject();
          notify({
            type: "info",
            title: "Project Reset",
            message: "All family members and settings cleared.",
            duration: 2500,
          });
        }}
      />

      {exportDialogFormat && (
        <ExportDialog
          isOpen={Boolean(exportDialogFormat)}
          initialFormat={exportDialogFormat}
          tree={tree}
          settings={settings}
          document={printableDoc}
          currentPage={activePreviewPage}
          onClose={() => setExportDialogFormat(null)}
          onExportInitiated={(_fmt, fileName) => {
            notify({
              type: "success",
              title: "Download Initiated",
              message: `Started browser download for "${fileName}".`,
              duration: 3000,
            });
            showBackupReminder();
          }}
          onExportError={(msg) => {
            notify({
              type: "error",
              title: "Export Failed",
              message: msg,
            });
          }}
        />
      )}

      {pendingImport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 p-6 shadow-xl space-y-4">
            <h3
              id="import-confirm-title"
              className="text-base font-bold text-surface-900 dark:text-surface-100"
            >
              Replace Unsaved Project?
            </h3>
            <p className="text-xs text-surface-600 dark:text-surface-300">
              You have unsaved changes in the current workspace. Opening this
              project file ({pendingImport.tree.members.length} member(s)) will
              replace your current in-memory tree.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setPendingImport(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                onClick={() => {
                  const imported = pendingImport;
                  setPendingImport(null);
                  loadProject(imported.tree, imported.settings);
                  notify({
                    type: "success",
                    title: "Project Loaded",
                    message: `Restored ${imported.tree.members.length} family member(s).`,
                    duration: 3500,
                  });
                }}
              >
                Replace & Open
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
    </TransliterationProvider>
  );
};
