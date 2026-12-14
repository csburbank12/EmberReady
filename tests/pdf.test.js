import test from "node:test";
import assert from "node:assert/strict";
import { jsPDF } from "jspdf";
import fs from "node:fs";
import { buildRecord, fileName } from "../www/js/pdf.js";
import { ITEMS, UPGRADES } from "../www/js/rules.js";

const home = {
  label: "5800 SKYWAY, PARADISE, CA, 95969",
  zone: { covered: true, area: "LRA", level: "Very High", headline: "Zone 0 rules apply to this home" },
};

function states(map) {
  return (id) => ({ status: "todo", note: "", photos: [], updatedAt: null, ...(map[id] || {}) });
}

test("PDF lists every upgrade and Zone 0 item", () => {
  const doc = buildRecord({
    jsPDF,
    home,
    owner: "Chris Burbank",
    stateOf: states({
      "class-a-roof": { status: "done", updatedAt: "2026-12-10T12:00:00Z", note: "New roof 2024 – receipt in photos" },
      "roof-gutters": { status: "done", updatedAt: "2026-12-11T12:00:00Z" },
      "sheds": { status: "na" },
    }),
    now: new Date("2026-12-14T12:00:00Z"),
  });
  const pages = doc.getNumberOfPages();
  assert.ok(pages >= 2 && pages <= 4, `pages: ${pages}`);
  const out = doc.output();
  for (const t of ["WILDFIRE MITIGATION RECORD", "Class A fire-rated roof", "Firewise USA neighborhood", "Sheds near the house", "1 of 9 home upgrades done", "1 of 15 items done"]) {
    assert.ok(out.includes(t), t);
  }
  assert.ok(!/[^\x00-\xff]/.test(out), "only characters the built-in fonts can draw");
});

test("photos get their own pages, two to a page", () => {
  const img = (f) => "data:image/jpeg;base64," + fs.readFileSync(f).toString("base64");
  const photos = [
    { id: "1", itemTitle: "Roof and gutters are clear", takenAt: "2026-12-11T12:00:00Z", dataUrl: img(new URL("./fixtures/wide.jpg", import.meta.url)), width: 400, height: 300 },
    { id: "2", itemTitle: "Class A fire-rated roof", takenAt: "2026-12-10T12:00:00Z", dataUrl: img(new URL("./fixtures/tall.jpg", import.meta.url)), width: 225, height: 400 },
    { id: "3", itemTitle: "Firewood", takenAt: "2026-12-10T12:00:00Z", dataUrl: img(new URL("./fixtures/wide.jpg", import.meta.url)), width: 400, height: 300 },
  ];
  const without = buildRecord({ jsPDF, home, stateOf: states({}) }).getNumberOfPages();
  const doc = buildRecord({ jsPDF, home, stateOf: states({}), photos });
  assert.equal(doc.getNumberOfPages(), without + 2);
  if (process.env.PDF_OUT) fs.writeFileSync(process.env.PDF_OUT, Buffer.from(doc.output("arraybuffer")));
});

test("file name", () => {
  assert.equal(fileName(home, new Date("2026-12-14T12:00:00Z")), "Wildfire-record-5800-SKYWAY-2026-12-14.pdf");
  assert.equal(fileName(null, new Date("2026-12-14T12:00:00Z")), "Wildfire-record-home-2026-12-14.pdf");
  assert.equal(UPGRADES.filter((u) => !u.community).length, 9);
  assert.equal(ITEMS.length, 16);
});
