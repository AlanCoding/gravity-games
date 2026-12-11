# Normal-start Mars with standing supply policies

December 8, 2026. Actual 25-year run: **Planet B not complete; no residents**. Final inventory includes **640 charged robots, eight online factories**, and no chip fab. Cash is **$7.217 trillion**. This is evidence about this strategy, not proof that the game is impossible.

## Strategy and automation

Reinvest Earth orbital revenue; buy a working seed and bulk freight; use standing purchase targets, grouped tank-filling policies and finite delivery orders. Expand local robots roughly fourfold per investment round while importing electronics, polymer and metals. Mars copper is extracted from the new low-grade ore with retained tailings. Disable the demonstration refinery's competing automatic work before committing construction.

Growth: 40 robots / two factories at year 16.45; 160 / eight at 22.31; 640 / eight by year 25. Another import expansion was underway at the horizon. Purchases, fills and departures are executed by policies, not repeated manual launch commands.

**404 player-intent submissions: 402 successful, two rejected admission probes.** These comprise 128 supply settings, 58 delivery orders, 170 production orders, 16 construction solutions, 22 commercial toggles, six auto settings, one commercial schedule, one vent policy and two crew probes. 3,110 clock advances and automatically admitted operations are excluded. Navigation and field edits are also excluded: this is a lower bound on UI effort for this particular strategy, not the minimum actions demanded by the game. 404 submissions is still too much repetitive management for the desired idle-game flow.

## Actual blockers

- The chip-fab tree cannot bootstrap its own electronics. This strategy still needs a larger imported electronics seed before committing that tree.
- Two expansion attempts lacked only 648.55 kg and 486.70 kg steel. Accepted queued trees do not reserve every future input against unrelated upkeep; production must maintain a material buffer or replenish the shortfall.
- Bulk growth works, but the controller waits on freight/construction phases and misses business renewal windows. Its satellites have expired by year 25: final orbital income is zero despite substantial remaining cash. This is a controller weakness, not a current income ceiling.
- Strict independent admission still requires roughly **20,583 tonnes of additional equipment and reserves for the first resident** in this saved state. The largest gaps are 148 industrial vessels (14,800 t), two civil-services complexes (2,060 t) and two chip fabs (2,060 t). These are current game planning rules, not a claim of physically necessary minimum mass.
- The new phosphate pathway is available but was not exercised by this strategy. New minerals alone do not complete the support chain.

Queued repeated construction now uses available parallel hosts; this preserves the required worker/service capacity and never accelerates beyond rated throughput. Current-format save loading validates dependencies as an acyclic graph rather than assuming records stay in topological order. These fixes arose from the actual run.

## Evidence and reproduction

`commands.json` records every command and hash. `save.json` is the final state; `result.json` contains validation, action counts, deficit details and policy execution counters. `growth.json` contains intermediate snapshots. The independently replayed seed is a genuine normal-start prefix, not a granted inventory.

Run from repository root:

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-standing-policies.ts --resume-seed --stop-on-error --defer-replay
npx vite-node tools/mass_payoff_playthroughs/standing-report.ts
```

Omit `--resume-seed` to rerun the early strategy too. Final save reload and one-day continuation are identical; recorded mass relative error is zero. All 3,514 commands replay identically from normal start (311 seconds wall time). All 312 tests across 47 files and the production build pass.

The relaxed true-believer admission/game-over design is [a separate draft](../../true-believer-survival-draft.md), not implemented or used to claim completion. Full self-sufficiency remains the Planet B goal.
