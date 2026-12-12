# Planetary area budgets

Implemented in `runtime/site-area.ts`; exposed under Play → Services → Installed area.

The ledger is derived from Items at Locations. It does not introduce parcels, rent, a placement grid, or another resource that must be manufactured.

| Budget | Extent | Counts |
|---|---|---|
| Solar deployment | One body surface area, `4πR²` | Deployed arrays; integral arrays of operating-orbit satellite stock and scoops |
| Radiator deployment | One body surface area, `4πR²` | Deployed radiators; corresponding integral satellite/scoop radiators |
| Ground footprint | One body surface area; Earth exception below | Installed buildings, surface arrays and radiators |

Earth and LEO share solar/radiator budgets, as do both lunar surface locations and LLO, and Mars surface and Mars orbit. The scoop ellipse conservatively shares Earth's envelope. Named planetary capture orbits share their body's envelope. High Earth orbit, industrial Earth orbit and Lagrange regions remain separate; their eventual crowding model is not implemented. Low orbit does not consume ground land.

Earth's acquired-land allowance is **1,000,000 km²**, an authored country-scale ceiling, not a claim about purchasable land today. Other solid bodies use their entire surface as the initial upper bound. Polar and equatorial Moon locations compete for the same ground budget.

Ordinary deployed solar arrays use 1 m²/kg; lunar glass arrays use 0.5 m²/kg. Radiators use 0.5 m²/kg. These are initial content assumptions, separate from electrical and thermal performance. Collector area is a gameplay saturation proxy: no orbital packing, mutual shadowing, orientation or view-factor solver is implied. In particular, `4πR²` is not a claim of four times the intercepted solar power.

Building footprints are authored by type (factory 1,000 m², refinery 5,000 m², fab 100,000 m², launch pad 1 km², sling site 100 km²). Remaining stationary process hosts and installed surface habitats use a provisional 500 kg/m² floor-loading proxy. Stored deployable panels have no deployed footprint. Broken installed arrays still occupy area; removal/recycling releases it. Surface warehousing for general loose stock is not modeled.

Admission checks run before construction, purchases and departures. Active batches reserve the greater input/output footprint, and incoming cargo reserves destination area. Concurrent projects therefore cannot each spend the same available area. A failed purchase does not spend cash or alter inventory. Shipping self-contained spacecraft does not currently reserve its temporary deployed in-transit array footprint; the cap covers installed persistent infrastructure.

Validation includes shared Moon/LLO capacity, construction in progress, stored vs broken panels, satellite arrays, the Earth land allowance, generic factory footprints and purchase rollback.
