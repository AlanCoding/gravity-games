# Concurrent construction and Mars freight

Executed December 7, 2026. Unmodified normal start, current $500,000/day AI balance, 25 simulated years. **Planet B remains incomplete; no Mars inhabitants.** No physics or economic constants changed for this experiment.

## Changes to the strategy

The earlier runner already built quantities greater than one in a ProcessBatch. Its main construction limitation was waiting for each independent batch before considering another. The new `produceMany` submits independent jobs together, divides available robots among them, and advances to the next completion when capacity is occupied. It uses the ordinary compiler and live power/worker claims.

Fuel preparation now divides a launch-sized lot across available repair units. It finishes and ships that lot before preparing the next, because launch propellant consumption can otherwise consume another completed lot waiting in inventory. LOX uses smaller, fully filled Cinderburn shells: pooling multiple partially filled large cryogenic shells would create a full shell exceeding the launch payload limit. Both adjustments obey the existing one-remainder rule.

The mineral seed ships as one 12-load group. Settlement groups grow from four to 32 loads. Mars transfers register pending arrivals rather than immediately waiting 260 days; local descents are processed at arrival while Earth work can continue. The observed maximum is still only one transfer group in flight because preparing the next group takes longer than the voyage.

Satellite replacement no longer advances the industrial expansion counter or silently skips a fleet upgrade. Replacement is attempted between settlement groups. That policy maintains a large AI fleet at the final checkpoint, but still permits business interruptions and has not restored the internet fleet by year 25.

## Actual results

| Measurement | Previous settlement run | Concurrent run |
|---|---:|---:|
| Mineral-to-robot milestone | Year 16.99 | **Year 8.43** |
| Mars loads delivered by year 25 | 25 | **77** |
| Final cash | $7.38T | **$8.46T** |
| Final AI satellites | 0 | **6,360** |
| Final AI receipts, annualized | $0 | **$1.161T/year** |
| Final internet satellites | 0 | 0 |
| Mars inhabitants | 0 | 0 |

Observed concurrency: **18 active fills and three independent construction batches**. The scenario continues to build repeated items using quantities and working lanes; it does not instantiate one job per item. It retains 24 Starhaulers and 16 pads.

## Why it still misses Planet B

The freight policy still attempts to import about 5.63 million tonnes using 193,811 small landing manifests. It completes 64 settlement loads beyond the original 13 seed loads. Even after removing several artificial waits, 24 Earth launch ships and the current transfer preparation policy are grossly undersized for that plan. Cash is not the limiting resource.

It also retains only a small Mars construction workforce. The next meaningful strategy must scale local power, robots and mineral manufacturing, and expand transport continuously alongside it. Independent saved construction-solution branches remain ordered by the existing runtime queue; this experiment changes campaign scheduling, not that dependency representation. Earth recursive procurement also retains dependency-by-dependency preparation. Do not claim every possible source of serial execution has been removed.

Fluid commissioning, the completed human-support installation, passenger preparation and transport remain unexecuted. The missing support inventory still correctly rejects admission. This run does not prove a lower bound on achievable completion time.

The Question has 100 deployed scientific satellites and accumulated 3.1520448e25 operations (about 0.0000003152% of its 1e34 target). This is real progress, not a completion strategy.

## Reproduction and validation

`npx vite-node tools/mass_payoff_playthroughs/mars-parallel.ts --stop-on-error`

[Result](result.json), [commands](commands.json), [final save](save.json), [support program](million-resident-program.json), [freight summary](settlement-manifest-summary.json).

33,360 commands are recorded. Save/reload and one-day continuation are identical; all 33,360 commands replay identically from a fresh normal start. Whole-world relative mass error is zero at planetary floating-point resolution. All 293 tests and the production build pass. No server, commit or push.
