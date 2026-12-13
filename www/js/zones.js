// Address check: turns an address (or the phone's location) into a point, then asks
// CAL FIRE's own fire-zone map layers which zone that point is in.
//
// Layers are the ones CAL FIRE's Fire Hazard Severity Zone Viewer uses
// (gis.data.cnra.ca.gov, "fire-hazard-severity-zone-viewer"). CAL FIRE allows reuse
// of its maps as long as the app credits CAL FIRE as the source.

export const LAYERS = {
  sra: "https://services1.arcgis.com/jUJYIo9tSA7EHvfZ/arcgis/rest/services/FHSZSRA_23_3/FeatureServer/0",
  lra: "https://services1.arcgis.com/jUJYIo9tSA7EHvfZ/arcgis/rest/services/FHSALRA25_v1_All/FeatureServer/0",
};

// The U.S. Census Bureau's free address lookup. No key needed.
export const GEOCODER =
  "https://geocoding.geo.census.gov/geocoder/locations/onelineaddress";

const LEVELS = ["Moderate", "High", "Very High"];

// Rough box around California, used to catch a lookup that landed in another state.
const CA_BOX = { minLat: 32.4, maxLat: 42.1, minLon: -124.6, maxLon: -114.0 };

export function inCaliforniaBox({ lat, lon }) {
  return (
    lat >= CA_BOX.minLat && lat <= CA_BOX.maxLat &&
    lon >= CA_BOX.minLon && lon <= CA_BOX.maxLon
  );
}

export async function geocode(address, fetchFn = fetch) {
  const url =
    `${GEOCODER}?address=${encodeURIComponent(address)}` +
    `&benchmark=Public_AR_Current&format=json`;
  const res = await fetchFn(url);
  if (!res.ok) throw new LookupError("geocoder", `Address lookup failed (${res.status}).`);
  const data = await res.json();
  const match = data?.result?.addressMatches?.[0];
  if (!match) return null;
  return {
    lat: Number(match.coordinates.y),
    lon: Number(match.coordinates.x),
    label: match.matchedAddress,
    state: match.addressComponents?.state ?? null,
  };
}

function zoneQueryUrl(layerUrl, { lat, lon }) {
  const params = new URLSearchParams({
    geometry: `${lon},${lat}`,
    geometryType: "esriGeometryPoint",
    inSR: "4326",
    spatialRel: "esriSpatialRelIntersects",
    outFields: "FHSZ_Description",
    returnGeometry: "false",
    f: "json",
  });
  return `${layerUrl}/query?${params}`;
}

async function queryLayer(layerUrl, point, fetchFn) {
  const res = await fetchFn(zoneQueryUrl(layerUrl, point));
  if (!res.ok) throw new LookupError("map", `Fire-zone map lookup failed (${res.status}).`);
  const data = await res.json();
  if (data.error) throw new LookupError("map", data.error.message || "Fire-zone map error.");
  // A point can touch more than one polygon on a boundary: keep the highest level.
  let best = null;
  for (const f of data.features ?? []) {
    const level = f.attributes?.FHSZ_Description;
    if (LEVELS.includes(level) && (!best || LEVELS.indexOf(level) > LEVELS.indexOf(best))) {
      best = level;
    }
  }
  return best;
}

export async function lookupZone(point, fetchFn = fetch) {
  const [sra, lra] = await Promise.all([
    queryLayer(LAYERS.sra, point, fetchFn),
    queryLayer(LAYERS.lra, point, fetchFn),
  ]);
  return classify({ sra, lra });
}

// Who the Zone 0 rules cover (Board of Forestry, August 2026 text):
// every home in a State Responsibility Area (14 CCR 1299), and homes in a
// Very High zone in a Local Responsibility Area (14 CCR 1298).
export function classify({ sra, lra }) {
  if (sra) {
    return {
      covered: true,
      area: "SRA",
      level: sra,
      headline: "Zone 0 rules apply to this home",
      detail:
        `This address is in a State Responsibility Area (${sra} fire hazard). ` +
        "CAL FIRE enforces the Zone 0 rules here.",
    };
  }
  if (lra === "Very High") {
    return {
      covered: true,
      area: "LRA",
      level: lra,
      headline: "Zone 0 rules apply to this home",
      detail:
        "This address is in a Very High fire hazard zone on CAL FIRE's 2025 local map. " +
        "Your city or county fire department enforces the rules and sets some of the deadlines.",
    };
  }
  if (lra) {
    return {
      covered: false,
      area: "LRA",
      level: lra,
      headline: "Zone 0 rules don't apply here yet",
      detail:
        `This address is in a ${lra} fire hazard zone. The state's Zone 0 rules cover only ` +
        "Very High zones in cities, but your insurer may still ask about the 5 feet around your house.",
    };
  }
  return {
    covered: false,
    area: null,
    level: null,
    headline: "Not in a mapped fire hazard zone",
    detail:
      "CAL FIRE's maps don't place this address in a fire hazard zone, so the Zone 0 rules don't apply.",
  };
}

export class LookupError extends Error {
  constructor(source, message) {
    super(message);
    this.source = source;
  }
}
