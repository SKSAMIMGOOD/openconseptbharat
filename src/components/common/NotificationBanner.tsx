"use client";

import React from "react";
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { NotificationItem } from "@/hooks/useNotification";
import { cn } from "@/lib/utils/cn";

export interface NotificationBannerProps {
  notifications: NotificationItem[];
  onDismiss: (id: string) => void;
}

export const NotificationBanner: React.FC<NotificationBannerProps> = ({
  notifications,
  onDismiss,
}) => {
  if (notifications.length === 0) return null;

  return (
    <div className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 right-4 sm:left-auto sm:right-4 z-[60] flex flex-col gap-2 sm:max-w-md sm:w-full pointer-events-none">
      {notifications.map((item) => {
        const icons = {
          success: <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />,
          warning: <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />,
          error: <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />,
          info: <Info className="w-5 h-5 text-brand-600 dark:text-brand-400 shrink-0" />,
        };

        const bgStyles = {
          success:
            "bg-emerald-50/95 dark:bg-emerald-950/95 border-emerald-200 dark:border-emerald-800 text-emerald-950 dark:text-emerald-100",
          warning:
            "bg-amber-50/95 dark:bg-amber-950/95 border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100",
          error:
            "bg-rose-50/95 dark:bg-rose-950/95 border-rose-200 dark:border-rose-800 text-rose-950 dark:text-rose-100",
          info:
            "bg-brand-50/95 dark:bg-surface-900/95 border-brand-200 dark:border-surface-700 text-brand-950 dark:text-surface-100",
        };

        const actionStyles = {
          primary: "bg-indigo-600 hover:bg-indigo-500 text-white",
          success: "bg-emerald-600 hover:bg-emerald-500 text-white",
          secondary:
            "bg-white dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 text-surface-800 dark:text-surface-200 border border-surface-300 dark:border-surface-700",
        };

        return (
          <div
            key={item.id}
            role="alert"
            className={cn(
              "pointer-events-auto flex items-start gap-3 p-3.5 sm:p-4 rounded-xl border shadow-lg backdrop-blur-md transition-all duration-200 animate-in fade-in slide-in-from-bottom-2",
              bgStyles[item.type]
            )}
          >
            {item.icon ?? icons[item.type]}
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold leading-snug">{item.title}</h4>
              {item.message && (
                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{item.message}</p>
              )}
              {item.supportingText && (
                <p className="text-[11px] opacity-75 mt-1 leading-snug">
                  {item.supportingText}
                </p>
              )}
              {item.actions && item.actions.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-2.5">
                  {item.actions.map((action) => (
                    <button
                      key={action.label}
                      type="button"
                      onClick={action.onClick}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                        actionStyles[action.variant || "secondary"]
                      )}
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              className="opacity-60 hover:opacity-100 p-1 rounded-md transition-opacity shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
