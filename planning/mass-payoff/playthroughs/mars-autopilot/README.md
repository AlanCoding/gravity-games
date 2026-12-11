# Mars construction autopilot — 25-year campaign

Normal start; 5 submitted configurations, then clock advances only. Planet B did not complete. Final population: 0. No inventories or completion flags were granted.

1. Select daily production batches.
2. Enable Earth orbital-industry construction.
3. Enable the two-leg Starhauler Mars service.
4. Enable Mars industrial construction.
5. Enable Plan B settlement.

These controls exist in the game's Processes view. The action count measures submitted intents; navigation and field edits are excluded. Automatic purchases, fills, launches and counted construction batches add no player actions.

| Year | Robots | Factories | Refineries | Fabs | Residents |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.07 | 0 | 0 | 0 | 0 | 0 |
| 5.01 | 1,000 | 6 | 0 | 0 | 0 |
| 10.02 | 1,934 | 156 | 19 | 1 | 0 |
| 15.03 | 4,719 | 323 | 77 | 3 | 0 |
| 20.04 | 7,450 | 596 | 169 | 6 | 0 |
| 25.00 | 11,571 | 931 | 265 | 11 | 0 |

## Workforce milestones

First observed at the 30-day observation cadence; these are not exact crossing timestamps.

| Robots | Year |
| ---: | ---: |
| 1,000 | 2.87 |
| 2,000 | 11.42 |
| 4,000 | 14.37 |
| 8,000 | 20.29 |

## Actual blockers

See [findings and remaining limitations](FINDINGS.md) for the first-resident admission failure, growth constraints and spacecraft counts.

## Evidence

- [Analysis and actual final blockers](analysis.json), including the largest missing support Items and source purchases.
- [Five submitted configurations and time advances](commands.json).
- [Final save](save.json), [annual snapshots](progress.json), [validation](result.json).
- [Core model and assumptions](../../construction-autopilot.md).

Save/reload and a one-day continuation match. Independent full command replay was not run. The campaign resumed from a checkpoint; its final execution segment took 2037.4 seconds. This is an engine playthrough, not a browser usability test.

Reproduce with `npx vite-node tools/mass_payoff_playthroughs/mars-autopilot.ts 25`, then `npx vite-node tools/mass_payoff_playthroughs/summarize-autopilot.ts`. No server is required.
