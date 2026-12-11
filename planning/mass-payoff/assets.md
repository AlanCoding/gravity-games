# SVG asset plan

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


Every Item and location uses an original SVG illustration. SVG is the game format, from small inventory rows to large inspectors. There is no image-generation pass, API credential, raster master, or paid generation queue.

The visual language is the approved compact technical style: broad facets, readable silhouettes, dark outlines, restrained blue/teal/stone colors and warm accents. Transparent backgrounds let the same drawing work on different panels. These are portraits of inventory and locations, not spatial construction or terrain mechanics.

## Sources, bindings and variants

[The registry](../../src/games/mass-payoff/assets/plan.ts) assigns every Item, location and future concept a source, palette and optional overlays. [The generated inventory](asset-inventory.md) lists every binding; [the JSON manifest](asset-plan.json) is the machine-readable equivalent.

```ts
SvgSource = { id, file, viewBox: [0, 0, 128, 128] }
AssetBinding = {
  entity: "item" | "location" | "concept" | "ending",
  entityId,
  artworkId,
  palette: { primary, light, dark, accent },
  overlays: ["broken", "occupied", "orbit", "atmosphere", ...]
}

nitrogenGas.asset = { artworkId: "nitrogen-gas", palette: teal }
oxygenGas.asset   = { artworkId: "nitrogen-gas", palette: blue }
brokenRobot.asset = { artworkId: "construction-robot", overlays: ["broken"] }
```

The renderer substitutes only declared palette colors, in one pass, and adds vector overlays. Equal source/palette/overlay combinations reuse one cached data URL. Images are isolated SVG documents, so internal gradient/title IDs cannot collide across rows. No source SVG is copied for every chemical species or broken form.

Minerals share crystalline illustrations; recovered slag/residue shares granules. Gas and liquid forms have different vessel silhouettes. Working and broken equipment share a design with a visible broken badge. People share neutral art; cohort preferences remain text, and an occupied hibernation chamber is distinct from an empty one. Parent-body portraits serve related orbits, with orbit overlays. Atmosphere accounts have a dotted envelope/accounting symbol; interior accounts use a cutaway. Travel permissions come from location data, never the illustration.

Current coverage: **241 Items, 39 locations, 46 concepts and 12 ending bindings**, using **35 sources totaling 22,725 bytes**. Some endings deliberately reuse existing illustrations. The hidden calculation ending is gated at the runtime asset lookup and excluded from public preview galleries. Concept art does not assert that its equipment is specified or available to construct.

## Runtime contract

- One 128×128 viewBox; typical row size 24–48 px, inspector 96–128 px. No resolution variants to maintain.
- Source budget: 2 KiB per drawing. Rendered variants, including badges, target under 2.5 KiB. Larger art needs an explicit budget review.
- Source palette slots are declared in `assets/render.ts`; absent slots do not recolor unrelated structural details.
- Visible labels identify Items. Color is an aid, never the sole distinction between gases or states.
- Names, quantities, formulas, prices, process progress and selection frames stay in HTML/CSS. Art never owns simulation data.
- Images have explicit dimensions and decorative empty alt text beside their visible name. Standalone controls need accessible names.
- Save files retain game IDs, never artwork URLs. Missing catalog bindings fail validation rather than silently using an unrelated drawing.

The source byte total excludes metadata, JS and data-URL encoding overhead. The renderer imports the small shared SVG set once and creates only requested variants. The full conceptual library uses the same sources.

## Editing and review

1. Add or update an original SVG under `src/games/mass-payoff/assets/svg/` when a distinct silhouette is useful.
2. Add its source ID and explicit Item/location/concept bindings; select the palette and overlays.
3. Run `npx vite-node tools/mass_payoff_assets.ts` to validate and regenerate the manifest, binding table and ignored standalone variant gallery.
4. Run `python tools/mass_payoff_svg_preview.py` for actual-size PNG review sheets. This uses local ImageMagick/Pillow only; PNGs are review artifacts, not game assets.
5. Inspect [representative variants](previews/svg-catalog-demo.png), [every location](previews/svg-locations.png), and the paginated inventory sheets. Run the catalog tests and production build.

Asset scope follows the [catalog designations](catalog-designations.md): Beginner is a reading shortlist, MVP is its superset, and the full library includes later concepts. Scope changes never require a different asset pipeline.
