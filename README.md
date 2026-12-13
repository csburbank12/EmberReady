# Ember Ready

An iPhone app for California homeowners: checks whether the state's new Zone 0 wildfire rules
(the 5 feet around the house) cover a home, then walks the owner through every item with its
deadline, a status, notes and dated photo proof.

Working name. Bundle ID `com.chrisburbank.emberready`.

## What's in version 0.1
- **Address check:** type an address or use the phone's location. The U.S. Census Bureau's free
  address lookup finds the point; CAL FIRE's own fire-zone map layers (the ones its Fire Hazard
  Severity Zone Viewer uses) give the zone. Covered: any State Responsibility Area home, or a
  Very High zone in a Local Responsibility Area.
- **Zone 0 checklist:** 16 items from the rule text the Board of Forestry approved in August 2026,
  grouped by deadline (now, 3 years, 3 to 5 years set locally). Each item: To do / Done /
  Doesn't apply, photos with dates, notes.
- Everything stays on the phone (localStorage and IndexedDB). No account, no server.

## Next
Insurer packet PDF (the state's 9 discount actions), reminders, Firewise group hours log,
paywall ($29.99 a year), city rules that differ (Berkeley first).

## Build
Same setup as Pastlight and Reefturn: Capacitor 9, built on Codemagic. Run the
"Ember Ready iPhone check" workflow first; it needs no Apple setup. The Capacitor CLI needs
Node 24 or newer.

    npm ci
    npm test
    npx cap sync ios

## Sources
- Zone 0 rule text summary (Aug 2026): UC ANR, "Zone 0 Regulation Summary"
- Fire hazard zones: CAL FIRE, FHSZ in SRA (FHSZSRA_23_3) and LRA 2025 (FHSALRA25_v1_All).
  CAL FIRE allows redistribution with credit to CAL FIRE.
- Address lookup: U.S. Census Bureau Geocoder.
