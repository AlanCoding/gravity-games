# Growth-first normal-start campaign — completed through year 25

December 10, 2026. **Planet B is not completed.** This is the industrial comparison, deliberately without passengers after the user's year-18.45 steering toward one large late migration. No resident deaths. Diagnostic checkpoints stay in the repository: the user explicitly rejected adding an incomplete-state browser to the game. The provisional UI and bundled snapshot have been removed.

## Results

| Year | Working robots | Factories | Refineries | Chip fabs |
| --- | ---: | ---: | ---: | ---: |
| 5 | 981 | 20 | 1 | 0 |
| 10 | 1,365 | 175 | 11 | 1 |
| 15 | 7,868 | 769 | 76 | 5 |
| 20 | 25,590 | 1,493 | 152 | 9 |
| 25 | 47,169 | 4,293 | 415 | 18 |

Robot doubling: **1.98 years** during years 10–15, **2.94 years** during 15–20, **5.67 years** during 20–25. Earlier `mars-targets-normal` achieved 2.02, 3.63 and 2.54 years respectively, ending with 71,106 robots, 8,392 factories, 1,059 refineries and 39 fabs. Early workforce growth recovered, but late industrial growth remains below that campaign. These are different campaigns, not an isolated causal A/B test. The construction burst around year 22 did not erase the late slowdown.

## Player controls

**Five successful configuration submissions**, no failed actions and no manual launch toggles:

1. Daily production cadence.
2. Earth orbital-industry construction preset.
3. Existing two-leg Mars service, with the 1,000-robot seed ahead of bulk material rows.
4. Mars industrial Grow Target.
5. Stop further Earth AI-satellite construction-target growth at year 17, matching the earlier fast campaign. Existing orbital business remains.

Action counts exclude navigation and individual field edits, so they are a lower bound on actual UI effort, not five literal clicks. Automatic batches and purchases are not additional player actions. The earlier small passenger-stage ladder was never triggered in this run.

## Actual blockers and freight evidence

- **Mars is short of construction feed, not builders.** 46,479 of 47,169 working robots are free at the final checkpoint. Electronics and native copper stocks are zero. The industry Target requests 74 fabs against 18 present. Displayed multi-million-kg construction shortages refer to batches, not one factory or one fab. Some batches also lack aluminum or steel.
- **The route composition is wrong for critical replenishment.** `requestImport` raises persistent stock targets from construction shortfalls and inserts them into every enabled Earth–LEO route, including Orbital industry. At year 25 the Mars route's same-priority rows put polymer, silicon, aluminum and steel ahead of electronics and copper. They include 14.63 million kg polymer, 86.30 million kg aluminum, 58.24 million kg steel and 28.56 million kg electronics. These are legacy rows, not a reusable critical-import Target.
- **A concrete quote isolates cargo selection from timing.** With frozen year-25 inventories and the next optimal date (year 25.626), the existing route chooses 100,000 kg polymer. A bounded critical-import example chooses 100,000 kg electronics instead, requiring about 117,475 kg methane and 422,909 kg LOX. This is a read-only quote, not a simulated successful delivery. See [freight-quotes.json](freight-quotes.json).
- **Transit constraints remain real in the model.** At exactly year 25 this route has zero payload capacity. LEO holding 27.03 million kg electronics and 1.46 million kg copper does not alone prove a dispatch bug. The wrong cargo choice at a feasible date does demonstrate a management problem. The 80-tonne automatic capacity preference can further narrow departures; it is not a physical requirement. Do not claim instant replenishment or zero travel delay.
- **Earth allocation also needs protection.** At the final checkpoint Earth has zero working ships, 3,456 worn ships and zero electronics; LEO has 9,280 working ships. A late sample at year 21.97 exhausted the 100-million-kg annual electronics seller allowance despite abundant cash. Repair requires electronics too. The earlier multi-year powerless LOX-fill problem is fixed; it is not the explanation for this later shortage.
- **Human completion remains untested here.** No human preparation or migration was attempted. The known large-support admission/containment problem remains unresolved: the proposed retention change was withdrawn because it broke the existing Mars refueling test. Do not interpret an industrial save as a completed or proven permanent-support settlement.

The next correction should give critical replenishment an explicit, bounded, reusable Target and preserve its cargo priorities through both legs, while keeping spacecraft repair/fuel supplied. Generated route rows must not be an independent source of configuration. Separate deliberate scarce-copper growth from avoidable wrong-cargo dispatch. This correction has **not** been implemented by these diagnostic quotes. See the accepted [Production and Routes direction](../../production-and-route-direction.md).

## Changes and validation

[Implementation notes](../../growth-recovery.md): power-aware fill batching, the automatic minimum-payload-capacity preference, and two allocation optimizations that preserve actual age transfer. No tank-model redesign or free supplies.

The campaign starts from `initialWorld()` and resumes only recorded checkpoints. Controller steering and runtime hashes are in [context.json](context.json). Allocation optimizations were checked against a byte-identical seven-day continuation; a complete final-code replay of all 25 years was not run. The [trace audit](trace-audit.json) has no hash-chain gaps. Final save/reload and one-day continuation are identical; reported relative accounted-mass error is zero.

Recorded completed run segments total **93.4 minutes**, excluding discarded partial segments and final validation. Concurrent tests/probes affect timing. The paired seven-day sample improved from 24.94 to 18.96 seconds with identical output. A separate late one-day sample took 0.47 seconds with 38,013 age groups and 820 flights; it is not representative of the busiest months. Production already uses a daily cadence; intervening transport and equipment events still drive computation.

Validation after removing the rejected UI: **442 tests in 62 files pass**, and the production build passes (existing bundle-size warning). No browser playtest, commit, push or server.

## Reproduce / inspect

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-growth-restored.ts /tmp/mars-growth-comparison --industry-only
```

[Five-year snapshots](five-year.json), [doubling times](doubling-times.json), [action counts](action-counts.json), [final audit](final-audit.json), [target deficits](target-audit.json), [support mass estimates](analysis.json), [final save](save.json). Individual year-5/10/15/20/25 saves are retained for checkpoint experiments without repeating the full campaign.
