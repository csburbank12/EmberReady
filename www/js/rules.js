// The Zone 0 checklist: the first 5 feet around the house (or to the property line,
// if that is closer). Taken from the rule text the Board of Forestry approved in
// August 2026, 14 CCR 1298.04 (local areas) and 1299.03 (state areas).
//
// Deadlines count from the day the rules take effect, which the text leaves open:
//   now    - on the effective date
//   three  - within 3 years for existing homes
//   local  - within 3 or 5 years; the local fire agency picks (CAL FIRE in state areas)
// New homes must meet every item from the effective date.

export const RULES_VERSION = "Board of Forestry Zone 0 rules, August 2026";

export const DEADLINES = {
  now: { label: "Now", long: "Required as soon as the rules take effect" },
  three: { label: "3 years", long: "Required within 3 years for existing homes" },
  local: {
    label: "3–5 years",
    long: "Required within 3 or 5 years; your local fire agency sets which",
  },
};

export const ITEMS = [
  {
    id: "roof-gutters",
    deadline: "now",
    title: "Roof and gutters are clear",
    what: "No leaves, needles or other debris on the roof or in the rain gutters.",
    tip: "Embers land on roofs first. Check again after windy days and in the fall.",
    cite: "§1298.04(b)(2)",
  },
  {
    id: "dead-branches",
    deadline: "now",
    title: "Dead branches are gone",
    what: "Dead or dying branches are cut from trees in or over the 5-foot zone.",
    tip: "Dry branches catch embers easily and carry fire to the roof.",
    cite: "§1298.04(b)(5)(A)",
  },
  {
    id: "chimney",
    deadline: "now",
    title: "Branches are 10 feet from the chimney",
    what: "Live branches stay at least 10 feet from any chimney or stovepipe outlet.",
    tip: "Measure from the top of the chimney, in every direction.",
    cite: "§1298.04(b)(5)(B)",
  },
  {
    id: "under-eaves-branches",
    deadline: "now",
    title: "No branches under the eaves",
    what: "Live branches don't reach in under the eaves.",
    tip: "Embers collect under eaves, so anything there can light the house.",
    cite: "§1298.04(b)(5)(C)",
  },
  {
    id: "no-new-trees",
    deadline: "now",
    title: "No new trees within 5 feet",
    what: "No new trees have been planted within 5 feet of the house.",
    tip: "Trees already there can stay if they're trimmed as the other items say.",
    cite: "Board summary, Aug 2026",
  },
  {
    id: "combustibles",
    deadline: "three",
    title: "Nothing that burns within 5 feet",
    what: "No bark or wood-chip mulch, leaves, needles or debris anywhere in the 5 feet around the house.",
    tip: "Gravel, pavers, concrete and bare soil all meet the rule.",
    cite: "§1298.04(b)(1)",
  },
  {
    id: "under-decks",
    deadline: "three",
    title: "Clear under decks and stairs",
    what: "Nothing grows or is stored under decks, balconies, pergolas or stairs.",
    tip: "Stored lumber, cushions and boxes under a deck count too.",
    cite: "§1298.04(b)(3)",
  },
  {
    id: "firewood",
    deadline: "three",
    title: "No firewood within 5 feet",
    what: "Firewood is stored outside the 5-foot zone.",
    tip: "Many fire departments suggest 30 feet away for woodpiles.",
    cite: "§1298.04(b)(4)",
  },
  {
    id: "ladder-fuels",
    deadline: "three",
    title: "Lower tree limbs are trimmed",
    what: "Trees in the zone have nothing in their lowest 6 feet (or lowest third for small trees), and nothing likely to carry fire within 5 feet above the roof.",
    tip: "This keeps a ground fire from climbing into the tree and onto the roof.",
    cite: "§1298.04(b)(5)(D)",
  },
  {
    id: "roof-clearance",
    deadline: "three",
    title: "Branches are 5 feet above the roof",
    what: "Live branches are at least 5 feet above the roof, and at least 1 foot from walls that have no eave.",
    tip: "",
    cite: "§1298.04(b)(5)(E)",
  },
  {
    id: "wall-strip",
    deadline: "local",
    title: "Plant-free strip along the walls",
    what: "No plants from the wall out to the edge of the eave (at least 1 foot, up to 5 feet). Where there's no eave, keep 1 foot clear.",
    tip: "",
    cite: "§1298.04(b)(6)(A)",
  },
  {
    id: "openings",
    deadline: "local",
    title: "Windows, doors and vents are clear",
    what: "No plants within 2 feet of windows, doors, posts or vents.",
    tip: "Vents pull embers inside, so this spot matters most.",
    cite: "§1298.04(b)(6)(B)",
  },
  {
    id: "deck-buffer",
    deadline: "local",
    title: "Attached decks have a 5-foot gap",
    what: "No plants within 5 feet of an attached deck, stairs or pergola.",
    tip: "",
    cite: "§1298.04(b)(6)(B)",
  },
  {
    id: "allowed-plants",
    deadline: "local",
    title: "Only low plants remain",
    what: "Any plants left in the zone are lawn or ground cover under 3 inches, small non-woody plants 3 to 18 inches tall (patches of 1 square foot or less, spaced 1.5 times their height), or non-woody plants in loose noncombustible pots of 5 gallons or less.",
    tip: "Keep them watered and free of dead material. Shrubs and woody plants have to go.",
    cite: "§1298.04(b)(7)",
  },
  {
    id: "fences",
    deadline: "local",
    title: "Fences meet the house safely",
    what: "No wood or other combustible fence or gate attaches to the house. Any fence within 1 foot of the house has its first 5 feet made of metal or masonry.",
    tip: "Repairs to an existing wood fence are allowed. New wood fences within 5 feet aren't.",
    cite: "§1298.04(b)(8)–(9)",
  },
  {
    id: "sheds",
    deadline: "local",
    title: "Sheds near the house don't burn",
    what: "Any shed or outbuilding under 120 square feet within 5 feet of the house is fully noncombustible, or has been moved out of the zone.",
    tip: "The state's discount list asks for sheds 30 feet from the house.",
    cite: "§1298.04(b)(10)",
  },
];

