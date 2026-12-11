# Realism upgrades suggested by the extended Mars campaign

December 8, 2026. Recommendations only: these proposals do not alter current bills, resource stock or physical rules. Preserve Item/Location accounting, exact counted spacecraft and explicit service capacity. Keep the game an idle industrial expansion game rather than a survival-management simulator.

## 1. Trace elements and ore grades, rather than absent elements

The current Mars inventory contains no Cu or P, making the modeled settlement dependent on imports regardless of industrial scale. That is a catalog omission. Curiosity detected phosphorus in drilled mudstone ([NASA science highlights](https://science.nasa.gov/mission/msl-curiosity/science-highlights/)); ChemCam measurements document copper enrichments, often a few hundred ppm, with substantial spatial variation ([Goetz et al., 2023](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2021JE007101)). Detection does not establish a commercially viable ore deposit.

Suggested implementation: a few finite ore or regolith Item types with explicit trace composition, grade and recovery recipes. Consume feed, power and machinery; return concentrate plus mass-conserving tailings. Keep one Mars Location. Higher-grade deposits can be different Items in that inventory; no ground-location subdivision is required. Avoid inventing abundant native copper or pure phosphorus as a free workaround. Specific reserves/grades would remain labeled game assumptions pending a content calibration pass.

## 2. Replace the universal electronics mixture with a few useful components

The provisional electronics mixture is 20% copper and 5% phosphorus by mass. Applying it to every chip, motor drive and photovoltaic assembly drives enormous Cu/P requirements. The current support-program requirement is therefore sensitive to an unvalidated composite bill.

Suggested implementation: separate a small number of meaningful components—semiconductor devices, wiring/power electronics and circuit assemblies—with researched bills. Retain existing coarse motor-drive treatment. Give spacecraft and equipment explicit quantities of these components, and preserve scrapping outputs. Audit which photovoltaic mass is actually semiconductor, structural material, wiring or conversion electronics. Do not infer realistic phosphorus demand from the current 5% placeholder.

## 3. Explicit, early atmospheric and water processing

Carbon and hydrogen exist in the game's Mars atmosphere/water resources, but the trial strategy consumes its graphite/polymer seed before completing capture, electrolysis, carbon processing and storage. That is a bootstrap sequence to make visible and buildable.

Suggested implementation: an inspectable construction solution for a carbon/water processing starter kit, using the existing capture operation and dedicated process actors. Distinguish CO₂-to-CO/oxygen from subsequent carbon chemistry. NASA's MOXIE demonstrated oxygen generation on Mars, reaching 12 g/hour at 98% purity or better; that validates the process concept, not direct linear scaling into a megatonne factory ([NASA MOXIE results](https://www.nasa.gov/solar-system/nasas-oxygen-generating-experiment-moxie-completes-mars-mission/)). Calibrate industrial throughput, power, heat and equipment mass separately.

## 4. Storage should follow actual working inventory

A local trial selected 13,258 small gas shells with two factories. Large vessels improved that path, but the support program still carries conservative buffers that strongly affect mass and construction time.

Suggested implementation: compare existing compatible vessel designs by usable species capacity, shell mass, fabrication work and available builders. Derive buffer quantities from throughput, residence time and a documented reserve interval. Preserve contained gases and the single-remainder rule. Reuse emptied vessels. Avoid forcing the same long reserve interval on every intermediate simply because it is in a cyclic dependency graph.

## 5. Separate transfer from phase-change energy

The current generic filling operation charges 1 MJ/kg at up to 100 kW per repair unit. It applies one broad approximation across materials and tasks, so preparing propellant can dominate the campaign even after parallelization.

Suggested implementation: separate pumping an already-liquid commodity from liquefaction, compression and cooling. Give each operation its own conservative energy/work estimate. Parallel equipment should increase throughput while preserving energy and material totals. This requires a thermodynamic reference pass before changing coefficients; no new energy numbers are asserted here.

## 6. Preserve the non-survival human abstraction, expose its assumptions

A self-contained ecosystem and preventive-maintenance capacity are useful game abstractions. Keep the promise that habitation is admitted only when its shared requirements are satisfied. Show the player which large requirements arise from actual occupancy and which arise from conservative independence/reserve assumptions.

For transport, follow the earlier design decision: awake travelers need finite voyage provisions and suitable habitat capacity; hibernation should be an option. Do not make research into realistic physiology a prerequisite for every future transport improvement. Layovers remain deferred unless separately chosen.

## Suggested order

First calibrate the component bills and add defensible trace-element feeds; those determine what a self-expanding Mars industry even means. Next expose the carbon/water bootstrap and sensible storage selection. Then refine transfer energy and voyage provisions. These changes should create comprehensible industrial choices, not more mandatory clicking.

## Additional high-impact option: explicit disposal of surplus gas

Ore reduction produces oxygen coproducts. Keeping every surplus kilogram in a vessel can make shell fabrication dominate metal production even before humans arrive. Consider an explicit vent operation that moves gas from a contained Item into the local atmosphere Location and returns its empty shell. Mass is transferred, never deleted; stored/traded gas remains contained. On an airless body, account for an escaped-material sink instead of pretending it remains useful stock. Treat this as a visible player/automation choice, with no unmodeled revenue or free recovery. This proposal has not been implemented.

## Maintenance priority exposed by the long run

The failed year-48 site has one working repair bot, four broken repair bots and abundant parts in final stock, while its solar and radiator fleets are broken. Final parts abundance does not prove every earlier interval was supplied; nevertheless, repair capacity and prioritization clearly failed to keep supporting infrastructure operational. A useful default policy would protect power, cooling and repair machinery before discretionary growth. Show required versus supplied maintenance throughput alongside expansion plans. Keep the existing preventive-maintenance abstraction and shared Item quantities; this need not introduce individual machine micromanagement.


December 8 implementation update: [mixed Mars ores, tailings, gas policies and action-count instrumentation](ores-tailings-and-venting.md) are implemented. Other proposals on this page remain future work.
