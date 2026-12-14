import { geocode, lookupZone, inCaliforniaBox } from "./zones.js";
import { ITEMS, UPGRADES, DEADLINES, DEADLINE_ORDER, RULES_VERSION } from "./rules.js";
import { buildRecord, fileName } from "./pdf.js";
import * as store from "./store.js";

const state = store.load();
const screen = document.getElementById("screen");
const sheet = document.getElementById("sheet");
const camera = document.getElementById("camera");
let tab = "home";
let check = { busy: false, error: null };
let pdfState = { busy: false, error: null };

const findItem = (id) => ITEMS.find((i) => i.id === id) ?? UPGRADES.find((u) => u.id === id);
const chipFor = (item) =>
  item.deadline
    ? `<span class="chip chip-${item.deadline}">${DEADLINES[item.deadline].label}</span>`
    : `<span class="chip chip-upgrade">${item.community ? "Community" : "Discount"}</span>`;

// --- helpers ---------------------------------------------------------------

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });

function counts() {
  const by = Object.fromEntries(DEADLINE_ORDER.map((d) => [d, { done: 0, total: 0 }]));
  let done = 0;
  let total = 0;
  for (const item of ITEMS) {
    const s = store.itemState(state, item.id).status;
    if (s === "na") continue;
    total++;
    by[item.deadline].total++;
    if (s === "done") {
      done++;
      by[item.deadline].done++;
    }
  }
  return { done, total, by };
}

function ring(done, total) {
  const pct = total ? done / total : 0;
  const c = 2 * Math.PI * 34;
  return `
    <svg class="ring" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="34" class="ring-bg"/>
      <circle cx="40" cy="40" r="34" class="ring-fg" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - pct)}"/>
    </svg>`;
}

// --- Home ------------------------------------------------------------------

