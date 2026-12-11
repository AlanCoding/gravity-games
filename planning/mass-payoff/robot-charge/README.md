# Charged robots and one remainder per Location pool

Implemented December 7, 2026, for version-4 worlds. Economic conclusions below are historical: [orbital business receipts and reinvestment](../orbital-economy.md) now supersede the former shared revenue cap. The [normal-start Mars campaign](../playthroughs/mars-robot-charge/README.md) now deploys power and constructs robots at Mars. It still does not reach Planet B within 25 years. No old-save migration, commit, push or server startup was performed.

## Rules implemented

- `Robot` is the existing 500 kg construction robot, fully charged. `UnchargedRobot` has the same body and capabilities. An immutable `robot-charge|joules` Item represents the sole fractional remainder, with quantity exactly one.
- Each Location pools charge across its robot fleet. Compatible tanks independently pool by shell design and species. Full/empty quantities plus at most one partial are normalized after physical receipts, returns and operations. Incompatible designs/species cannot mix. Redistribution within a pool is deliberately free: the user-approved game abstraction.
- Robots travel directly at any charge level; there is no `OnlineRobot` or commissioning recipe. They remain mobile working equipment with integral cooling. Online repair bots remain separate installed machinery.
- Batteries store 14.4 usable kWh per robot, eight hours at 1.8 kW. Grid operation uses 2 kW per working robot. Missing robot power draws from stored charge; factory/process power must still come from real site services.
- Spare power automatically recharges empty and partial robots at 90% efficiency, with a pooled charging ceiling of 2 kW times fleet count. Full robots add no idle load. The single-remainder abstraction allows redistribution through the fleet's chargers, rather than modeling independent pack charge curves.
- Charge resides only in Item identities/counts. There is no site charge field, energy-storage service, charging order, separate battery Item or per-robot object loop. The inspector derives local kWh from inventory.
- Busy worker claims count the robot family, so changing charge type never releases a worker. Cancellation returns committed ingredients and frees workers; it does not undo their already-spent energy.
- Finite jobs conservatively check existing charge against their projected power deficit. If needed, they fall back to slower grid-powered construction. They do not assume future solar completion. The event clock stops at battery exhaustion before further unsupported work.
- Construction solutions can use the battery bootstrap and retain concrete prerequisite batches. Machinery-free commissioning can aggregate units into one operation rather than serializing one panel per day.

## Shared services and maintenance

Industrial automatic batches occupy at least their admission interval (one hour by default); a longer residence delay still controls later output. Their power and shared machinery claims persist during that interval, so automatic robot charging cannot spend that same power. Biological/passive-service flows retain their existing baseline service accounting.

Preventive maintenance immediately protects the covered cohort while its parts are committed. A batch-linked pending lifetime credit is removed if that batch is cancelled and its parts refunded; completion makes the credit permanent. Credits follow moved equipment. Thus cancellation cannot repeatedly refund the parts while retaining free preventive maintenance.

Robots now have a ten-year unmaintained calendar lifetime, covered by the same supplied preventive maintenance as other working infrastructure. Their charge variants share that wear history. Stored solar panels remain exempt from wear.

## Validation

- All **289 tests in 42 files** pass, including the other two games.
- Production build passes. Vite's existing large-chunk warning remains nonfatal.
- Thirteen targeted regressions cover deployment, recharge, power/energy limits, claim continuity, cancellation, transport charge/wear, tank normalization/refunds, immutable type cleanup, construction-tree startup, maintenance cancellation and quadrillion-scale pools.
- The unmodified normal-start Mars campaign executes **3,016 commands**, reaches exactly **25 years**, and replays to the identical final SHA-256. Save/reload and a one-day continuation also match exactly.
- The isolated 1,000-true-believer Mars reference runs **366 days at hourly admission** with no natural mineral reserves available to hide errors. It preserves local mass to roughly 1.5×10⁻⁸ kg and reloads identically. See [reference result](mars-person-true-believer-1000-3600.json). This is a supplied-stock endurance fixture, not a funded settlement campaign.
- [Pool scaling](pool-scale.json): 10,000 normalize/discharge checks take median **63.3 ms for 10**, **52.8 ms for one million**, and **53.6 ms for one quadrillion** identical units. Four or five stock keys suffice. These are primitive timings, not whole-game throughput claims.

## Mars support sizing

The robot change removes its 15 kg commissioning kit. Holding short industrial power claims through an hourly batch adds two conservative return-containment allowances in the current support planner, each a 100 t industrial vessel. Net provision therefore rises by about **200 t per independent site**, rather than falling materially.

| Population | Previous online model | Current model |
|---|---:|---:|
| 1 true believer | 22,150 t | 22,350 t |
| 1,000 true believers | 25,988 t | 26,188 t |
| 1,000 ordinary residents | 30,431 t | 30,631 t |
| 1,000,000 true believers | 5,918,666 t | 5,918,866 t |

These are the planner's provisioned-stock estimates, not measured real-world minimums. The first resident still implies 162 industrial vessels, two chip fabs and an entire maintained industrial/biological loop. That large fixed floor is now a more consequential gameplay problem than robot startup. Smaller appropriate return vessels and a review of the complete-local-industry admission gate are future design work, not changes slipped into this implementation.

## Reproduce

From the repository root:

```sh
npm test
npm run build
npx vite-node tools/mass_payoff_playthroughs/robot-pool-scale.ts
npx vite-node tools/mass_payoff_playthroughs/robot-charge-reference.ts --case 3
npx vite-node tools/mass_payoff_playthroughs/mars-robot-charge.ts
```

`--sizing-only` on the reference generator writes the six sizing cases without running endurance. Other reference cases are available but were not rerun for this change. Historical version-3 forty-year results remain in the previous folder and are not evidence of a forty-year version-4 campaign.
