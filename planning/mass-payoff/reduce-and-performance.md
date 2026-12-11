# Reduce Targets, repair priority, and simulation performance

Implemented December 10, 2026. No commit, push, server, or save migration.

## Model

`TargetMode` now includes `{ kind: 'Reduce', scale: number }`. Its composition specifies maximum stocks rather than desired outputs. Earth uses `{ 'worn-starbarge': 0 }`, ahead of industrial Grow. It selects ordinary processes with positive net consumption of the named input. Repair still requires its normal materials, robots, power and time. No dependency requests, new repair machinery or free repairs were added.

Inputs already consumed into a ProcessBatch no longer count as stock. Canceling that batch returns them and leaves the Target enabled. Reduce can select a configured scrapping fallback if repair is infeasible. Net-zero recipes do not qualify. Priority applies to newly available capacity; existing construction is not canceled or paused. Reduce is a Location Target, not a route delivery mode. Charging remains the existing energy mechanism; this change does not invent battery Items or a new charging process.

The growing-freight setup includes this Earth Target. Existing Earth plans have a **Prioritize Starhauler repair** button. Targets retain their existing enable/disable and ordering controls. The generic `createReduce` API and recorded `reduce-target` command accept other compositions; a general cap editor is not added here.

## Actual Earth-backlog comparison

Both branches start at the saved year-12.217659 checkpoint, with 1,311 worn Earth Starhaulers. Each advances 180 days. The only intervention is one added Reduce Target.

| Measurement | Control | Reduce first |
|---|---:|---:|
| Worn ships remaining in Earth inventory | 1,594 | 903 |
| Repairs admitted during the interval | 0 | 973 |
| Ships currently in repair at the end | 0 | 71 |
| Mars robots at the end | 4,558 | 4,558 |
| Additional configuration actions | 0 | 1 |
| Wall time, including sampling/validation | 18.32 s | 24.00 s |

Repair admissions are not labeled completed repairs. Counts come from daily observations of ordinary repair batches; these repairs last at least 14 days. New wear continues arriving, so clearing 973 inputs does not mean the backlog must drop by exactly 973. Working ships do not accumulate on Earth: existing routes take them. This demonstrates allocation improvement, not elimination of the whole backlog or a longer-term Mars growth improvement.

Both final saves reload identically and produce identical one-day continuations. Relative global mass error is approximately 2.07e-16. Full normal-start replay was not repeated. Commands, series, saves and validation are in [the comparison folder](playthroughs/reduce-performance/README.md).

## Performance changes

- Memoize owned/projected quantities, Target amounts and process demand within one Location admission pass. Invalidate after each successful admission; no cache survives simulation events.
- Index recipes by actor and ID for the pass. Do not repeatedly sort unchanged candidates after failed admissions.
- Skip tank parsing for ordinary Item IDs, and scan only tank variants when counting contained fluid or tank-shell families.
- Skip reservation stock copies when no active reservation exists.
- Skip service-operability work for Items that provide no services, and reject impossible construction before a 60-iteration throughput search.

No time-step change, approximation of inventories, altered tank accounting or rounding of event times was needed.

Isolated 30-day benchmark from the same year-12.217659 save:

| Measurement | Before | After |
|---|---:|---:|
| Engine wall time | 6.374 s | 2.878 s |
| Through the recorded command path | 6.281 s | 2.797 s |
| Engine seconds per simulated year at this workload | 77.61 | 35.04 |

That is **2.22× faster**. The complete final serialized state has the same SHA-256 before and after: `4bb976c73ebb289182d7f2a931e6f3b50a0c887decc35e575a8e4e2917d33167`. These timings are unprofiled single paired measurements, not statistical confidence intervals or a projection for a million-person city.

Separate one-day call-count probe at the common year-10 checkpoint:

| Function | Before | After |
|---|---:|---:|
| `tankInfo` | 292,855 | 42,022 |
| `contents` | 101,188 | 5,444 |
| `available` | 1,558 | 1,558 |
| `settle` | 27 | 27 |

Counts use V8 precise coverage; its wall time is not a valid performance comparison. The after probe precedes only the final construction-rate early rejection. The huge original count represented repeated decoding while evaluating candidate demand, not that many physical tanks or simulated operations.

A separate **year-25 checkpoint** with 23,649 Mars robots takes **54.289 seconds for 30 days**, or 57.387 seconds through commands. Raw and command final saves match. This is a different workload, not a before/after speedup comparison. Its one-day probe invokes `settle` and automatic production **145 times**, `available` 4,094 times and route dispatch 580 times. That is about **11 minutes per simulated year at this workload**, still too costly for casually extending to 50 years; growth could make it worse. The next optimization should avoid running the entire settlement/scheduling loop for every unrelated event, alongside indexing age records. Merely changing the daily production boundary will not remove intermediate completion and wear events. See `benchmark-year25.json` and `call-counts-year25.json` in the comparison folder.

Remaining costs: `available` repeatedly reconstructs free stock and claims; event selection scans all wear cohorts; the settlement loop revisits blocked automation at unrelated events. The small checkpoint already has 5,205 wear cohorts; the year-25 checkpoint has 31,809. Inventory quantities are scalar, but historical age records and repeated scans are not. Next candidates are per-location availability indexes, indexing next wear events, coalescing truly equivalent wear cohorts, and retrying blocked work only after relevant changes. Equal Item type alone is not enough to merge different remaining lifetimes. These further changes are not implemented.

## Aluminum on Mars

The tested Mars base is short of **refined aluminum**, with zero on hand at the end, while power and cooling have spare capacity. This is a genuine current material constraint, not proof that aluminum is the only limit throughout growth.

The existing game chain is **natural anorthite → alumina → aluminum**. Mars has anorthite in its natural inventory, with no separate mining/gathering cost. The authored refinery rates are 3.302 tonnes alumina/day for extraction and 0.540 tonnes aluminum/day for electrolysis. Both compete for the same refinery pool with other recipes. Even assigning all 38 final refineries optimally to these two steps gives only about 15.7 tonnes Al/day before other constraints. These are game-catalog rates, not a newly validated industrial estimate.

Current construction bills strongly demand Al: a 1-tonne radiator uses 900 kg, a 1-tonne solar array uses 590 kg, and a 500-kg robot uses 180 kg. Thus stock can stay empty despite imports and local production. All relevant intermediates must remain explicit in the Location composition; automation does not invent upstream requests.

Steel is not an automatic substitute in the current fixed recipes. Steel-heavy structural variants could reduce aluminum demand, with different mass and performance. That would be an explicit catalog/design change, not an inventory substitution rule. No material bills or refinery rates were changed in this iteration. The next balance experiment should measure local Al throughput and composition allocation before simply constructing more power supply.

## Validation and limits

480 tests across 66 files passed after the main changes. Following the final construction-rate early exit, 21 focused repair/robot-energy tests passed and the TypeScript + production build passed. The final performance benchmark still produced the identical reference save. The build retains its bundle-size advisory. No browser playtest or 50-year/Planet B run was performed. Whole-methane-tank distortion of freight ratios remains outside this change.