export const DEADLINE_ORDER = ["now", "three", "local"];

// The state's "Safer from Wildfires" list (California Department of Insurance). Insurers
// must count each action toward a discount; the department doesn't set the amounts.
// "You may need to provide proof that the mitigation action was completed."
export const UPGRADES = [
  {
    id: "class-a-roof",
    title: "Class A fire-rated roof",
    what: "The roof covering is rated Class A for fire.",
    tip: "Roofers and roofing receipts usually name the rating. A photo of the receipt helps.",
  },
  {
    id: "ember-zone",
    title: "5-foot ember-resistant zone",
    what: "The 5 feet around the house are clear of plants and anything that burns.",
    tip: "Your Zone 0 checklist covers this. Mark it done once that list is finished.",
    zone0: true,
  },
  {
    id: "wall-base",
    title: "Noncombustible bottom 6 inches of walls",
    what: "The bottom 6 inches of every exterior wall is noncombustible, like stucco, masonry or metal flashing.",
    tip: "",
  },
  {
    id: "vents",
    title: "Ember- and fire-resistant vents",
    what: "Attic, foundation and eave vents are ember- and fire-resistant.",
    tip: "Photograph the label or packaging that names the vent's rating.",
  },
  {
    id: "windows",
    title: "Double-pane windows or shutters",
    what: "Windows are double-pane, or have shutters added.",
    tip: "",
  },
  {
    id: "eaves",
    title: "Enclosed eaves",
    what: "The underside of the eaves is boxed in, so embers can't collect there.",
    tip: "",
  },
  {
    id: "under-deck",
    title: "Clear under decks",
    what: "Plants and debris are cleared from under decks.",
    tip: "Matches the Zone 0 item for under decks and stairs.",
  },
  {
    id: "sheds-30",
    title: "Sheds 30 feet away",
    what: "Sheds and outbuildings are at least 30 feet from the house.",
    tip: "",
  },
  {
    id: "defensible-space",
    title: "Trees and brush trimmed to the law",
    what: "Trees are trimmed and brush removed as state and local defensible space laws require.",
    tip: "A passed defensible space inspection is good proof.",
  },
  {
    id: "firewise",
    community: true,
    title: "Firewise USA neighborhood",
    what: "Your neighborhood is a recognized Firewise USA site.",
    tip: "Your insurer checks Firewise status itself, but naming your site helps.",
  },
  {
    id: "frrc",
    community: true,
    title: "Fire Risk Reduction Community",
    what: "Your city, county or district is certified as a Fire Risk Reduction Community.",
    tip: "",
  },
];
