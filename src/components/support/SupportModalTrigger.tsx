"use client";

import React from "react";
import { Heart } from "lucide-react";

/**
 * Unobtrusive, user-initiated trigger to open the WelcomeSupportPopup modal
 * without interrupting initial page load.
 */
export const SupportModalTrigger: React.FC = () => {
  const handleOpen = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("bus:open-support-popup"));
    }
  };

  return (
    <button
      type="button"
      onClick={handleOpen}
      data-testid="footer-support-modal-trigger"
      className="inline-flex items-center gap-1 hover:text-rose-600 dark:hover:text-rose-400 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded"
      title="Support Print Ready Designs"
    >
      <Heart className="w-3 h-3 text-rose-500" />
      <span>Support Us</span>
    </button>
  );
};
