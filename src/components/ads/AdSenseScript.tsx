import { ADSENSE_SCRIPT_SRC, isAdSenseEnabled } from "@/lib/ads/adsense";

/**
 * Server Component that renders the Google AdSense Auto Ads verification
 * and loader script directly in the document <head> in production.
 */
export function AdSenseScript() {
  if (!isAdSenseEnabled()) {
    return null;
  }

  return (
    <script
      async
      src={ADSENSE_SCRIPT_SRC}
      crossOrigin="anonymous"
    />
  );
}
