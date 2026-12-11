# MVP implementation priorities

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


The central model is settled: one inventory per location, Items with compositions and functions, recipes, batch transport and independent endings. The remaining work is to make these primitives operate together and give their contents defensible numbers. See [inventory as the game model](inventory-model.md).

## Shared execution

Use one clock and one material ledger for construction, operating recipes, support and travel. Equipment stays in inventory while in use. Inputs committed to construction remain accounted for; finished output appears once. Power, services and information are delivered during operation rather than stored as material. There is no MVP cancellation action.

Choose and test precise quantities before runtime expansion: a small shipment must remain visible beside a planetary stock. Check elemental conservation, whole-unit output, active-use wear, and equivalent results for different advancement chunk sizes. Fit a representative aggregate state into versioned cookies. These are engineering tasks, not additional player decisions.

## Batch transport and payload loading

Implement exact-manifest excursions and priority-rule schedules using the same physical journey compiler. An excursion never silently changes its selected cargo. Initial NASA delivery packages are available at Earth. An enabled input purchase acquires only the quoted shortfall for a feasible operation, from an actual local offer. Support both launch-when-full and interval triggers. Include commercial rideshares ahead of player satellite output.

Use the loading defaults in [transport flow](transport-flow.md): stock shortage is not fullness, and a blocked interval retains only one pending departure. Route fuel, staging, transfer and capture are engineering calculations; they must be validated for each enabled itinerary.

## Production that expands itself

Cash buys the seed equipment. The Moon and Mars are possible early choices, with no mandated sequence. Missing materials should cause expansion through actual recipe dependencies. Demonstrate a viable chain from imported equipment to locally manufactured equipment, with waste retained and processed. Measure replication time and transport throughput against the 2027 calendar; do not add research currencies, progress achievements or artificial destination gates.

Purpose-specific computing satellites need whole-unit recipes and operational parameters. The hidden computation ending is another consumer of industrial output; its reveal remains hidden until completion. It is not a separate research subsystem or intrinsically a harder engine feature than another large production target.

## Self-sustaining colonies

Stable-on-idle habitation requires a closed support plan. [Self-sufficient support](closed-support.md) defines the material, function, maintenance and operational checks. The same rules apply to Earth installations; residents need not leave Earth to replace EarthEconomy.

The rate examples close food/water/gases, services, robots, panels, manufacturing and waste at Earth and Mars. Compile startup buffers, repair capacity and bounded downtime into protected location quantities. Rate feasibility alone omits these requirements, but full per-unit maintenance simulation is unnecessary. Cache the result; block edits that violate it and revalidate only affected configurations. See [aggregate simulation](aggregate-simulation.md).

## EarthEconomy and its retirement

EarthEconomy is a unique composed Item in Earth's one surface inventory. Its exceptional production supplies legacy support and bootstrap purchases. Existing landfill is separate inventory; ongoing waste grows it. CO2 outputs go to the finite atmosphere account.

Retirement consumes that Item, produces composition-preserving scrap once, and removes money from the UI. It requires actual independent replacement production, not a cash threshold or a sustain-for-N-years timer. Ordinary replacement services still produce their own conserved trash.

The key research gap is the terrestrial baseline: retained historical landfill, capital composition, and gross emissions versus atmospheric sinks. Annual waste generation is not existing landfill mass. [Earth quantities](earth-baseline.md) distinguishes measured anchors from scenario estimates.

## Development order

1. Precise inventory/recipe execution and save-size spike, using the shared SVG catalog.
2. Transport row with actual commercial payload Items, priority loading, manual dispatch, triggers and independent missions.
3. One seed-industry chain with functions, material substitution, wear, repair and recycling; test Moon and Mars starting strategies without gating either.
4. Whole computer-satellite recipes and distributed computation; protect the ending reveal.
5. A worked closed-support colony and Earth replacement proof; implement their accepted admission/retirement rules.
6. Broaden validated routes and Item processes; run full progression tests and calibrate dates.

No first ending is imposed by this order. Venus and speculative later hardware can remain rough content while the shared model becomes playable.
