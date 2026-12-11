# Simulation scaling and completion check

Measured December 7, 2026. **Large quantities are inexpensive; distinct inventory types, repeated automation attempts and independent support installations cause substantial slowdown. No normal-start ending has yet been demonstrated.**

## Measurements

Node v22.13.0, AMD Ryzen 7 PRO 7840HS. Three samples per case, median shown. Each sample starts from a cloned seed, advances ten days (thirty for the actual campaign), and checks exact mass conservation. Initial fixture creation and the outer clone are outside the timed interval; the public command's own atomic clone and cleanup are included. Warm-up is separate. These are headless simulation timings, not browser frame-rate measurements.

| State | One-day commands: ms / simulated day | One bulk command: ms / simulated day |
| --- | ---: | ---: |
| Fresh game | 0.151 | 0.038 |
| 100 additional robots, one quantity/cohort | 0.088 | 0.031 |
| 1 billion additional robots, one quantity/cohort | 0.139 | 0.040 |
| 1 quadrillion additional robots, one quantity/cohort | 0.081 | 0.024 |
| 100 distinct remainder tank types | 0.142 | 0.043 |
| 1,000 distinct remainder tank types | 0.927 | 0.410 |
| 10,000 distinct remainder tank types | 23.580 | 7.881 |
| 10 blocked production instructions | 1.326 | 0.665 |
| 100 blocked production instructions | 6.581 | 3.558 |
| 1,000 blocked production instructions | 66.518 | 35.869 |
| 1,000 supported residents, one certificate | 1.908 | 1.702 |
| 1 million supported residents, one certificate | 3.642 | 3.719 |
| 100,000 supported residents, 100 certificates | 151.800 | 147.598 |
| 100,000 supported residents, one certificate | 2.724 | 2.592 |
| Actual century Earth save, 7,000 residents | 18.893 | 17.904 |
| Same save with instructions/schedules disabled | 7.703 | 7.084 |

Sub-millisecond differences are timing/JIT noise, not evidence that larger quantities are faster. Robot quantities share the same inventory entry and wear cohort. They are idle in this benchmark; this does not measure a quadrillion independent jobs. Remainder fixtures use distinct immutable fills of 1–10,000 micrograms, one whole vessel per type. Support fixtures explicitly provision their stock, including whole-tank rounding surplus; they are performance fixtures, **not acquired campaign assets or completion evidence**.

At 10,000 remainder types the serialized save is 967 kB. A full conservation audit alone takes 47.9 ms; serialization takes 5.7 ms, hashing 6.3 ms and cloning 8.5 ms. This confirms that distinct records and repeated scans matter more than the magnitude of a bigint quantity. Used-up dynamic definitions already have cleanup; live distinct fills still need efficient indexing.

The support comparison is about 56× for equal population. It changes batch scheduling and rounding as well as record count, so it is **not** evidence that arbitrary existing certificates can safely be merged. Pending outputs, exact carries, stock, population and replacement timing must survive any grouping implementation.

[Raw timings, ranges and state sizes](results.json) · [Benchmark source](../../../tools/mass_payoff_playthroughs/performance.ts)

## Why century runs take minutes

A separate CPU profile advances the actual saved Earth campaign by 100 daily commands, with the campaign's two state hashes and full conservation accounting per command. It takes **2.434 seconds**. The following inclusive sampled times overlap and must not be added:

| Work | Sampled time in the 100-day run |
| --- | ---: |
| Public command / atomic execution | 2,116 ms |
| Available-inventory calculation | 849 ms |
| Production instruction retries | 717 ms |
| Support advancement | 630 ms |
| Transport schedule dispatch | 484 ms |
| Full-state hashing | 151 ms |

The engine visits daily boundaries and repeats availability, power, production and transport checks. Availability builds a ledger after scanning job reservations and support floors. Automation repeatedly attempts work even when nothing relevant has become available. Disabling automation cuts the actual save's measured time by roughly 59%, though that is an experiment, not a usable strategy change. Long-lived support also advances daily even in a single large time command.

Extrapolating the measured **18.9 ms/day** gives about **11.5 minutes per century** before campaign decision logic, audits and replay. The profiled audited rate extrapolates to about **14.8 minutes**, with a separate full replay requiring more time. These are constant-state projections, not newly timed full-century runs; growing inventories, flights and jobs can change the rate. The observed long runs are therefore consistent with real simulation cost, not just output writing or the replay harness.

The browser currently limits each advance to 300 events, not a wall-clock budget. At these costs, sufficiently fast forward can still block a frame. DOM rendering and save compression add costs not measured here.

[Profile summary](profile-summary.json) · [Raw CPU profile](century.cpuprofile)

