# Shared SVG illustrations

Original Mass Payoff art, used directly in the game. Thirty-five 128×128 sources cover the catalog through palettes and overlays. The first six illustrations established the style; all are usable game assets.

- `../plan.ts`: every source and Item/location/concept binding.
- `../render.ts`: exact palette-slot substitution and overlays. Declare slots there before adding customizable colors. Never interpolate arbitrary markup or apply cascading substitutions.
- Broken state, occupied chambers, orbit, atmosphere, interior, pole and rings are overlays. Names/quantities stay in the UI.
- Use transparent backgrounds, broad shapes and readable 24–48 px silhouettes. Each source is under 2 KiB; rendered variants under 2.5 KiB.
- SVG files are standalone valid images. Cached data URLs isolate their internal IDs in the browser.

Run the asset exporter and preview tool documented in [the asset plan](../../../../../planning/mass-payoff/assets.md). Generated standalone variants live in ignored `.cache/mass-payoff-svg/`; contact sheets in planning are review artifacts. No bitmap generation stage is required.
