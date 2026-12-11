# Remaining design questions

The settled model is in [inventory as the game model](inventory-model.md). The remaining interaction choices concern payload loading. Human-support protection uses cached location requirements. Numerical estimates and art preferences follow separately.

## Payload filling

Proposed defaults are specified in [Item-first transport](transport-flow.md):

1. **When full** waits if another selected Item could fit but is merely unavailable. It dispatches when no additional permitted unit can fit or all explicit finite per-flight caps are met. Empty flights never qualify. This replaces the earlier stock-exhaustion interpretation, which could dispatch almost-empty craft.
2. **Missed interval** retains one pending departure, then resumes at the next future cadence slot. No accumulated catch-up queue.
3. **Equal payload priority** uses displayed order; missing high-priority stock does not reserve empty space. The separate schedule priority governs competing physical equipment/fuel requests.

Use these as working implementation defaults. The common journey preview must make their actual load and waiting behavior visible. Excursions select exact cargo, while these priority rules apply to schedules.

Per-flight quantity caps can coexist with priority filling. The manifest preview should show selected stock, loaded quantities, unused mass and the physical blocker. Commercial customers and private satellite production are both actual inventory.

## Stable colonies

The support checks are now specified in [self-sufficient support](closed-support.md). Build and test the same installation at Earth as at a colony; include every human requirement, waste processing and replacement of the working equipment. Local closure is the first proof case. Automatic transport can participate later only when its complete source, fleet and propellant loops are included.

Edits and exports that break occupied support are blocked until replacement is ready. Cache human-support quantities and operating reservations on the location so normal removals use a cheap comparison; only dependency/configuration changes trigger revalidation. The calculation of repair rates, spare counts and startup buffers is an engineering task, not a question for the player. See [aggregate simulation](aggregate-simulation.md).

## Engineering work rather than new mechanics

- Reconstruct retained global landfill stock and elemental mixture. Annual municipal waste is only one input to that calculation. The current seed is explicitly provisional.
- Estimate EarthEconomy's capital composition and material outputs; calibrate how specific replaced production reduces waste and CO2. Do not infer that replacing internet service eliminates the same percentage of heavy-industry emissions.
- Refine reentry oxidation, vapor condensation, aerosols and fallout while retaining all mass in atmosphere/surface inventories.
- Add atmospheric oxygen/carbon exchange and sinks if displaying a realistic atmospheric trend. Gross CO2 emissions are not net atmospheric growth.
- Specify species/phase-specific Earth purchase offers, compatible tank designs and input-shortfall acquisition. No recurring charge or free-refill rule. Use Earth as the single surface location throughout.
- Refine whole-vehicle refurbishment, complete computer-satellite BOMs, prototype test parameters, and transfer/capture budgets. “Inter-dimensional computer” remains a tentative name and fictional technology.
- Give NASA deliveries precise accepted orbits and physically costed reference missions. Lunar-base payment tests delivered operating capacity, not a new achievement.

## Catalog and engineering follow-up

SVG art and shared palette variants are settled. Beginner/MVP/Full library are browsing filters, not unlocks. See [the catalog assessment](catalog-assessment.md) for all equipment gaps and [the reference comparison](library-references.md) for the expanded concept shelf. These engineering gaps do not require another player progression mechanism.
