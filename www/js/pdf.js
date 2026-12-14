// Builds the insurer PDF: a record of the homeowner's own work, with photos.
// jsPDF is passed in so the same code runs in the app (window.jspdf) and in tests.

import { ITEMS, UPGRADES, DEADLINES, DEADLINE_ORDER, RULES_VERSION } from "./rules.js";

const STATUS = { done: "Done", todo: "Not yet", na: "Doesn't apply" };

// The PDF's built-in fonts can't draw every character; swap the few we use.
const clean = (s) =>
  String(s ?? "")
    .replace(/[–—]/g, "-")
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/§/g, "Sec. ")
    .replace(/[^\x20-\x7E -ÿ]/g, "");

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

/**
 * @param {object} o
 * @param {Function} o.jsPDF        jsPDF constructor
 * @param {object}   o.home         { label, zone: { headline, area, level } }
 * @param {Function} o.stateOf      id -> { status, note, photos, updatedAt }
 * @param {string}   [o.owner]      name to print, optional
 * @param {Array}    [o.photos]     [{ id, itemTitle, takenAt, dataUrl, width, height }]
 * @param {Date}     [o.now]
 */
export function buildRecord({ jsPDF, home, stateOf, owner = "", photos = [], now = new Date() }) {
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 54;
  const ink = [31, 26, 23];
  const muted = [111, 101, 94];
  const ember = [184, 60, 23];
  const green = [47, 125, 79];
  let y = M;

  const prepared = fmtDate(now.toISOString());

  const ensure = (h) => {
    if (y + h > H - M - 24) {
      doc.addPage();
      y = M;
    }
  };

  const text = (str, { size = 11, color = ink, bold = false, x = M, width = W - 2 * M, gap = 4 } = {}) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(clean(str), width);
    const lh = size * 1.3;
    ensure(lines.length * lh);
    doc.text(lines, x, y + size);
    y += lines.length * lh + gap;
  };

  const heading = (str) => {
    ensure(48);
    y += 10;
    text(str, { size: 14, bold: true, gap: 2 });
    doc.setDrawColor(236, 228, 218);
    doc.setLineWidth(1);
    doc.line(M, y, W - M, y);
    y += 8;
  };

  // One row: status on the left, title and details on the right.
  const row = (status, title, details) => {
    const colX = M + 82;
    const width = W - M - colX;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const tLines = doc.splitTextToSize(clean(title), width);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    const dLines = details ? doc.splitTextToSize(clean(details), width) : [];
    const h = tLines.length * 14.3 + dLines.length * 12.4 + 8;
    ensure(h);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...(status === "done" ? green : status === "na" ? muted : ember));
    doc.text(STATUS[status], M, y + 11);

    doc.setFontSize(11);
    doc.setTextColor(...ink);
    doc.text(tLines, colX, y + 11);
    let yy = y + 11 + tLines.length * 14.3;
    if (dLines.length) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(...muted);
      doc.text(dLines, colX, yy - 2);
    }
    y += h;
  };

  const detailsFor = (s) => {
    const bits = [];
    if (s.status === "done" && s.updatedAt) bits.push(`Marked done ${fmtDate(s.updatedAt)}`);
    if (s.photos?.length) bits.push(`${s.photos.length} photo${s.photos.length > 1 ? "s" : ""} attached`);
    if (s.note) bits.push(`Note: ${s.note}`);
    return bits.join(". ");
  };

  // --- Cover --------------------------------------------------------------
  text("WILDFIRE MITIGATION RECORD", { size: 10, bold: true, color: ember, gap: 2 });
  text(home?.label || "Address not checked", { size: 20, bold: true, gap: 6 });
  if (owner) text(`Prepared by ${owner}, homeowner`, { color: muted, gap: 2 });
  text(`Prepared ${prepared}`, { color: muted, gap: 2 });
  if (home?.zone) {
    const z = home.zone;
    const where = z.level
      ? `${z.area === "SRA" ? "State Responsibility Area" : "Local Responsibility Area"}, ${z.level} fire hazard severity zone (CAL FIRE maps)`
      : "Not in a mapped fire hazard severity zone (CAL FIRE maps)";
    text(where, { color: muted, gap: 2 });
  }

  const upDone = UPGRADES.filter((u) => !u.community && stateOf(u.id).status === "done").length;
  const upCount = UPGRADES.filter((u) => !u.community && stateOf(u.id).status !== "na").length;
  const zItems = ITEMS.filter((i) => stateOf(i.id).status !== "na");
  const zDone = zItems.filter((i) => stateOf(i.id).status === "done").length;

  y += 12;
  doc.setFillColor(253, 233, 225);
  ensure(56);
  doc.roundedRect(M, y, W - 2 * M, 50, 8, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...ink);
  doc.text(clean(`${upDone} of ${upCount} home upgrades done`), M + 16, y + 21);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...muted);
  doc.text(clean(`Zone 0 (the 5 feet around the house): ${zDone} of ${zItems.length} items done`), M + 16, y + 38);
  y += 62;

  // --- Upgrades -------------------------------------------------------------
  heading("Home upgrades on the state's discount list");
  text("These are the property actions in the California Department of Insurance's Safer from Wildfires rules.", {
    size: 9.5,
    color: muted,
    gap: 8,
  });
  for (const u of UPGRADES.filter((u) => !u.community)) {
    const s = stateOf(u.id);
    let d = detailsFor(s);
    if (u.zone0) d = [`Zone 0 checklist: ${zDone} of ${zItems.length} items done`, d].filter(Boolean).join(". ");
    row(s.status, u.title, d);
  }

  heading("Community programs");
  for (const u of UPGRADES.filter((u) => u.community)) row(stateOf(u.id).status, u.title, detailsFor(stateOf(u.id)));

  // --- Zone 0 ---------------------------------------------------------------
  heading("Zone 0: the 5 feet around the house");
  text(`Checklist follows the ${RULES_VERSION}.`, { size: 9.5, color: muted, gap: 8 });
  for (const d of DEADLINE_ORDER) {
    ensure(40);
    text(`Due: ${DEADLINES[d].long}`, { size: 10, bold: true, color: muted, gap: 4 });
    for (const i of ITEMS.filter((i) => i.deadline === d)) {
      const s = stateOf(i.id);
      row(s.status, i.title, detailsFor(s));
    }
  }

  // --- Photos ---------------------------------------------------------------
  if (photos.length) {
    doc.addPage();
    y = M;
    text("Photo proof", { size: 14, bold: true, gap: 10 });
    const maxW = W - 2 * M;
    const maxH = (H - 2 * M - 24 - 40) / 2 - 30;
    for (const p of photos) {
      const scale = Math.min(maxW / p.width, maxH / p.height);
      const w = p.width * scale;
      const h = p.height * scale;
      ensure(h + 30);
      doc.addImage(p.dataUrl, "JPEG", M, y, w, h, undefined, "FAST");
      y += h + 4;
      text(`${p.itemTitle}. Photo added ${fmtDate(p.takenAt)}.`, { size: 9.5, color: muted, gap: 14 });
    }
  }

  // --- Footer on every page --------------------------------------------------
  const pages = doc.getNumberOfPages();
  for (let n = 1; n <= pages; n++) {
    doc.setPage(n);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...muted);
    doc.text(
      clean(`Prepared by the homeowner with Ember Ready on ${prepared}. This is the owner's own record, not an official inspection.`),
      M,
      H - M + 14,
    );
    doc.text(`Page ${n} of ${pages}`, W - M, H - M + 14, { align: "right" });
  }

  return doc;
}

export function fileName(home, now = new Date()) {
  const street = clean(home?.label || "home").split(",")[0].replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `Wildfire-record-${street || "home"}-${now.toISOString().slice(0, 10)}.pdf`;
}
