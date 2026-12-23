/**
 * Device & Platform Detection Utilities
 * Classifies mobile/tablet devices vs desktop/laptop devices without relying
 * solely on viewport width (since desktop windows can be resized narrow).
 */

export interface DevicePlatformInfo {
  isMobileDevice: boolean;
  isUncertain: boolean;
  hasMediaDevices: boolean;
  isSecureContext: boolean;
}

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    mobile?: boolean;
    platform?: string;
  };
}

const MOBILE_UA_REGEX =
  /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i;

/**
 * Detects whether the current browser is running on a mobile/tablet device
 * (which should use native `<input capture="environment">`) vs a desktop/laptop
 * (which should use `navigator.mediaDevices.getUserMedia` live camera modal).
 */
export function detectDevicePlatform(): DevicePlatformInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      isMobileDevice: false,
      isUncertain: true,
      hasMediaDevices: false,
      isSecureContext: false,
    };
  }

  const nav = navigator as NavigatorWithUAData;
  const ua = nav.userAgent || "";
  const hasMediaDevices = Boolean(
    typeof navigator.mediaDevices?.getUserMedia === "function"
  );
  const isSecureContext = Boolean(window.isSecureContext);

  // 1. Modern User-Agent Client Hints (Chromium)
  if (typeof nav.userAgentData?.mobile === "boolean") {
    const isCoarse = Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
    const isNoHover = Boolean(window.matchMedia?.("(hover: none)")?.matches);
    return {
      isMobileDevice: nav.userAgentData.mobile,
      isUncertain: !nav.userAgentData.mobile && isCoarse && isNoHover,
      hasMediaDevices,
      isSecureContext,
    };
  }

  // 2. Classic Mobile/Tablet User-Agent & iPadOS desktop-mode detection
  const isIpadOS =
    nav.platform === "MacIntel" && typeof nav.maxTouchPoints === "number" && nav.maxTouchPoints > 1;
  if (MOBILE_UA_REGEX.test(ua) || isIpadOS) {
    return {
      isMobileDevice: true,
      isUncertain: false,
      hasMediaDevices,
      isSecureContext,
    };
  }

  // 3. Pointer / hover heuristic for touch-only tablets vs touch-enabled laptops
  const isCoarse = Boolean(window.matchMedia?.("(pointer: coarse)")?.matches);
  const isNoHover = Boolean(window.matchMedia?.("(hover: none)")?.matches);
  const hasTouch = typeof nav.maxTouchPoints === "number" && nav.maxTouchPoints > 0;

  if (isCoarse && isNoHover && hasTouch) {
    return {
      isMobileDevice: true,
      isUncertain: true,
      hasMediaDevices,
      isSecureContext,
    };
  }

  // Desktop / laptop (including narrow windows or touch-screen laptops with fine pointer/hover)
  return {
    isMobileDevice: false,
    isUncertain: isCoarse && hasTouch,
    hasMediaDevices,
    isSecureContext,
  };
}
