import { spawnSync } from "child_process";
import fs from "fs";
import path from "path";

const args = process.argv.slice(2);
const envArg = args.find((a) => a.startsWith("--env="));
const targetEnv = envArg ? envArg.split("=")[1] : "preview";

if (targetEnv !== "preview" && targetEnv !== "production") {
  console.error(`[cf-build] Invalid --env value "${targetEnv}". Expected "preview" or "production".`);
  process.exit(1);
}

const isPreview = targetEnv === "preview";
const rootDir = process.cwd();
const outDir = path.join(rootDir, "out");
const testEngineDir = path.join(rootDir, "src", "app", "test-engine");
const testEngineStashDir = path.join(rootDir, ".cf-test-engine-stash");

const env = {
  ...process.env,
  DEPLOY_TARGET: "cloudflare",
  CF_DEPLOY_ENV: targetEnv,
  NEXT_PUBLIC_DEPLOY_ENV: targetEnv,
  ...(isPreview ? { NEXT_PUBLIC_ADSENSE_ENABLED: "false" } : {}),
};

// Remove any stale export output before starting a new build
if (fs.existsSync(outDir)) {
  fs.rmSync(outDir, { recursive: true, force: true });
}

let stashedTestEngine = false;
function restoreTestEngine() {
  if (stashedTestEngine && fs.existsSync(testEngineStashDir) && !fs.existsSync(testEngineDir)) {
    fs.renameSync(testEngineStashDir, testEngineDir);
    stashedTestEngine = false;
  }
}

for (const sig of ["SIGINT", "SIGTERM"]) {
  process.on(sig, () => {
    restoreTestEngine();
    process.exit(1);
  });
}

console.log(`[cf-build] Starting Next.js static export for Cloudflare (${targetEnv})...`);

let buildResult;
try {
  // Exclude dev-only /test-engine (uses force-dynamic) from Cloudflare static export
  if (fs.existsSync(testEngineDir)) {
    if (fs.existsSync(testEngineStashDir)) {
      fs.rmSync(testEngineStashDir, { recursive: true, force: true });
    }
    fs.renameSync(testEngineDir, testEngineStashDir);
    stashedTestEngine = true;
  }

  const nextBin = path.join(rootDir, "node_modules", "next", "dist", "bin", "next");
  buildResult = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: rootDir,
    env,
    stdio: "inherit",
  });
} finally {
  restoreTestEngine();
}

if (buildResult.status !== 0) {
  console.error(`[cf-build] Static export failed with exit code ${buildResult.status ?? 1}.`);
  process.exit(buildResult.status ?? 1);
}

if (!fs.existsSync(outDir)) {
  console.error(`[cf-build] Expected export directory "${outDir}" was not created.`);
  process.exit(1);
}

function buildHeadersContent(previewMode) {
  const cspReportOnly = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://www.googletagmanager.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' data: https://fonts.gstatic.com",
    "img-src 'self' data: blob: https:",
    "connect-src 'self' data: blob: https://huggingface.co https://*.huggingface.co https://*.hf.co https://cdn.jsdelivr.net https://pagead2.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://googleads.g.doubleclick.net",
    "worker-src 'self' blob:",
    "frame-src 'self' https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://www.google.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");

  const lines = [
    "# Global security headers (migrated from next.config.mjs)",
    "/*",
    "  X-Frame-Options: SAMEORIGIN",
    "  X-Content-Type-Options: nosniff",
    "  Referrer-Policy: strict-origin-when-cross-origin",
    "  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()",
    `  Content-Security-Policy-Report-Only: ${cspReportOnly}`,
  ];

  if (previewMode) {
    lines.push("  X-Robots-Tag: noindex, nofollow");
  }

  lines.push(
    "",
    "# Camera permission override for WhatsApp Image to Clean PDF",
    "/tools/whatsapp-image-to-clean-pdf",
    "  ! Permissions-Policy",
    "  Permissions-Policy: camera=(self), microphone=(), geolocation=(), interest-cohort=()",
    "",
    "/tools/whatsapp-image-to-clean-pdf/*",
    "  ! Permissions-Policy",
    "  Permissions-Policy: camera=(self), microphone=(), geolocation=(), interest-cohort=()",
    "",
    "# PDF.js worker caching",
    "/pdf.worker.min.js",
    "  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000",
    "",
    "# Immutable caching for hashed Next.js static assets only",
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    ""
  );

  return lines.join("\n");
}

function buildRedirectsContent() {
  return [
    "# Path redirects (migrated from next.config.mjs)",
    "/tools/multiple-photos /tools/multiple-photo-maker 308",
    "/tools/raw-image-to-pdf /tools/whatsapp-image-to-clean-pdf 308",
    "/guides/create-bengali-question-paper-english-keyboard /guides/multilingual-question-paper-maker 308",
    "/dashboard / 308",
    "/question-paper-maker/opengraph-image /og/question-paper-maker.png 308",
    "/tools/project-cover-maker/opengraph-image /og/project-cover-maker.png 308",
    "",
  ].join("\n");
}

fs.writeFileSync(path.join(outDir, "_headers"), buildHeadersContent(isPreview), "utf8");
fs.writeFileSync(path.join(outDir, "_redirects"), buildRedirectsContent(), "utf8");

console.log(`[cf-build] Generated out/_headers (${targetEnv}) and out/_redirects.`);
