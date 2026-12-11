# Direct Location inventory Targets

The mixed-cargo measurement is committed (`0e39661`; implementation `46ac969`). This experiment changes production at sites with a `LocationPlan`, following the user's December 10 clarification. It does not add another dependency-request planner.

## Model and loop

A Location has ordered Targets. A Target contains explicit Item quantities per scale, optional minimum quantities, and Maintain / Grow / Once / Reserve mode. Its composition includes both equipment and intermediates. These are ordinary shared inventories, not inventories owned by a Target.

At each production admission:

1. Compute the Target's quantities. Grow advances from installed equipment without an all-items-complete gate; discrete outputs round down and must fit as whole Items. Existing explicit minimums allow bootstrap infrastructure below its proportional threshold.
2. Each locally present actor considers its direct recipes. Match each recipe's outputs to the first applicable Target and rank by proportional output deficit. Pending batch outputs count toward demand, but never become spendable inputs before completion.
3. Try the most deficient recipe using local available ingredients, actor capacity, power, cooling and containment. If it is blocked, try another demanded output. Missing inputs never create requests, imports, actors or recursive build trees.
4. Start an ordinary aggregate ProcessBatch. Inputs leave inventory immediately; completion deposits outputs. Existing cancellation and reservation behavior applies. Construction commitments normally cover at most 30 days of work; one indivisible large build may take longer. There is no per-robot loop.

Supplied preventive maintenance and living processes continue to meet operating demand. At equal Target priority and shortage, repair precedes new construction. Generic dismantling/recycling of working equipment is not selected just because a component is short; broken-robot scrapping remains eligible.

Old `LocationItem` output quantities are ignored at planned locations. Actor enable/disable settings still apply. Grow gas stock now participates in output containment and surplus venting, without becoming a protected input reserve. Once demand counts the whole robot charge family and tank shell families consistently.

The old construction-policy executor remains for sites without a LocationPlan, particularly the unchanged Earth purchasing/business controller used as the experimental control. Manual construction solutions, routes, supply policies and physical recipes are unchanged. This is not a claim that every legacy production entry point has been removed from the application.

## Quantization and feasibility

Inventory ratios are a plausible buffer-control rule, not a proof that every possible composition grows or is deadlock-free. A workable authored composition must meet four conditions:

- Every needed intermediate has an explicit target or an explicit import source. A fab target alone does not request copper.
- Stock targets permit at least one whole downstream build. The old 0.1 fab per scale became eligible at scale 10, but its electronics stock target then was only 25,000 kg against a 255,000 kg build bill. The direct model raises that buffer to 300,000 kg at scale 10, and gives steel/aluminum/polymer sufficient headroom too.
- The site starts with a real seed. Robot construction needs a factory; repairing a broken robot needs a workshop, 5 kg electronics and working construction capacity. An entirely broken, same-age fleet cannot conjure its own first worker. Maintenance, staggered new production and the explicit import route mitigate this; no free robot is granted.
- Flow capacity must cover consumption. Copper is 1.8 kg/day per refinery in the current catalog. The old infrastructure composition embeds 19,424.64 kg copper per refinery: **29.55 years of optimistic replacement production**, even before maintenance or other refinery work. This is a replacement-work bound, not the doubling time of continuously expanding capacity. Imports can bypass the local extraction bottleneck.

Targets are spendable stock, so a larger buffer is not a guarantee that a large project ever accumulates its inputs while smaller jobs consume them. The playthrough checks this empirically. There is no hidden reservation for future unstarted construction.

## Authored compositions under test

`marsIndustryStock` in `data/construction-prefills.ts` explicitly lists steel, electronics, polymer, aluminum, copper, iron, carbon, silicon, alumina, phosphate intermediate, phosphorus, batteries, power electronics, precision parts, offline deployment components and propellant/gas stocks. These values are copied into an ordinary Target; no dependency expansion occurs at runtime.

- **Mars industrial growth:** existing equipment proportions plus explicit intermediate buffers and bootstrap minimums.
- **Mars refining-led growth:** alternative with eight refineries, 1,710,000 kg online solar array and 220,000 kg online radiator per scale. About 44 MW of power/cooling supports eight rated 5 MW refinery lanes plus 4 MW other work. The extra equipment has real construction and upkeep costs. Even its optimistic local copper replacement bound is about 8.95 years; simply adding more refineries has diminishing returns because they and their power supply also contain copper.

The second preset is retained for the recorded playthrough command, not promoted in the Play UI. It is an experiment, not a claim of global optimality. Ore grades, processing rates, robot lifespan and Earth purchase ceilings are not relaxed.

## Completed evidence

[Standard campaign](playthroughs/mars-direct-targets-normal/README.md): normal start to year 25, five actions, 23,649 robots, 1,948 factories, 137 refineries and six fabs. Robot doubling improves to 2.86 years in years 10–15, then slows to 6.17 years in years 20–25. No bootstrap collapse, deaths or passengers. The [refinery-heavy campaign](playthroughs/mars-direct-targets-refining/README.md) shares the identical year-5 save and adds one preset-change action; it ends with only 6,773 robots. Both final runs started normally; no inventory was granted.

The previous mixed-cargo result was 58,825 robots and 4.16-year late doubling. This material regression fails the requested balance acceptance condition. The historical comparison used an older-production year-20 checkpoint, so it is not an isolated code-only A/B. The standard final inventory has almost all robots idle, zero electronics/copper and only 676 kg aluminum despite ample power and steel. Refinery allocation and material throughput remain unresolved; merely increasing refinery proportions performed worse.

`target-feasibility.ts` generates catalog-only quantization and capacity checks. Tests cover absent inputs without upstream requests, alternate feasible recipes, whole-item thresholds, aggregate construction, repair, prevention of working-equipment scrapping, reservation handoff, gas retention and robot/tank-family counting. Final validation: 468 tests in 64 files pass, production build and TypeScript pass. Both command chains and final hashes verify; year-5 saves match; reload and one-day continuation match. Full replay and browser playtesting were not run. Standard run wall time 51.52 minutes; alternative 31.81 minutes. Stop this iteration here rather than extending the tuning cycle.

## Next simplification

The user asked to finish this iteration before further tuning. [Automation simplification and Reduce proposal](automation-simplification-plan.md) identifies the obsolete planner to delete and proposes a shared input-clearing Target mode. Reduce is not implemented in this iteration.
