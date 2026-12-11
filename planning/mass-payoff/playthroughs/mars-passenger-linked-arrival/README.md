# Linked-policy passenger delivery — completed checkpoint experiment

**100 awake passengers reached Mars at year 17.80360, and all 100 remained alive for 39.99 more days.** No hibernation, inventory grants, clock edits or manual flight commands.

The existing two-leg route architecture was used: Earth → LEO, then Starhauler LEO → Mars surface. Nine onward flights carried eight groups of 12 and one group of four. Each group carried a full 400-day onward provision kit. A LEO Reserve released to the Earth passenger Once target; completion of that first leg passed the protected stock to the onward Once target. Both finite targets completed.

## Provenance and actions

The frozen source is the genuine normal-start year-15 city in `../mars-logistics-lab/industry-before-passengers.save.json`. Its hash matches command 186 in the original `../mars-targets-normal/commands.json`; 4 configuration actions produced that prefix.

This experiment used **15 additional successful configuration actions**, zero rejected actions, and 152 clock-advance commands. The resulting lineage has **19 configuration actions**. Counts represent submitted intentions, excluding navigation and field edits. This is a diagnostic strategy, not a minimum-action claim.

The diagnostic deliberately stopped industrial expansion and competing automatic jobs, retained the existing freight routes, prepared support for 100 residents, and configured the passenger sequence. Subsequent actions re-enabled required Mars factory/refinery recipes, supplied LEO sulfur through its existing Earth freight route, and reapplied the human-preparation template after its missing-recipe fix.

The development runs in `../mars-passenger-linked` and `../mars-passenger-linked-recovery` were interrupted to fix observed failures. The latter first reached 100 residents in LEO but exposed an empty-shell reservation ID bug. The successful continuation restarted from the earlier **pre-release** checkpoint; it did not repair or migrate that invalid interim save. No physical inventories were edited. **This is not a fresh final-code replay or a new 25-year campaign.**

## Fixes exercised

- Reserved inputs cannot be consumed by unrelated jobs or routed elsewhere.
- A handoff retains the successor's claims while it waits, including during the first passenger flight.
- Filled shells count toward maintained shell inventory; an entire vessel target need not remain empty.
- Construction requests extra feed when existing material is reserved for another policy.
- Human preparation selects support recipes before arrival, including food production in its owned bioreactor.
- Gas and empty-shell claims survive save/reload under valid Item IDs.

The actual onward flights departed about 2.46 days after the nominal opportunity. Separate tests cover day-31 launches and the smooth payload penalty; this run alone is not an off-window flight test.

## Final checks

- identical save/reload and identical one-day continuation.
- Mass-accounting relative discrepancy: `0` at stored floating-point precision.
- Game over: none. Planet B: not achieved; there are 100 residents, not one million.
- Final state: year 17.91307; 6,989 Mars robots. Growth was disabled for the diagnostic, so this is not a doubling-time measurement.
- Final continuation wall time: **413.6 seconds** (about 6.89 minutes), starting around year 16.76. This includes concurrent development/test load and is not a controlled benchmark or the total runtime of all interrupted attempts.
- Full tests: **439 passing / 61 files**. Production build passes with the existing bundle-size advisory. No browser playtest, commit, push or server.

Final Mars stocks include 9654.03 kg food, 54175.00 kg liquid water and 649922.80 kg contained gaseous oxygen. These are observed stocks, not estimates of long-term self-sufficiency.

## Remaining limits

The departure penalty is an authored smooth fixed-duration game envelope, not a calibrated trajectory solver. It preserves the provisioned travel time and trades additional fuel against physical payload capacity. See `transfer-envelope.json` and [model documentation](../../linked-target-policies.md).

The passenger prefill reserves one craft and a full fuel load in newly configured services; additional flights use the same standing fleet/fuel supplies. This historical configured checkpoint requested its earlier rated-payload fuel buffer. A reserve cannot guarantee stock that never arrived. Ordinary freight/supply Maintain settings remain configured after the passenger Once targets finish and can be edited separately.

A fresh normal-start replay with the final templates, continued exponential growth and staged increases toward a million permanent residents remains unproven. The UI controls compile but have not been manually playtested.

Artifacts: `commands.json`, `events.json`, `save.json`, `result.json`, `lineage.json`, `target-audit.json`, `transfer-envelope.json`.

Reproduce the successful checkpoint continuation:

```sh
npx vite-node tools/mass_payoff_playthroughs/passenger-linked.ts /tmp/mars-linked-check planning/mass-payoff/playthroughs/mars-passenger-linked/save.json prepare
```
