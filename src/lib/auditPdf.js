import { jsPDF } from "jspdf";
import { displayUid, fmtDate } from "@/lib/metrics";

/**
 * Compliance-facing PDF summary of the audit trail.
 *
 * Renders the filters the report was run with, the verdict tallies, and a
 * table of the most recent governed actions, so an auditor can read the
 * disposition of agent activity without the app.
 */

const MARGIN = 14;
const PAGE_W = 210;
const PAGE_H = 297;
const CONTENT_W = PAGE_W - MARGIN * 2;
const MAX_ROWS = 60;

const INK = [17, 24, 39];
const MUTED = [100, 116, 139];
const LINE = [226, 232, 240];
const GOLD = [212, 175, 55];
const NAVY = [7, 13, 22];

const COLUMNS = [
  { label: "Request UID", width: 28, get: (r) => displayUid(r, "ACT") },
  { label: "When", width: 24, get: (r) => fmtDate(r.created_date) },
  { label: "Agent", width: 26, get: (r) => r.agent_name || r.agent_id || "Unknown" },
  { label: "Action", width: 28, get: (r) => r.action_type || "Unknown" },
  { label: "Target", width: 22, get: (r) => r.target_system || "Unknown" },
  { label: "Amount", width: 14, get: (r) => `$${Number(r.amount_usd || 0).toLocaleString()}`, align: "right" },
  { label: "Decision", width: 20, get: (r) => String(r.decision || "none").replace(/_/g, " ") },
  { label: "Status", width: 20, get: (r) => String(r.status || "none").replace(/_/g, " ") },
];

function fit(doc, value, width) {
  let text = String(value ?? "");
  if (doc.getTextWidth(text) <= width) return text;
  while (text.length > 1 && doc.getTextWidth(`${text}…`) > width) text = text.slice(0, -1);
  return `${text}…`;
}

function describeFilters(filters = {}) {
  const parts = [];
  parts.push(`Environment: ${filters.env && filters.env !== "all" ? filters.env : "all"}`);
  if (filters.from || filters.to) {
    parts.push(`Date range: ${filters.from || "start"} to ${filters.to || "today"}`);
  } else {
    parts.push(`Date range: ${filters.range && filters.range !== "all" ? filters.range : "all recorded"}`);
  }
  if (filters.agent && filters.agent !== "all") parts.push(`Agent: ${filters.agent}`);
  if (filters.decision && filters.decision !== "all") parts.push(`Decision: ${filters.decision.replace(/_/g, " ")}`);
  if (filters.status && filters.status !== "all") parts.push(`Status: ${filters.status.replace(/_/g, " ")}`);
  if (filters.source && filters.source !== "all") parts.push(`Source: ${filters.source}`);
  return parts.join("  ·  ");
}

function drawHeader(doc) {
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE_W, 30, "F");
  doc.setFillColor(...GOLD);
  doc.rect(0, 30, PAGE_W, 1.4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...GOLD);
  doc.text("VENUS SHIELD", MARGIN, 11);

  doc.setFontSize(16);
  doc.setTextColor(255, 255, 255);
  doc.text("Audit Trail Summary Report", MARGIN, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text("Prepared for compliance review", MARGIN, 26);
}

function drawFooters(doc) {
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.line(MARGIN, PAGE_H - 14, PAGE_W - MARGIN, PAGE_H - 14);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text("Venus Shield · Control Before Action", MARGIN, PAGE_H - 9);
    doc.text(`Page ${page} of ${pages}`, PAGE_W - MARGIN, PAGE_H - 9, { align: "right" });
  }
}

