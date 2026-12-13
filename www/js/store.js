// Everything stays on the phone: the home and checklist answers in localStorage,
// photos in IndexedDB.

const KEY = "emberready.v1";

const blank = () => ({ home: null, items: {} });

export function load() {
  try {
    return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return blank();
  }
}

export function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function itemState(state, id) {
  return state.items[id] ?? { status: "todo", note: "", photos: [], updatedAt: null };
}

export function setItem(state, id, patch) {
  state.items[id] = { ...itemState(state, id), ...patch, updatedAt: new Date().toISOString() };
  save(state);
}

// --- Photos ---------------------------------------------------------------

const DB = "emberready-photos";
let dbPromise;

function db() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore("photos", { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function tx(mode, fn) {
  return db().then(
    (d) =>
      new Promise((resolve, reject) => {
        const t = d.transaction("photos", mode);
        const out = fn(t.objectStore("photos"));
        t.oncomplete = () => resolve(out instanceof IDBRequest ? out.result : out);
        t.onerror = () => reject(t.error);
      }),
  );
}

export function putPhoto(photo) {
  return tx("readwrite", (s) => s.put(photo));
}

export function getPhoto(id) {
  return tx("readonly", (s) => s.get(id));
}

export function deletePhoto(id) {
  return tx("readwrite", (s) => s.delete(id));
}

// Shrinks a camera photo to at most 1600 px on its long side, as a JPEG.
export async function shrink(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  } finally {
    URL.revokeObjectURL(url);
  }
}
