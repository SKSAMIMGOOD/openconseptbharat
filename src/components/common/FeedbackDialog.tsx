"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  MessageSquare,
  X,
  Copy,
  Check,
  Mail,
  ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { NotificationItem } from "@/hooks/useNotification";
import {
  FEEDBACK_EMAIL,
  FEEDBACK_DIALOG_CONTENT,
  getGmailComposeUrl,
  getMailtoUrl,
} from "@/constants/feedback";

export interface FeedbackDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onNotify?: (item: Omit<NotificationItem, "id"> & { id?: string }) => void;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const FeedbackDialog: React.FC<FeedbackDialogProps> = ({
  isOpen,
  onClose,
  onNotify,
}) => {
  const [animateIn, setAnimateIn] = useState(false);
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const copyResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const gmailUrl = getGmailComposeUrl();
  const mailtoUrl = getMailtoUrl();

  // Handle open/close animation, initial focus, and focus restoration
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      const raf = requestAnimationFrame(() => {
        setAnimateIn(true);
        closeButtonRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setAnimateIn(false);
      setCopied(false);
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === "function") {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    }
  }, [isOpen]);

  // Clear copy reset timer on unmount
  useEffect(() => {
    return () => {
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current);
      }
    };
  }, []);

  // Escape-to-close and Tab focus trapping
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusableElements = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);

        if (focusableElements.length === 0) return;

        const firstEl = focusableElements[0];
        const lastEl = focusableElements[focusableElements.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === firstEl ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            lastEl.focus();
          }
        } else {
          if (
            document.activeElement === lastEl ||
            !dialogRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            firstEl.focus();
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  const handleCopyEmail = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== "function"
    ) {
      emailInputRef.current?.focus();
      emailInputRef.current?.select();
      onNotify?.({
        id: "feedback-copy-status",
        type: "warning",
        title: FEEDBACK_DIALOG_CONTENT.copyFailureToast,
        duration: 5000,
      });
      return;
    }

    try {
      await navigator.clipboard.writeText(FEEDBACK_EMAIL);
      setCopied(true);
      if (copyResetTimerRef.current) {
        clearTimeout(copyResetTimerRef.current);
      }
      copyResetTimerRef.current = setTimeout(() => {
        setCopied(false);
      }, 2500);

      onNotify?.({
        id: "feedback-copy-status",
        type: "success",
        title: FEEDBACK_DIALOG_CONTENT.copySuccessToast,
        duration: 4500,
      });
    } catch {
      setCopied(false);
      emailInputRef.current?.focus();
      emailInputRef.current?.select();
      onNotify?.({
        id: "feedback-copy-status",
        type: "warning",
        title: FEEDBACK_DIALOG_CONTENT.copyFailureToast,
        duration: 5000,
      });
    }
  }, [onNotify]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-dialog-title"
      aria-describedby="feedback-dialog-description"
      data-testid="feedback-dialog"
      onClick={handleBackdropClick}
      className={cn(
        "fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-surface-950/60 backdrop-blur-sm transition-opacity duration-200 no-print",
        animateIn ? "opacity-100" : "opacity-0"
      )}
    >
      <div
        ref={dialogRef}
        className={cn(
          "relative w-full max-w-md max-h-[92vh] overflow-y-auto overflow-x-hidden bg-white dark:bg-surface-900 rounded-3xl border border-surface-200 dark:border-surface-800 shadow-2xl p-6 sm:p-7 transition-all duration-200 transform",
          animateIn
            ? "opacity-100 scale-100 translate-y-0"
            : "opacity-0 scale-95 translate-y-4"
        )}
      >
        {/* Top gradient accent bar */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-500"
        />

        {/* Top-right Close (X) button */}
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          data-testid="feedback-dialog-close-x"
          aria-label="Close feedback dialog"
          className="absolute top-4 right-4 p-2 rounded-xl text-surface-400 hover:text-surface-700 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon Badge */}
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-50 via-indigo-50 to-teal-50 dark:from-purple-950/50 dark:via-indigo-950/50 dark:to-teal-950/50 border border-indigo-200/80 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto mb-4 shadow-sm">
          <MessageSquare className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
        </div>

        {/* Title & Description */}
        <div className="text-center">
          <h2
            id="feedback-dialog-title"
            className="text-xl sm:text-2xl font-bold text-surface-900 dark:text-surface-100 tracking-tight"
          >
            {FEEDBACK_DIALOG_CONTENT.title}
          </h2>
          <p
            id="feedback-dialog-description"
            className="mt-2 text-xs sm:text-sm text-surface-600 dark:text-surface-300 leading-relaxed"
          >
            {FEEDBACK_DIALOG_CONTENT.description}
          </p>
        </div>

        {/* Selectable Email Address Field + Copy Button */}
        <div className="mt-5">
          <label
            htmlFor="feedback-email-input"
            className="block text-[11px] font-semibold uppercase tracking-wider text-surface-500 dark:text-surface-400 mb-1.5"
          >
            Contact Email
          </label>
          <div className="flex items-stretch gap-2 min-w-0">
            <input
              ref={emailInputRef}
              id="feedback-email-input"
              type="text"
              readOnly
              value={FEEDBACK_EMAIL}
              onClick={(e) => e.currentTarget.select()}
              aria-label="Feedback email address"
              data-testid="feedback-email-input"
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-surface-50 dark:bg-surface-800/90 border border-surface-200 dark:border-surface-700 text-xs sm:text-sm font-mono font-medium text-surface-800 dark:text-surface-100 select-all focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
            <button
              type="button"
              onClick={handleCopyEmail}
              data-testid="feedback-copy-button"
              aria-label="Copy email address"
              className={cn(
                "shrink-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500",
                copied
                  ? "bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 border-teal-300 dark:border-teal-700"
                  : "bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-200 border-surface-200 dark:border-surface-700 hover:bg-surface-200 dark:hover:bg-surface-700"
              )}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Email Actions */}
        <div className="mt-5 flex flex-col gap-2.5">
          <a
            href={gmailUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="feedback-open-gmail-button"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-600 hover:from-purple-700 hover:via-indigo-700 hover:to-teal-700 shadow-sm hover:shadow transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            <span>Open in Gmail</span>
          </a>

          <a
            href={mailtoUrl}
            data-testid="feedback-open-mail-app-button"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-surface-800 dark:text-surface-100 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 border border-surface-200 dark:border-surface-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <Mail className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>Open Email App</span>
          </a>

          <button
            type="button"
            onClick={onClose}
            data-testid="feedback-dialog-close-button"
            className="w-full inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-surface-600 dark:text-surface-300 hover:text-surface-900 dark:hover:text-surface-100 hover:bg-surface-100 dark:hover:bg-surface-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-surface-400"
          >
            Close
          </button>
        </div>

        {/* Footer */}
        <p className="mt-5 pt-4 border-t border-surface-200/80 dark:border-surface-800 text-center text-xs text-surface-500 dark:text-surface-400 leading-relaxed">
          {FEEDBACK_DIALOG_CONTENT.footer}
        </p>
      </div>
    </div>
  );
};
