import test from "node:test";
import assert from "node:assert/strict";
import {
  TOOLS,
  TOOL_CATEGORIES,
  getToolById,
  getToolsByCategory,
  searchTools,
} from "../src/constants/tools.ts";
import { HOMEPAGE_TOOLS } from "../src/constants/homepage-tools.ts";
import {
  getToolCardTheme,
  TOOL_ID_THEME_MAP,
} from "../src/constants/tool-themes.ts";
import { getToolSeoData } from "../src/constants/tool-seo.ts";
import sitemap from "../src/app/sitemap.ts";

test("Phase 7: Centralized registration, counts, theme, search, homepage, SEO, and sitemap", () => {
  // 1. Registry & counts
  const matches = TOOLS.filter((t) => t.id === "family-tree-maker");
  assert.equal(matches.length, 1);
  const tool = getToolById("family-tree-maker");
  assert.ok(tool);
  assert.equal(tool.status, "ready");
  assert.equal(tool.route, "/family-tree-maker");
  assert.equal(tool.category, "utilities");
  assert.equal(tool.iconName, "Network");
  assert.equal(TOOLS.length, 18);

  const utilCat = TOOL_CATEGORIES.find((c) => c.id === "utilities");
  assert.equal(utilCat?.toolCount, 10);
  const utilTools = getToolsByCategory("utilities");
  assert.ok(utilTools.some((t) => t.id === "family-tree-maker"));

  // 2. Homepage tools
  const homepageMatches = HOMEPAGE_TOOLS.filter(
    (t) => t.id === "family-tree-maker"
  );
  assert.equal(homepageMatches.length, 1);

  // 3. Violet theme
  assert.equal(TOOL_ID_THEME_MAP["family-tree-maker"], "violet");
  assert.equal(getToolCardTheme("family-tree-maker").color, "violet");

  // 4. Search integration
  assert.ok(
    searchTools("family tree").some((t) => t.id === "family-tree-maker")
  );
  assert.ok(
    searchTools("genealogy").some((t) => t.id === "family-tree-maker")
  );

  // 5. SEO & FAQ
  const seo = getToolSeoData("family-tree-maker");
  assert.ok(seo);
  assert.equal(seo.canonicalPath, "/family-tree-maker");
  assert.equal(
    seo.seoTitle,
    "Free Family Tree Maker Online – Printable Genealogy PDF"
  );
  assert.equal(seo.faqs.length, 14);

  // 6. Sitemap
  const sm = sitemap();
  const smMatches = sm.filter((entry) =>
    entry.url.endsWith("/family-tree-maker")
  );
  assert.equal(smMatches.length, 1);
});