export function downloadAuditSummaryPdf({ records = [], filters = {}, counts = {} } = {}) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const generated = new Date();
  let y = 40;

  drawHeader(doc);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...MUTED);
  doc.text(`Generated ${generated.toLocaleString()}`, MARGIN, y);
  y += 5;
  doc.text(fit(doc, describeFilters(filters), CONTENT_W), MARGIN, y);
  y += 9;

  // Verdict tallies
  const tiles = [
    { label: "In view", value: counts.total ?? records.length, color: INK },
    { label: "Allowed", value: counts.allow ?? 0, color: [16, 120, 90] },
    { label: "Approval req.", value: counts.approval_required ?? 0, color: [180, 110, 10] },
    { label: "Blocked", value: counts.blocked ?? 0, color: [190, 40, 40] },
    { label: "Pending", value: counts.pending ?? 0, color: [180, 110, 10] },
    { label: "Denied", value: counts.denied ?? 0, color: [190, 40, 40] },
  ];
  const gap = 3;
  const tileW = (CONTENT_W - gap * (tiles.length - 1)) / tiles.length;
  tiles.forEach((tile, i) => {
    const x = MARGIN + i * (tileW + gap);
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, y, tileW, 16, 2, 2, "S");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...tile.color);
    doc.text(String(tile.value), x + 3, y + 9);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(6.6);
    doc.setTextColor(...MUTED);
    doc.text(fit(doc, tile.label, tileW - 6), x + 3, y + 13.5);
  });
  y += 24;

  // Table heading
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...INK);
  doc.text("Recent governed actions", MARGIN, y);
  y += 4.5;

  const shown = records.slice(0, MAX_ROWS);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  const note = records.length > shown.length
    ? `Showing the ${shown.length} most recent of ${records.length} actions in view. Newest first.`
    : `All ${records.length} action${records.length === 1 ? "" : "s"} in view. Newest first.`;
  doc.text(note, MARGIN, y);
  y += 5;

  const drawTableHead = () => {
    doc.setFillColor(243, 244, 246);
    doc.rect(MARGIN, y, CONTENT_W, 7, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...INK);
    let x = MARGIN + 2;
    COLUMNS.forEach((col) => {
      const label = col.label.toUpperCase();
      if (col.align === "right") doc.text(label, x + col.width - 4, y + 4.6, { align: "right" });
      else doc.text(label, x, y + 4.6);
      x += col.width;
    });
    y += 7;
  };

  drawTableHead();

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.2);

  shown.forEach((record, index) => {
    if (y > PAGE_H - 24) {
      doc.addPage();
      y = MARGIN + 4;
      drawTableHead();
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.2);
    }
    if (index % 2 === 1) {
      doc.setFillColor(250, 250, 251);
      doc.rect(MARGIN, y, CONTENT_W, 6.6, "F");
    }
    doc.setTextColor(...INK);
    let x = MARGIN + 2;
    COLUMNS.forEach((col) => {
      const text = fit(doc, col.get(record), col.width - 4);
      if (col.align === "right") doc.text(text, x + col.width - 4, y + 4.4, { align: "right" });
      else doc.text(text, x, y + 4.4);
      x += col.width;
    });
    doc.setDrawColor(...LINE);
    doc.setLineWidth(0.15);
    doc.line(MARGIN, y + 6.6, PAGE_W - MARGIN, y + 6.6);
    y += 6.6;
  });

  if (!shown.length) {
    doc.setFont("helvetica", "italic");
    doc.setTextColor(...MUTED);
    doc.text("No actions matched the current filters.", MARGIN + 2, y + 5);
  }

  y += 10;
  if (y > PAGE_H - 40) {
    doc.addPage();
    y = MARGIN + 8;
  }
  doc.setDrawColor(...LINE);
  doc.setLineWidth(0.2);
  doc.line(MARGIN, y, PAGE_W - MARGIN, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...MUTED);
  doc.text(
    "Prepared from the Venus Shield audit trail. Every row is a governance evaluation recorded by the decision engine.",
    MARGIN,
    y,
    { maxWidth: CONTENT_W }
  );

  drawFooters(doc);

  const stamp = generated.toISOString().slice(0, 10);
  doc.save(`venus-shield-audit-summary-${stamp}.pdf`);
}