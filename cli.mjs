#!/usr/bin/env node
/**
 * pdf-highlight-markup-audit
 * Zero-dependency Node.js CLI to inventory ISO 32000-1 PDF text markup annotations
 * (/Highlight, /Underline, /StrikeOut, /Squiggly), RGB/CMYK highlight colors (/C),
 * author metadata (/T), and popup comments (/Contents) before cleanup or sharing.
 * MIT License - PDFFields (https://www.pdffields.com/remove-highlights-from-pdf)
 */
import fs from "node:fs";

const MAX_FILE_BYTES = 64 * 1024 * 1024;
const MARKUP_TYPES = ["Highlight", "Underline", "StrikeOut", "Squiggly"];

function colorToHex(nums) {
  if (!nums || nums.length === 0) return null;
  if (nums.length === 1) {
    const v = Math.round(Math.max(0, Math.min(1, nums[0])) * 255);
    const h = v.toString(16).padStart(2, "0");
    return `#${h}${h}${h}`.toUpperCase();
  }
  if (nums.length >= 3) {
    const [r, g, b] = nums.slice(0, 3).map((x) => Math.round(Math.max(0, Math.min(1, x)) * 255));
    return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
  }
  return null;
}

export function auditPdfHighlightMarkups(buf) {
  if (!Buffer.isBuffer(buf)) buf = Buffer.from(buf);
  if (buf.byteLength > MAX_FILE_BYTES) {
    throw new Error(`PDF exceeds ${MAX_FILE_BYTES} byte safety limit.`);
  }
  const head = buf.subarray(0, Math.min(buf.byteLength, 1024)).toString("latin1");
  if (!head.includes("%PDF-")) {
    throw new Error("Input is not a valid PDF file (missing %PDF- header).");
  }

  const latin1 = buf.toString("latin1");
  const objRe = /(\d+)\s+(\d+)\s+obj\b([\s\S]*?)endobj\b/g;
  const counts = { Highlight: 0, Underline: 0, StrikeOut: 0, Squiggly: 0 };
  const items = [];
  const authors = new Set();
  const colors = new Set();

  let m;
  while ((m = objRe.exec(latin1)) !== null) {
    const objNum = Number(m[1]);
    const body = m[3];
    const sub = body.match(/\/Subtype\s*\/(Highlight|Underline|StrikeOut|Squiggly)\b/);
    if (!sub) continue;

    const subtype = sub[1];
    counts[subtype] += 1;

    const cMatch = body.match(/\/C\s*\[\s*([-+0-9.\s]+)\]/);
    const cNums = cMatch
      ? cMatch[1].trim().split(/\s+/).map(Number).filter(Number.isFinite)
      : null;
    const hex = colorToHex(cNums);
    if (hex) colors.add(hex);

    const authorMatch = body.match(/\/T\s*\(([^()\\]*(?:\\.[^()\\]*)*)\)/);
    const author = authorMatch ? authorMatch[1] : null;
    if (author) authors.add(author);

    const hasContents = /\/Contents\s*(\(|<)/.test(body);
    const hasQuadPoints = /\/QuadPoints\s*\[/.test(body);

    items.push({
      objectNumber: objNum,
      subtype,
      colorHex: hex,
      author,
      hasCommentText: hasContents,
      hasQuadPoints,
    });
  }

  return {
    totalMarkupAnnotations: items.length,
    countsBySubtype: counts,
    uniqueColors: [...colors],
    uniqueAuthors: [...authors],
    annotationsWithComments: items.filter((i) => i.hasCommentText).length,
    items,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const jsonFlag = args.includes("--json");
  const filePath = args.find((a) => !a.startsWith("-"));
  if (!filePath) {
    console.error("Usage: node cli.mjs <file.pdf> [--json]");
    process.exit(1);
  }
  const buf = fs.readFileSync(filePath);
  const report = auditPdfHighlightMarkups(buf);
  if (jsonFlag) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`Total text markup annotations: ${report.totalMarkupAnnotations}`);
    for (const t of MARKUP_TYPES) {
      console.log(`  /${t}: ${report.countsBySubtype[t]}`);
    }
    console.log(`Unique colors: ${report.uniqueColors.join(", ") || "none"}`);
    console.log(`Unique reviewer authors (/T): ${report.uniqueAuthors.length}`);
    console.log(`Annotations with hidden comment text (/Contents): ${report.annotationsWithComments}`);
  }
}