## Optimizations to prioritize

1. **Reuse availability and function budgets until their dependencies change.** Index reservations by location/item and cache parsed immutable tank definitions. Invalidate on actual inventory, allocation, support or equipment changes; do not carry stale views across mutations.
2. **Wake blocked automation when a relevant dependency changes or its deadline arrives.** Preserve priority order and re-evaluate after each successful action. Timed arrivals, market replenishment, launch windows and repairs must still wake it.
3. **Group identical process cohorts.** Counts already aggregate well. Equivalent support processes should share calculations where exact carries, pending outputs and replacement phases permit. Existing certificates with different state cannot simply be combined. Keep full/empty tank counts aggregated and partial fills exact.
4. **Bound browser work by elapsed milliseconds, and consider a worker.** This protects interaction even when fast forward cannot keep up. A worker alone does not reduce simulation time. Keep progress reporting and checkpointed replay for long test runs.

These are recommendations, not implemented engine changes in this follow-up. No rounding of material quantities, fractional robots, skipped wear or faster-than-rated construction is needed. A performance refactor should compare exact final state against the current executor on scheduling, failure, support and transport cases.

## Can it complete?

**Not yet proven.** The three preserved normal-start century campaigns completed zero endings. They predate the paused-crew fix; they are not silently relabeled as current-rule replays.

This follow-up ran a real continuation of the Earth save under the fixed pause rule:

- Leave the three enormous old projects paused, retaining all their committed input ledgers.
- Use released robots to restore a modest workshop: 32 free factories and 500 tonnes of site solar arrays.
- Build and admit another 1,000 true believers through actual purchases and production, then run their support for another year.
- Result after **5.322 additional years**: **8,000 supported residents**, 8,903 free construction robots, 32 free factories and **$10.538 billion** cash. No ending.
- **1,707 public commands replay identically** from the preserved save, zero micrograms of mass error after every command, identical save/reload and unchanged materials in all three old paused projects.

This proves recovery from the crew lock and additional sustainable construction, not global industrial takeoff. It also uses a recovery controller that deliberately leaves old paused work alone, rather than attempting to restore all its missing hosts immediately.

| Objective | Concrete remaining blocker / unproven step |
| --- | --- |
| Money Retired | Support must cover all conserved population groups, initially 8.2 billion people. 8,000 is far short. The controller still purchases much feed; scalable local manufacturing, replacement and affordable support expansion have not been demonstrated. The conservative 1,000-person template repeats substantial capital and standby capacity. |
| Planet B | The prior Mars run processed local fayalite, but the next robot tree failed on steel / robot-repair-factory availability. The controller stopped local expansion there. A maintained seed covering the entire metal, electronics, chemical, power and repair chain is still needed before reaching one million supported Martians. |
| The Answer | The prior fixed 128-factory policy accumulated 3.9924 × 10²⁷ / 10³⁴ operations: 0.000039924%. It delivered 12,570 Question satellites but had only 1,344 working at the end. Mineral-to-computer industrial replication, parallel transport and adequate replacement production remain unproven. More years at this plant's scale is not a practical completion strategy. |

The local solution search is bounded (5,000 candidates / depth 32), so a failed search is not proof that no physical build path exists. Missing industrial seed, a weak controller and an unreachable recipe need to be distinguished in the next objective-specific tests. The runtime also lacks several remote/low-thrust routes. None of these results establishes that every possible player strategy fails.

[Recovery result](recovery/result.json) · [Replayable commands](recovery/commands.json) · [Importable recovery save](recovery/save.json) · [Recovery controller](../../../tools/mass_payoff_playthroughs/recovery-check.ts) · [Historical century reports](../playthroughs/growth-century/README.md)

## Reproduce

Run from the repository root; these commands do not start a server:

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/performance.ts
node --cpu-prof --cpu-prof-dir=/tmp --cpu-prof-name=mp-current-performance.cpuprofile node_modules/vite-node/vite-node.mjs tools/mass_payoff_playthroughs/performance.ts --profile
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/recovery-check.ts
npm test -- src/games/mass-payoff tools/mass_payoff_playthroughs
npm run build
```

The recovery runner writes its result/save/commands before replay, then marks the result `identical` only after verification. Its starting state is the linked century save, not a fresh initial world; use this runner rather than the generic fresh-world replay command.

Validation for this follow-up: all 16 benchmark cases conserved mass; the recovery replay passed; all 149 Mass Payoff/harness tests passed; production build passed (existing bundle-size warning). The two new tools also passed a strict TypeScript check using the host's Node type declarations, which are not installed in this repository. No engine behavior or game targets were changed, and no server, commit or push was started.
