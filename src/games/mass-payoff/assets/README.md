# Mass Payoff SVG assets

All Item/location art is local SVG. `plan.ts` is the source registry and complete binding map; `render.ts` applies declared palette slots and overlays, caches shared decorative data URLs, and enforces hidden ending visibility. `svg/` contains original editable drawings. No image-generation API or credentials are needed.

Regenerate the review manifest with `npx vite-node tools/mass_payoff_assets.ts`; render contact sheets with `python tools/mass_payoff_svg_preview.py`. The actual game uses the vectors, not the PNG previews. Read [the asset plan](../../../../planning/mass-payoff/assets.md).
