# Mars: specialist imports versus local reinvestment

December 7, 2026. **Neither executed strategy reaches Planet B or admits its first resident.** Local reinvestment grows the industrial base faster after its larger seed arrives. The authored Mars resource inventory also rules out completely closed growth to the current support target: copper and phosphorus must be imported.

## Controlled starting point and actual results

Both campaigns execute the same paid normal-start Earth industry and 13-load Mars mineral seed. The first mineral robot is built at year 8.43. No inventory, funds, time or people are granted. All physical commands remain in the replay trace, including the normal-start prefix of the resumed local trial.

| Measurement | Recurring specialist imports | Larger seed, local reinvestment |
|---|---:|---:|
| Additional cargo after shared mineral seed | 305 t | 480 t |
| Additional supply policy | 80 t bootstrap, then five 45 t shipments | One 480 t bootstrap package |
| Final simulated year | 25.00 | 19.45, stopped after growth stalled |
| Mars construction robots | 368 | 368 |
| Mars online factories | 19 | 19 |
| Mars array units | 206,000 | 368,000 |
| Mars refineries | 2 | 2 |
| Completed chip fabs | 0 | 0 |
| Total Mars loads landed | 26 | 29 |
| Residents / ending | 0 / none | 0 / none |
| Cash remaining | $6.19T | $1.84T |

The local branch reaches 368 robots at year 19.44; the import branch reaches them at year 24.90. This is not an equal-capital comparison: the local branch receives 175 t more initial material. Neither script continuously maintains the Earth business during extended Mars construction, so final orbital revenue falls to zero. Existing cash is still ample.

## Strategy 1: keep importing specialist inputs

Ship an 80 t bootstrap package with electronics, polymer, graphite, copper, some initial steel/aluminum and gas shells. Thereafter ship 45 t packages: 20 t electronics, 10 t polymer, 10 t graphite and 5 t copper. Manufacture bulk steel, storage, batteries, robots and factories locally. Reinvest in roughly doubling the robot workforce and supporting factory/refinery capacity.

Observed workforce checkpoints: 23 → 46 → 92 → 184 → 184 → 368. A robot is incorporated into repair infrastructure, explaining 23 rather than 24 at the first completed checkpoint. The repeated 184 checkpoint records a real carbon-input blockage, not successful exponential growth.

The strategy makes meaningful local production possible with far less imported mass than the former full-installation freight plan. But waiting for each transfer window slows reinvestment. By the final checkpoint, graphite and polymer shortages prevent additional robots, cooling, arrays and refinery expansion. The 45 t packet is a trial choice, not a demonstrated sufficient or optimal supply rate.

## Strategy 2: use a larger seed to grow locally

The 480 t package contains 285 t electronics, 70 t polymer, 80 t graphite, 10 t copper, 20 t steel, 5 t aluminum and 10 t gas shells. It aims to bootstrap the first chip fab while building robots, factories and industrial gas storage locally.

The original attempt spent the remaining years on 13,258 small gas shells with two factories. The revised strategy prioritizes factories and large industrial vessels before the fab attempt. That enables 23 → 46 → 92 → 184 → 368 robots, with faster reinvestment than waiting for separate shipments.

It still exhausts parts of its seed before closing carbon, polymer and electronics production. The final plans expose missing graphite/carbon, polymer and the water/hydrogen-processing chain; refinery construction is short of polymer, and the fab is unfinished. The strategy does not establish atmospheric CO₂ capture and the complete carbon/hydrogen chain early enough. This is a strategy limitation, not a claim that carbon or hydrogen are absent from Mars: the authored atmosphere contains carbon and the surface contains water.

The local run stops at year 19.45 because its next growth round makes no progress. It does not simulate the remaining 5.55 years or establish that a corrected strategy could not use them.

## Catalog constraint on the final objective

The [resource audit](resource-audit.json) sums the element content of the actual million-resident support program and compares it with the initial Mars surface and atmosphere inventories.

- Required phosphorus: **37,074.29 t**; authored local stock: **zero**.
- Required copper: **173,055.65 t**; authored local stock: **zero**.
- Combined imported-element floor for this authored program: **210,129.94 t**, averaging **8,405.20 t/year** over 25 years.

This is a floor for the current support program, not a universal physical lower bound. It excludes passenger/transport hardware and allows elements to arrive inside equipment as well as as raw material. Copper/phosphorus already brought in the seed and ships contribute toward it. Even perfect recycling cannot create the missing elements.

The amount is roughly 3.55% of the program's 5.919-million-tonne provision. Bulk local production can therefore greatly reduce imports, but tens of tonnes per transfer window are much too small. Purely local closed growth cannot satisfy this specific program from the authored initial resources.

**This identifies missing game-world content, not real Martian geochemistry.** The provisional electronics composition is 20% copper and 5% phosphorus by mass, and the support sizing includes conservative buffers. Those content choices materially drive these figures; no mineral resources or bills were changed in this investigation.

## Recommended direction

Use local reinvestment for steel, aluminum, silicon, structures, robots and power, with a sustained import stream for unavailable elements and early electronics. Establish carbon capture and water processing before consuming the seed buffers. Scale factories and industrial tanks before asking the construction solver for a large fab. Keep transport and business replacement active alongside that work.

Separately, review whether the Mars mineral catalog should include copper- and phosphorus-bearing resources, and review the provisional electronics composition. Those are content decisions, not a reason to weaken conservation. Until then, a continued import connection is a genuine model requirement.

No claim of Planet B feasibility or 25-year completion is made from these partial campaigns.

## Simulation defect found and fixed

A delayed automatic recipe could reuse a different recipe's occupied machine capacity after that other recipe ran out of feed. One plasma plant could then have two simultaneous full claims, causing `Equipment overallocated`. Capacity reuse is now restricted to the same recipe's own pipeline; unused fractional capacity remains shared. Two regression tests cover switching recipes with unfinished material and fractional sharing, including reload continuation. Error messages now identify the item, location, owned amount and claimed amount.

## Evidence and reproduction

- [Import result](critical-imports/result.json), [commands](critical-imports/commands.json), [save](critical-imports/save.json), [growth](critical-imports/growth.json).
- [Local result](local-growth/result.json), [commands](local-growth/commands.json), [save](local-growth/save.json), [growth](local-growth/growth.json).
- [Initial storage diagnostic](local-storage-diagnostic.json).

Commands from repository root:

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-strategies.ts --stop-on-error
npx vite-node tools/mass_payoff_playthroughs/mars-strategies.ts --local-growth --stop-on-error
# Reproduce the recorded local branch from its retained, normal-start-derived checkpoint:
npx vite-node tools/mass_payoff_playthroughs/mars-strategies.ts --local-growth --resume-local --stop-on-error
npx vite-node tools/mass_payoff_playthroughs/mars-resource-audit.ts
```

The checkpoint resumes a fully recorded normal-start command prefix, not a fixture grant. The local run's reported execution time covers its resumed suffix only. **Both complete histories replay identically from the normal start: 14,772 import commands and 8,724 local-growth commands.** Both saves pass reload and one-day continuation. Full suite: **295 tests / 44 files pass**; production build passes. No commits, pushes or servers.
