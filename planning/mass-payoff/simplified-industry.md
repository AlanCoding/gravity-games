# Stationary industry, component scrapping and biological recovery

Implemented December 8, 2026. No migration contract for old saves.

## Items and actors

Stationary production hosts now have one Item: Factory, Refinery, Separator, RobotRepairFactory, ChipFab, dedicated chemical process units and the other hosts listed in `data/stationary.ts`. Their construction includes the former connection kit (2% steel, 0.5% copper and 0.5% electronics by original hardware mass). There is no second online Item or commissioning/decommissioning process. They can be transported when unoccupied and within vehicle limits. They do not acquire a wear clock or consume generic maintenance merely for existing. Their processes still claim capacity and consume power and cooling.

Solar arrays, radiators and mobile machinery retain their previous service/maintenance behavior. Habitation and mobile-equipment distinctions are not expanded by this change. Internally the existing `online` capability marker also identifies directly usable process hosts; it does not imply a separate online Item or scheduled breakage.

RobotRepairFactory defaults to RepairRobot first, ScrapBrokenRobot second. Both are ordinary ProcessDefinitions executed as ProcessBatches. Repair consumes five kilograms of replacement electronics. Scrapping consumes a whole broken robot and returns 180 kg aluminum, 100 kg steel, 20 kg electronics, 15 kg polymer, 120 kg batteries, 60 kg power electronics/drives and 5 kg existing electronic repair residue. The 500 kg robot is conserved. The damaged-electronics assumption is the same as the existing repair recipe; no per-component condition variables are introduced. Scrapping uses the assembly robot/service demand for ten times its duration. If repair cannot start, enabled scrapping can use the broken robot instead. Orders remain editable and resettable through LocationItem configuration.

NutrientRecoveryUnit is the only newly added machinery Item. It has the standard dedicated-unit construction bill including connection materials (20.6 t). Its default RecoverBiologicalWaste process consumes 55 kg biological residue and produces 50 kg nitrogen gas, 4 kg red phosphorus and 1 kg sulfur. Nitrogen requires compatible storage. The unchanged GrowFood process consumes these existing feedstocks. There is no RecoveredNutrients Item or alternate food recipe. The integrated recovery is a deliberate MVP chemical abstraction, not literal compost chemistry: 1,000 kg/day throughput, 100 kW power/cooling, and 4,752 seconds residence for the 55 kg reference batch. Existing water recovery and CO2 reuse remain.

## Waste and local self-sufficiency

The runtime support planner no longer automatically eliminates every positive output through plasma recovery. It explicitly selects water and biological recovery, then supplies remaining ongoing input demand through local manufacturing and natural-feed processing. Mars includes copper-bearing basalt, phosphate concentration, silicate refining, sulfur refining, water splitting and CO2 processing as required. Solid tailings and service/electronic residues may accumulate as ordinary Items. Surplus gas receives an explicit reserve/vent policy; finite atmosphere or exhaust receives released mass.

A further ordinary process, SortMaintenanceResidue, avoids needlessly discarding manufactured material: the refinery separates 1,000 kg maintenance residue into 600 kg steel, 100 kg copper, 100 kg polymer and 200 kg electronic repair residue. It runs at 1,000 kg/day and 100 kW power/cooling. These are provisional separation/reuse assumptions, not virgin-material creation. The existing maintenance recipe is unchanged. This addresses its otherwise excessive fresh-copper demand without reducing copper conservation or silently making maintenance free.

Atmospheric capture is exposed as an ordinary configurable process on the existing ChemicalPlant, backed by the existing finite-source capture operation. It creates ProcessBatches with `sourceInputs`, receiving shells, occupied machinery and power; cancellation returns gas to its source atmosphere. Capture does not appear in automatic construction trees as free gas. The reference surface capture rates are conservative Mars approximations; atmosphere source depletion remains authoritative.

Independent support checks local production equipment, throughput, services, startup inventory, next living inputs and remaining natural/atmospheric sources. It no longer treats the initial elemental stock as an eternally closed envelope: waste accumulation, locally supplied replacement feed and accounted venting are allowed. An absent required natural source is a blocker. It checks at least one day of ongoing natural feed; this is not an infinite-resource guarantee. Provisional habitation still uses supplied reserves and does not count as independent support.

Earth's authored local natural industrial inventory remains landfill rather than a complete crust catalog. The Earth reference therefore retains recovery of service/electronic waste to supply its scarce elements. Mars does not require a plasma plant. The historical closed-loop reference tool may still choose plasma; it is not the runtime's Mars admission model.

Construction does not silently add a plasma plant just to obtain an intermediate. Plasma recovery is eligible when the actor is already locally available or the player explicitly chooses that process. Ordinary mineral paths and configured component recovery remain available.

## Construction-rate correction

The rerun exposed inconsistent rounding between the construction rate search and its final worker claim: a rate requiring 15 workers could reserve 16 due to floating-point noise, then incorrectly fail its power/battery check. The reservation now uses the same tolerance as the rate search. A seed-site refinery regression verifies a finite construction time under the available grid. This does not increase rated throughput or grant power.

## Validation

All **345 tests / 51 files** and the production build pass. Save/reload and one-day continuation of the final campaign match. No full command replay or browser visual verification was performed. No commits or servers.

## Evidence

- [25-year normal-start run](playthroughs/mars-simplified-industry/README.md)
- [Capacity reference for 1, 1,000 and 1,000,000 true believers](playthroughs/mars-simplified-industry/support-reference.json)
- `runtime/simplified-industry.test.ts`: durable single Items, component conservation, repair priority/scrap fallback, multiples/cancellation, biological recovery and nonzero waste with local feed requirements.
- Shared-support tests execute living/recovery processes at hourly and daily cadences, include a million-person aggregate fixture, and verify reload continuation. Seeded support fixtures are not normal-start completion evidence.

The simulation remains Item quantities per Location plus concrete ProcessBatches, ordinary route schedules and ordered automatic processes. No new city controller, landfill simulation or nutrient subsystem was added.