function renderHome() {
  const home = state.home;
  const c = counts();
  screen.innerHTML = `
    <header class="hero">
      <p class="eyebrow">California Zone 0</p>
      <h1>${home ? "Your home" : "Do the new 5-foot rules cover your home?"}</h1>
      ${home ? "" : `<p class="lede">California's new Zone 0 rules clear the 5 feet around homes in fire zones. Check an address to see if they apply.</p>`}
    </header>

    ${home ? verdictCard(home) : checkForm()}

    ${
      home
        ? `
      <section class="card progress">
        ${ring(c.done, c.total)}
        <div>
          <p class="big">${c.done} of ${c.total}</p>
          <p class="muted">Zone 0 items done</p>
        </div>
      </section>
      <section class="card">
        ${DEADLINE_ORDER.map(
          (d) => `
          <div class="due-row">
            <span class="chip chip-${d}">${DEADLINES[d].label}</span>
            <span class="due-text">${DEADLINES[d].long}</span>
            <span class="due-count">${c.by[d].done}/${c.by[d].total}</span>
          </div>`,
        ).join("")}
        <button class="btn primary wide" data-go="checklist">Walk the 5 feet around your house</button>
      </section>`
        : ""
    }
  `;
}

function checkForm() {
  return `
    <form class="card" id="check-form" novalidate>
      <label for="addr" class="label">Street address</label>
      <input id="addr" name="addr" class="input" autocomplete="street-address"
        placeholder="123 Oak St, Paradise, CA" value="${esc(check.lastAddress)}" />
      ${check.error ? `<p class="error" role="alert">${esc(check.error)}</p>` : ""}
      <button class="btn primary wide" type="submit" ${check.busy ? "disabled" : ""}>
        ${check.busy ? "Checking…" : "Check address"}
      </button>
      <button class="btn link wide" type="button" id="use-location" ${check.busy ? "disabled" : ""}>
        Use where I'm standing
      </button>
      <p class="fine">Uses CAL FIRE's fire hazard maps. Nothing you type leaves your phone except the lookup itself.</p>
    </form>`;
}

function verdictCard(home) {
  const z = home.zone;
  return `
    <section class="card verdict ${z.covered ? "is-covered" : "is-clear"}">
      <p class="addr">${esc(home.label)}</p>
      <h2>${esc(z.headline)}</h2>
      <p>${esc(z.detail)}</p>
      ${z.level ? `<p class="tag">${esc(z.area === "SRA" ? "State area" : "Local area")} · ${esc(z.level)} hazard</p>` : ""}
      <p class="fine">Checked ${fmtDate(home.checkedAt)}. Your fire department has the final word on local deadlines.</p>
      <button class="btn link" id="recheck">Check a different address</button>
    </section>`;
}

async function runCheck(getPoint, address) {
  check = { busy: true, error: null, lastAddress: address ?? "" };
  render();
  try {
    const point = await getPoint();
    if (!point) throw new Error("I couldn't find that address. Try adding the city and ZIP code.");
    if ((point.state && point.state !== "CA") || !inCaliforniaBox(point)) {
      throw new Error("That address isn't in California. These rules are California's.");
    }
    const zone = await lookupZone(point);
    state.home = {
      label: point.label,
      lat: point.lat,
      lon: point.lon,
      zone,
      checkedAt: new Date().toISOString(),
    };
    store.save(state);
    check = { busy: false, error: null };
  } catch (err) {
    check = {
      busy: false,
      lastAddress: address ?? "",
      error:
        err.source
          ? "The fire-zone maps didn't answer. Check your connection and try again."
          : err.message || "Something went wrong. Try again.",
    };
  }
  render();
}

function currentPoint() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("This phone can't share its location."));
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve({
          lat: p.coords.latitude,
          lon: p.coords.longitude,
          label: `Your location (${p.coords.latitude.toFixed(4)}, ${p.coords.longitude.toFixed(4)})`,
        }),
      () => reject(new Error("Location is off for Ember Ready. Type the address instead.")),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  });
}

// --- Checklist -------------------------------------------------------------

const STATUS_LABEL = { todo: "To do", done: "Done", na: "Doesn't apply" };

function renderChecklist() {
  const c = counts();
  screen.innerHTML = `
    <header class="hero compact">
      <p class="eyebrow">${c.done} of ${c.total} done</p>
      <h1>The 5 feet around your house</h1>
      <p class="lede">Walk around the house and mark each item. Add a photo as proof for your insurer.</p>
    </header>
    ${DEADLINE_ORDER.map(
      (d) => `
      <section class="group">
        <h2 class="group-title"><span class="chip chip-${d}">${DEADLINES[d].label}</span> ${DEADLINES[d].long}</h2>
        <ul class="list">
          ${ITEMS.filter((i) => i.deadline === d)
            .map((i) => {
              const s = store.itemState(state, i.id);
              return `
              <li>
                <button class="row status-${s.status}" data-item="${i.id}">
                  <span class="dot" aria-hidden="true"></span>
                  <span class="row-text">
                    <span class="row-title">${esc(i.title)}</span>
                    <span class="row-sub">${STATUS_LABEL[s.status]}${s.photos.length ? ` · ${s.photos.length} photo${s.photos.length > 1 ? "s" : ""}` : ""}</span>
                  </span>
                  <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
                </button>
              </li>`;
            })
            .join("")}
        </ul>
      </section>`,
    ).join("")}
  `;
}

// --- Item sheet --------------------------------------------------------------

let openId = null;

async function openItem(id) {
  openId = id;
  const item = findItem(id);
  const s = store.itemState(state, id);
  sheet.innerHTML = `
    <div class="sheet-card" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-top">
        ${chipFor(item)}
        <button class="btn link" data-close>Done</button>
      </div>
      <h2 id="sheet-title">${esc(item.title)}</h2>
      <p class="what">${esc(item.what)}</p>
      ${item.tip ? `<p class="tip">${esc(item.tip)}</p>` : ""}
      <p class="fine">${
        item.deadline
          ? `${esc(DEADLINES[item.deadline].long)}. Rule ${esc(item.cite)}.`
          : "On the state's Safer from Wildfires discount list. Your insurer may ask for proof."
      }</p>

      <div class="seg" role="radiogroup" aria-label="Status">
        ${["todo", "done", "na"]
          .map(
            (k) =>
              `<button role="radio" aria-checked="${s.status === k}" class="${s.status === k ? "is-on" : ""}" data-status="${k}">${STATUS_LABEL[k]}</button>`,
          )
          .join("")}
      </div>

      <h3>Photo proof</h3>
      <div class="photos" id="photos">
        ${s.photos.map((p) => `<figure data-photo="${p.id}"><div class="ph"></div><figcaption>${fmtDate(p.takenAt)}</figcaption></figure>`).join("")}
        <button class="add-photo" data-add-photo>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>
          <span>Add photo</span>
        </button>
      </div>

      <h3>Notes</h3>
      <textarea class="input" id="note" rows="3" placeholder="What you did, receipts, who did the work">${esc(s.note)}</textarea>
    </div>`;
  sheet.hidden = false;
  requestAnimationFrame(() => sheet.classList.add("is-open"));

  for (const p of s.photos) {
    const rec = await store.getPhoto(p.id);
    const fig = sheet.querySelector(`[data-photo="${p.id}"] .ph`);
    if (rec?.blob && fig) {
      const img = document.createElement("img");
      img.src = URL.createObjectURL(rec.blob);
      img.alt = `Photo from ${fmtDate(p.takenAt)}`;
      fig.replaceWith(img);
    }
  }
}

function closeItem() {
  sheet.classList.remove("is-open");
  setTimeout(() => {
    sheet.hidden = true;
    sheet.innerHTML = "";
  }, 200);
  openId = null;
  render();
}

async function addPhoto(file) {
  if (!file || !openId) return;
  const blob = await store.shrink(file);
  const id = `${openId}-${Date.now()}`;
  const takenAt = new Date().toISOString();
  await store.putPhoto({ id, blob, takenAt, item: openId });
  const s = store.itemState(state, openId);
  store.setItem(state, openId, { photos: [...s.photos, { id, takenAt }] });
  openItem(openId);
}

async function removePhoto(photoId) {
  if (!confirm("Delete this photo?")) return;
  await store.deletePhoto(photoId);
  const s = store.itemState(state, openId);
  store.setItem(state, openId, { photos: s.photos.filter((p) => p.id !== photoId) });
  openItem(openId);
}

// --- Insurance -----------------------------------------------------------------

function upgradeRow(u) {
  const s = store.itemState(state, u.id);
  return `
    <li>
      <button class="row status-${s.status}" data-item="${u.id}">
        <span class="dot" aria-hidden="true"></span>
        <span class="row-text">
          <span class="row-title">${esc(u.title)}</span>
          <span class="row-sub">${STATUS_LABEL[s.status]}${s.photos.length ? ` · ${s.photos.length} photo${s.photos.length > 1 ? "s" : ""}` : ""}</span>
        </span>
        <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>
      </button>
    </li>`;
}

function renderInsurance() {
  const home = UPGRADES.filter((u) => !u.community);
  const done = home.filter((u) => store.itemState(state, u.id).status === "done").length;
  screen.innerHTML = `
    <header class="hero compact">
      <p class="eyebrow">${done} of ${home.length} upgrades done</p>
      <h1>Proof for your insurer</h1>
      <p class="lede">California insurers must count each of these toward a discount. Mark what's done, add photos or receipts, then make one PDF to send at renewal.</p>
    </header>
    <section class="group">
      <h2 class="group-title"><span class="chip chip-upgrade">Discount</span> Home upgrades</h2>
      <ul class="list">${home.map(upgradeRow).join("")}</ul>
    </section>
    <section class="group">
      <h2 class="group-title"><span class="chip chip-upgrade">Community</span> Neighborhood programs</h2>
      <ul class="list">${UPGRADES.filter((u) => u.community).map(upgradeRow).join("")}</ul>
    </section>
    <section class="card">
      <label for="owner" class="label">Your name on the PDF (optional)</label>
      <input id="owner" class="input" autocomplete="name" value="${esc(state.owner)}" placeholder="Name" />
      ${pdfState.error ? `<p class="error" role="alert">${esc(pdfState.error)}</p>` : ""}
      <button class="btn primary wide" id="make-pdf" ${pdfState.busy ? "disabled" : ""}>
        ${pdfState.busy ? "Making the PDF…" : "Make the insurer PDF"}
      </button>
      <p class="fine">The PDF includes your address, fire zone, every item above, your Zone 0 checklist and all your photos. It's your own record, not an official inspection.</p>
    </section>`;
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

function imageSize(dataUrl) {
  return new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve({ width: i.naturalWidth, height: i.naturalHeight });
    i.onerror = reject;
    i.src = dataUrl;
  });
}

async function collectPhotos() {
  const out = [];
  for (const item of [...UPGRADES, ...ITEMS]) {
    for (const p of store.itemState(state, item.id).photos) {
      const rec = await store.getPhoto(p.id);
      if (!rec?.blob) continue;
      const dataUrl = await blobToDataUrl(rec.blob);
      out.push({ id: p.id, itemTitle: item.title, takenAt: p.takenAt, dataUrl, ...(await imageSize(dataUrl)) });
    }
  }
  return out;
}

const CPC = window.Capacitor;
const NATIVE = !!(CPC && typeof CPC.isNativePlatform === "function" && CPC.isNativePlatform());

async function makePdf() {
  pdfState = { busy: true, error: null };
  render();
  try {
    const now = new Date();
    const doc = buildRecord({
      jsPDF: window.jspdf.jsPDF,
      home: state.home,
      stateOf: (id) => store.itemState(state, id),
      owner: (state.owner || "").trim(),
      photos: await collectPhotos(),
      now,
    });
    const name = fileName(state.home, now);
    if (NATIVE) {
      const data = doc.output("datauristring").split(",")[1];
      const { uri } = await CPC.nativePromise("Filesystem", "writeFile", { path: name, data, directory: "CACHE" });
      await CPC.nativePromise("Share", "share", { title: "Wildfire mitigation record", files: [uri] }).catch((err) => {
        // Closing the share sheet without picking anything isn't an error.
        if (!/cancel/i.test(err?.message || "")) throw err;
      });
    } else {
      doc.save(name);
    }
    pdfState = { busy: false, error: null };
  } catch (err) {
    console.error(err);
    pdfState = { busy: false, error: "The PDF couldn't be made. Try again." };
  }
  render();
}

// --- About -------------------------------------------------------------------

function renderAbout() {
  screen.innerHTML = `
    <header class="hero compact">
      <p class="eyebrow">About</p>
      <h1>What Zone 0 means</h1>
    </header>
    <section class="card prose">
      <p>Zone 0 is the first 5 feet around a house, or up to the property line if that's closer. Most homes that burn in a wildfire are lit by embers landing in this strip, so California's Board of Forestry approved rules in August 2026 to keep it clear.</p>
      <p>The rules cover every home in a State Responsibility Area and homes in Very High fire hazard zones in cities. New homes must meet every item when the rules take effect. Existing homes get 3 years for some items and 3 to 5 years for others.</p>
      <p>The checklist follows ${esc(RULES_VERSION)}. Your city may adopt different practices, so check with your local fire department.</p>
    </section>
    <section class="card prose">
      <h2>This is not an inspection</h2>
      <p>Ember Ready helps you keep track of your own work. It isn't an official inspection and doesn't promise an insurance discount.</p>
    </section>
    <section class="card prose">
      <h2>Where the maps come from</h2>
      <p>Fire hazard zones: CAL FIRE, Fire Hazard Severity Zones in State Responsibility Areas and the 2025 Local Responsibility Area maps. Address lookup: U.S. Census Bureau.</p>
      <p>Your answers and photos stay on this phone.</p>
    </section>
    <button class="btn danger wide" id="reset">Erase my home and checklist</button>
  `;
}

// --- wiring ------------------------------------------------------------------

function render() {
  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("is-on", b.dataset.tab === tab));
  if (tab === "home") renderHome();
  else if (tab === "checklist") renderChecklist();
  else if (tab === "insurance") renderInsurance();
  else renderAbout();
}

function go(next) {
  tab = next;
  render();
  window.scrollTo(0, 0);
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.tab) return go(t.dataset.tab);
  if (t.dataset.go) return go(t.dataset.go);
  if (t.dataset.item) return openItem(t.dataset.item);
  if (t.hasAttribute("data-close")) return closeItem();
  if (t.dataset.status) {
    store.setItem(state, openId, { status: t.dataset.status });
    sheet.querySelectorAll("[data-status]").forEach((b) => {
      const on = b === t;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-checked", on);
    });
    return;
  }
  if (t.hasAttribute("data-add-photo")) return camera.click();
  if (t.id === "use-location") return runCheck(currentPoint);
  if (t.id === "make-pdf") return makePdf();
  if (t.id === "recheck") {
    state.home = null;
    store.save(state);
    return render();
  }
  if (t.id === "reset") {
    if (confirm("Erase your home, checklist answers and photos from this phone?")) {
      for (const s of Object.values(state.items)) for (const p of s.photos) store.deletePhoto(p.id);
      state.home = null;
      state.items = {};
      state.owner = "";
      store.save(state);
      go("home");
    }
  }
});

sheet.addEventListener("click", (e) => {
  if (e.target === sheet) return closeItem();
  const fig = e.target.closest("figure[data-photo]");
  if (fig) removePhoto(fig.dataset.photo);
});

document.addEventListener("input", (e) => {
  if (e.target.id === "owner") {
    state.owner = e.target.value;
    store.save(state);
  }
});

sheet.addEventListener("input", (e) => {
  if (e.target.id === "note") store.setItem(state, openId, { note: e.target.value });
});

camera.addEventListener("change", () => {
  const file = camera.files?.[0];
  camera.value = "";
  addPhoto(file);
});

document.addEventListener("submit", (e) => {
  if (e.target.id !== "check-form") return;
  e.preventDefault();
  const address = e.target.elements.addr.value.trim();
  if (!address) {
    check = { busy: false, error: "Type a street address first.", lastAddress: "" };
    return render();
  }
  runCheck(() => geocode(address), address);
});

render();
