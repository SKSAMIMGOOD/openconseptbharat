import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { TOOLS } from "../src/constants/tools.ts";
import {
  generateToolMetadata,
  getToolSeoData,
} from "../src/constants/tool-seo.ts";
import { GUIDES, getGuideBySlug } from "../src/constants/guides.ts";
import {
  getQuestionPaperWebPageData,
  getToolSoftwareApplicationData,
  SITE_URL,
} from "../src/lib/seo/structured-data.ts";
import { getBreadcrumbListSchema } from "../src/lib/seo/breadcrumbs.ts";
import sitemap from "../src/app/sitemap.ts";
import robots from "../src/app/robots.ts";

test("tool registry has unique, ready question-paper-maker entry", () => {
  const matches = TOOLS.filter((t) => t.id === "question-paper-maker");
  assert.equal(matches.length, 1);
  const tool = matches[0];
  assert.equal(tool.route, "/question-paper-maker");
  assert.equal(tool.status, "ready");
});

test("metadata & SEO config provide canonical URL, OG, Twitter, and no fabricated ratings", () => {
  const seo = getToolSeoData("question-paper-maker");
  assert.ok(seo, "Expected TOOL_SEO_MAP['question-paper-maker']");
  assert.equal(seo.canonicalPath, "/question-paper-maker");
  assert.equal(seo.h1, "Free Online Question Paper Maker");
  assert.equal(
    seo.seoTitle,
    "Free Question Paper Maker Online – Create Exam & Test Papers"
  );
  assert.equal(seo.faqs.length, 12);

  const metadata = generateToolMetadata("question-paper-maker");
  assert.equal(metadata.alternates?.canonical, "/question-paper-maker");
  assert.equal(metadata.openGraph?.url, "/question-paper-maker");
  assert.ok(metadata.twitter?.card === "summary_large_image");

  const tool = TOOLS.find((t) => t.id === "question-paper-maker");
  const swSchema = getToolSoftwareApplicationData(tool, SITE_URL);
  assert.equal(swSchema.applicationCategory, "EducationalApplication");
  assert.equal(swSchema.isAccessibleForFree, true);
  assert.equal(swSchema.url, `${SITE_URL}/question-paper-maker`);
  assert.equal("aggregateRating" in swSchema, false);

  const webPage = getQuestionPaperWebPageData(SITE_URL);
  assert.equal(webPage["@type"], "WebPage");
  assert.equal(webPage.url, `${SITE_URL}/question-paper-maker`);

  const bc = getBreadcrumbListSchema(
    [{ name: "Question Paper Maker", path: "/question-paper-maker" }],
    SITE_URL
  );
  assert.equal(bc.itemListElement.length, 2);
  assert.equal(bc.itemListElement[1].item, `${SITE_URL}/question-paper-maker`);
});

test("four Question Paper Maker guides exist and sitemap/robots expose canonical URLs", () => {
  const expectedSlugs = [
    "how-to-make-question-paper-online-free",
    "create-bengali-question-paper-english-keyboard",
    "make-maths-question-paper-with-equations",
    "create-question-papers-with-answer-keys-multiple-sets",
  ];
  for (const slug of expectedSlugs) {
    const guide = getGuideBySlug(slug);
    assert.ok(guide, `Missing guide ${slug}`);
    assert.equal(guide.relatedTool.route, "/question-paper-maker");
  }

  const entries = sitemap();
  const urls = entries.map((e) => e.url);
  assert.equal(
    urls.filter((u) => u === `${SITE_URL}/question-paper-maker`).length,
    1
  );
  for (const slug of expectedSlugs) {
    assert.equal(
      urls.filter((u) => u === `${SITE_URL}/guides/${slug}`).length,
      1
    );
  }

  const robotsConfig = robots();
  const rules = Array.isArray(robotsConfig.rules)
    ? robotsConfig.rules[0]
    : robotsConfig.rules;
  assert.equal(rules.allow, "/");
  assert.ok(!String(rules.disallow).includes("/question-paper-maker"));
  assert.equal(GUIDES.some((g) => g.slug === expectedSlugs[0]), true);
});

test("page.tsx renders server-side H1, Breadcrumb, and SEO content without WorkspaceHeader H1", () => {
  const pageSrc = fs.readFileSync(
    path.resolve("src/app/question-paper-maker/page.tsx"),
    "utf8"
  );
  const headerSrc = fs.readFileSync(
    path.resolve("src/components/question-paper-maker/WorkspaceHeader.tsx"),
    "utf8"
  );
  assert.ok(!pageSrc.includes('"use client"'));
  assert.ok(pageSrc.includes("<h1"));
  assert.ok(!headerSrc.includes("<h1"));
});
