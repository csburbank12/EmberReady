import test from "node:test";
import assert from "node:assert/strict";
import { classify, geocode, lookupZone, inCaliforniaBox, LAYERS } from "../www/js/zones.js";
import { ITEMS, DEADLINES } from "../www/js/rules.js";

const json = (body, ok = true, status = 200) => async () => ({ ok, status, json: async () => body });

test("state area homes are always covered", () => {
  for (const level of ["Moderate", "High", "Very High"]) {
    const z = classify({ sra: level, lra: null });
    assert.equal(z.covered, true);
    assert.equal(z.area, "SRA");
  }
});

test("local area: only Very High is covered", () => {
  assert.equal(classify({ sra: null, lra: "Very High" }).covered, true);
  assert.equal(classify({ sra: null, lra: "High" }).covered, false);
  assert.equal(classify({ sra: null, lra: "Moderate" }).covered, false);
  assert.equal(classify({ sra: null, lra: null }).covered, false);
  assert.equal(classify({ sra: null, lra: null }).level, null);
});

test("geocode reads the Census answer", async () => {
  const body = { result: { addressMatches: [{ matchedAddress: "1 MAIN ST, PARADISE, CA, 95969",
    coordinates: { x: -121.6, y: 39.76 }, addressComponents: { state: "CA" } }] } };
  let asked;
  const p = await geocode("1 Main St Paradise", async (url) => { asked = url; return json(body)(); });
  assert.match(asked, /onelineaddress\?address=1%20Main%20St%20Paradise/);
  assert.deepEqual(p, { lat: 39.76, lon: -121.6, label: "1 MAIN ST, PARADISE, CA, 95969", state: "CA" });
  assert.equal(await geocode("nowhere", json({ result: { addressMatches: [] } })), null);
});

test("lookupZone asks both CAL FIRE layers and keeps the highest level", async () => {
  const urls = [];
  const fetchFn = async (url) => {
    urls.push(url);
    if (url.startsWith(LAYERS.sra)) return json({ features: [] })();
    return json({ features: [{ attributes: { FHSZ_Description: "High" } },
                              { attributes: { FHSZ_Description: "Very High" } }] })();
  };
  const z = await lookupZone({ lat: 34.05, lon: -118.5 }, fetchFn);
  assert.equal(z.covered, true);
  assert.equal(z.level, "Very High");
  assert.equal(urls.length, 2);
  assert.ok(urls.every((u) => u.includes("geometry=-118.5%2C34.05") && u.includes("inSR=4326")));
});

test("map errors surface as lookup errors", async () => {
  await assert.rejects(lookupZone({ lat: 34, lon: -118 }, json({ error: { message: "down" } })), /down/);
  await assert.rejects(lookupZone({ lat: 34, lon: -118 }, json({}, false, 503)), /503/);
});

test("California box", () => {
  assert.equal(inCaliforniaBox({ lat: 39.76, lon: -121.6 }), true);
  assert.equal(inCaliforniaBox({ lat: 44.0, lon: -92.5 }), false); // Rochester, MN
});

test("checklist items are complete and unique", () => {
  const ids = new Set(ITEMS.map((i) => i.id));
  assert.equal(ids.size, ITEMS.length);
  for (const i of ITEMS) {
    assert.ok(DEADLINES[i.deadline], i.id);
    assert.ok(i.title && i.what && i.cite, i.id);
  }
  assert.equal(ITEMS.length, 16);
});
