/**
 * Centralized Google AdSense Auto Ads configuration and environment guards.
 *
 * - Publisher ID: ca-pub-2740328845849595
 * - Kill switch: Set NEXT_PUBLIC_ADSENSE_ENABLED=false (or ADSENSE_ENABLED=false)
 *   in Vercel environment variables to immediately disable AdSense across all routes.
 * - Environment protection: Automatically disabled in local development
 *   (NODE_ENV !== "production") and Vercel preview/development deployments
 *   (VERCEL_ENV === "preview" | "development"), while remaining active in
 *   production builds for Google crawler verification and live Auto Ads.
 */

export const ADSENSE_PUBLISHER_ID = "ca-pub-2740328845849595" as const;

export const ADSENSE_SCRIPT_SRC =
  `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_PUBLISHER_ID}` as const;

function isDisabledFlag(value: string | undefined): boolean {
  if (!value) return false;
  const normalized = value.trim().toLowerCase();
  return normalized === "false" || normalized === "0" || normalized === "off";
}

export function isAdSenseEnabled(): boolean {
  // Centralized environment-based kill switch
  if (
    isDisabledFlag(process.env.NEXT_PUBLIC_ADSENSE_ENABLED) ||
    isDisabledFlag(process.env.ADSENSE_ENABLED)
  ) {
    return false;
  }

  // Prevent advertising from loading on local development (`next dev`)
  if (process.env.NODE_ENV !== "production") {
    return false;
  }

  // Prevent advertising from loading on Vercel preview or development deployments
  const vercelEnv = process.env.VERCEL_ENV;
  if (vercelEnv === "preview" || vercelEnv === "development") {
    return false;
  }

  // Prevent advertising from loading on Cloudflare preview or development deployments
  const deployEnv = process.env.NEXT_PUBLIC_DEPLOY_ENV || process.env.CF_DEPLOY_ENV;
  if (deployEnv === "preview" || deployEnv === "development") {
    return false;
  }

  return true;
}
