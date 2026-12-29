import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import {
  FEEDBACK_EMAIL,
  FEEDBACK_DEFAULT_SUBJECT,
  FEEDBACK_DIALOG_CONTENT,
  getGmailComposeUrl,
  getMailtoUrl,
} from "../src/constants/feedback.ts";

describe("1. Feedback Constants & URL Builders", () => {
  test("preserves existing target Gmail address and default subject", () => {
    assert.equal(FEEDBACK_EMAIL, "socialmediasamim@gmail.com");
    assert.equal(FEEDBACK_DEFAULT_SUBJECT, "Feedback - Print Ready Designs");
  });

  test("builds properly encoded Gmail web compose URL", () => {
    const url = getGmailComposeUrl();
    const parsed = new URL(url);
    assert.equal(parsed.origin, "https://mail.google.com");
    assert.equal(parsed.pathname, "/mail/");
    assert.equal(parsed.searchParams.get("view"), "cm");
    assert.equal(parsed.searchParams.get("fs"), "1");
    assert.equal(parsed.searchParams.get("to"), "socialmediasamim@gmail.com");
    assert.equal(parsed.searchParams.get("su"), "Feedback - Print Ready Designs");
  });

  test("builds properly encoded mailto URL", () => {
    const url = getMailtoUrl();
    assert.equal(
      url,
      "mailto:socialmediasamim@gmail.com?subject=Feedback%20-%20Print%20Ready%20Designs"
    );
  });

  test("contains exact required dialog and toast copy", () => {
    assert.equal(FEEDBACK_DIALOG_CONTENT.title, "Share your feedback");
    assert.equal(
      FEEDBACK_DIALOG_CONTENT.description,
      "Found a bug, have a suggestion, or want to request a new feature? We'd love to hear from you!"
    );
    assert.equal(
      FEEDBACK_DIALOG_CONTENT.footer,
      "Your feedback helps us improve and keep our tools free. 💜"
    );
    assert.equal(
      FEEDBACK_DIALOG_CONTENT.copySuccessToast,
      "Email copied! You're one step away from making us better. 💜"
    );
    assert.equal(
      FEEDBACK_DIALOG_CONTENT.copyFailureToast,
      "Couldn't copy automatically. Please select and copy the email address manually."
    );
  });
});

describe("2. FeedbackDialog Accessibility & Security Implementation", () => {
  const dialogPath = path.join(process.cwd(), "src/components/common/FeedbackDialog.tsx");
  const dialogSource = fs.readFileSync(dialogPath, "utf8");

  test("implements dialog semantics, Escape handling, focus trap, and focus restoration", () => {
    assert.match(dialogSource, /role="dialog"/);
    assert.match(dialogSource, /aria-modal="true"/);
    assert.match(dialogSource, /e\.key === "Escape"/);
    assert.match(dialogSource, /e\.key === "Tab"/);
    assert.match(dialogSource, /previousFocusRef\.current/);
  });

  test("uses secure external link attributes for Gmail and preserves mailto without auto-closing", () => {
    assert.match(dialogSource, /target="_blank"/);
    assert.match(dialogSource, /rel="noopener noreferrer"/);
    assert.match(dialogSource, /href=\{gmailUrl\}/);
    assert.match(dialogSource, /href=\{mailtoUrl\}/);
    assert.match(dialogSource, /Open in Gmail/);
    assert.match(dialogSource, /Open Email App/);
  });

  test("handles navigator.clipboard.writeText with fallback selection and error toast", () => {
    assert.match(dialogSource, /navigator\.clipboard\.writeText/);
    assert.match(dialogSource, /copySuccessToast/);
    assert.match(dialogSource, /copyFailureToast/);
    assert.match(dialogSource, /readOnly/);
  });
});

describe("3. Homepage Integration", () => {
  const homePath = path.join(process.cwd(), "src/app/page.tsx");
  const homeSource = fs.readFileSync(homePath, "utf8");

  test("replaces direct mailto links on homepage with FeedbackDialog triggers", () => {
    assert.match(homeSource, /FeedbackDialog/);
    assert.match(homeSource, /data-testid="hero-feedback-button"/);
    assert.match(homeSource, /data-testid="dashboard-feedback-button"/);
    assert.doesNotMatch(homeSource, /href="mailto:socialmediasamim@gmail\.com"/);
  });
});
