import test from "node:test";
import assert from "node:assert/strict";
import { auditPdfHighlightMarkups } from "./cli.mjs";

function buildPdf(objs) {
  return Buffer.from("%PDF-1.7\n" + objs.join("\n") + "\n%%EOF\n", "latin1");
}

test("clean PDF with no markups reports zero annotations", () => {
  const buf = buildPdf(["1 0 obj\n<< /Type /Catalog >>\nendobj"]);
  const r = auditPdfHighlightMarkups(buf);
  assert.equal(r.totalMarkupAnnotations, 0);
  assert.equal(r.uniqueColors.length, 0);
});

test("counts Highlight, Underline, StrikeOut, Squiggly with colors and author metadata", () => {
  const buf = buildPdf([
    "5 0 obj\n<< /Type /Annot /Subtype /Highlight /C [1 1 0] /T (Alice Reviewer) /Contents (Check clause 4) /QuadPoints [0 0 100 0 0 12 100 12] >>\nendobj",
    "6 0 obj\n<< /Type /Annot /Subtype /Underline /C [0 0.5 1] /T (Bob) >>\nendobj",
    "7 0 obj\n<< /Type /Annot /Subtype /StrikeOut /C [1 0 0] >>\nendobj",
    "8 0 obj\n<< /Type /Annot /Subtype /Squiggly /C [0.5] >>\nendobj",
  ]);
  const r = auditPdfHighlightMarkups(buf);
  assert.equal(r.totalMarkupAnnotations, 4);
  assert.equal(r.countsBySubtype.Highlight, 1);
  assert.equal(r.countsBySubtype.Underline, 1);
  assert.equal(r.countsBySubtype.StrikeOut, 1);
  assert.equal(r.countsBySubtype.Squiggly, 1);
  assert.ok(r.uniqueColors.includes("#FFFF00"));
  assert.ok(r.uniqueColors.includes("#FF0000"));
  assert.ok(r.uniqueAuthors.includes("Alice Reviewer"));
  assert.equal(r.annotationsWithComments, 1);
});

test("ignores non-markup Link annotations", () => {
  const buf = buildPdf([
    "9 0 obj\n<< /Type /Annot /Subtype /Link /A << /S /URI /URI (https://example.com) >> >>\nendobj",
  ]);
  const r = auditPdfHighlightMarkups(buf);
  assert.equal(r.totalMarkupAnnotations, 0);
});

test("rejects non-PDF bytes cleanly", () => {
  assert.throws(() => auditPdfHighlightMarkups(Buffer.from("plain text")), /missing %PDF-/);
});
