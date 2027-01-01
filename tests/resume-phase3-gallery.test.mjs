import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  RESUME_TEMPLATES,
  RESUME_TEMPLATE_CATEGORIES,
} from "../src/constants/resume-defaults.ts";

describe("PHASE 3 — Smart Template Categories & Selection Gallery", () => {
  test("RESUME_TEMPLATE_CATEGORIES defines all 7 expected category tabs", () => {
    assert.deepEqual(
      RESUME_TEMPLATE_CATEGORIES.map((c) => c.label),
      [
        "All Templates",
        "ATS-Friendly",
        "Modern",
        "Corporate",
        "Students & Academic",
        "Industry Specific",
        "Creative",
      ]
    );
  });

  test("All 16 templates have valid categories, no duplicates, and appear under All Templates", () => {
    assert.strictEqual(RESUME_TEMPLATES.length, 16);
    const validCatIds = new Set(
      RESUME_TEMPLATE_CATEGORIES.filter((c) => c.id !== "all").map((c) => c.id)
    );

    const seenIds = new Set();
    for (const tmpl of RESUME_TEMPLATES) {
      assert.ok(!seenIds.has(tmpl.id), `Duplicate template ID: ${tmpl.id}`);
      seenIds.add(tmpl.id);
      assert.ok(
        Array.isArray(tmpl.categories) && tmpl.categories.length > 0,
        `Template ${tmpl.id} must belong to at least one category`
      );
      for (const cat of tmpl.categories) {
        assert.ok(validCatIds.has(cat), `Invalid category "${cat}" on ${tmpl.id}`);
      }
    }
  });

  test("Each category filters accurately without duplicates", () => {
    for (const cat of RESUME_TEMPLATE_CATEGORIES) {
      const matches = RESUME_TEMPLATES.filter(
        (t) => cat.id === "all" || t.categories.includes(cat.id)
      );
      assert.ok(matches.length > 0, `Category ${cat.id} should match at least 1 template`);
      const uniqueMatches = new Set(matches.map((m) => m.id));
      assert.strictEqual(uniqueMatches.size, matches.length, `Duplicate cards in ${cat.id}`);
      if (cat.id === "all") {
        assert.strictEqual(matches.length, 16);
      }
    }
  });

  test("Combined category + keyword search matches accurately", () => {
    const query = "doctor";
    const matches = RESUME_TEMPLATES.filter((t) => {
      if (!t.categories.includes("industry-specific")) return false;
      const text = [t.name, t.badge, t.description, ...(t.keywords || [])]
        .join(" ")
        .toLowerCase();
      return text.includes(query);
    });
    assert.strictEqual(matches.length, 1);
    assert.strictEqual(matches[0].id, "healthcare-pro");
  });

  test("ResumeEditor implements search, category tabs, 8-card compact gallery, and active template pill", () => {
    const editorSrc = fs.readFileSync(
      path.resolve(process.cwd(), "src", "components", "resume", "ResumeEditor.tsx"),
      "utf-8"
    );
    assert.ok(editorSrc.includes("DEFAULT_VISIBLE_TEMPLATES = 8"));
    assert.ok(editorSrc.includes("RESUME_TEMPLATE_CATEGORIES"));
    assert.ok(editorSrc.includes("Search templates by name, role, or keyword..."));
    assert.ok(editorSrc.includes("View All Templates"));
    assert.ok(editorSrc.includes("Show Fewer Templates"));
    assert.ok(editorSrc.includes("Reset Filters"));
    assert.ok(editorSrc.includes("Active: {selectedTemplateMeta.name}"));
    assert.ok(editorSrc.includes("Clear template search"));
  });
});
