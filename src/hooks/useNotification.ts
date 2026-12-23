"use client";

import type React from "react";
import { useCallback, useState } from "react";

export type NotificationType = "info" | "success" | "warning" | "error";

export interface NotificationAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "success" | "secondary";
}

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message?: string;
  supportingText?: string;
  icon?: React.ReactNode;
  actions?: NotificationAction[];
  duration?: number;
}

export function useNotification() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (item: Omit<NotificationItem, "id"> & { id?: string }) => {
      const id = item.id || Math.random().toString(36).substring(2, 9);
      const newNotification: NotificationItem = { ...item, id };

      setNotifications((prev) => {
        const filtered = prev.filter((n) => n.id !== id);
        return [...filtered, newNotification];
      });

      if (item.duration !== 0) {
        const timeout = item.duration ?? 5000;
        setTimeout(() => {
          removeNotification(id);
        }, timeout);
      }

      return id;
    },
    [removeNotification]
  );

  return {
    notifications,
    notify,
    removeNotification,
  };
}
