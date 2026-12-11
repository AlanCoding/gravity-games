# Fresh normal-start linked-policy campaign — 25 years

Completed December 9, 2026. **No Planet B; zero Mars residents; no deaths.** This is a fresh `initialWorld()` run using the linked Reserve/Once policies and flexible departure envelope, with no grants or runtime rule changes. Industry Grow remains enabled throughout. The stronger comparison is [seed-first continuation](../mars-linked-seeded-normal/README.md).

| Year | Working Mars robots |
| --- | ---: |
| 5 | 10 |
| 10 | 15 |
| 15 | 13 |
| 20 | 6 |
| 25 | 6 |

Final infrastructure: four factories, zero refineries or chip fabs. Effective robot doubling over years 5–10 is 8.55 years; subsequent intervals decline or remain flat. This is not sustained exponential growth.

## Strategy and actions

Four initial submitted configurations: daily production, Earth orbital construction, the normal Mars starter freight service, and Mars industry Grow. Human-preparation requests increase through 100, 1,000, 10,000, 100,000 and 1,000,000 people. Each successful stage attempts a linked awake passenger service with 400-day onward provisions. The first stage starts at year 15 because industry never reaches the preferred 5,000-robot threshold. The first stage also removes the LEO ship-inventory demand from Mars freight, adds sulfur, and stops Earth electrolysis/liquefaction from spending breathing oxygen.

**17 attempted configuration actions: 15 successful, two rejected.** There are 305 clock advances, excluded from the action count. This counts submitted intents, not individual UI clicks or an alleged theoretical minimum. Automatic jobs and purchases are not manual actions.

The year-20 passenger setup was rejected for oxygen containment. The controller checkpointed and was resumed with rejection recording so the remaining five years could complete; it did not edit inventory or change game rules. The year-22 attempt also failed. See `stages.json` and `commands.json`. The original stop is retained in `year-20-stage-rejection.json`.

## Observed blockers

- The starter pack prioritizes million-kg electronics and polymer buffers ahead of the 1,000-robot seed. Late seed arrival also delays freight expansion that keys off Mars workforce size.
- Removing the hard departure cutoff allows physically feasible but poor flights. A flight present in the year-15 save carries **318.56 kg steel while consuming 1,200,000 kg propellant**, departing at phase day 623 (157 days before the next nominal opportunity). This is a sampled actual manifest, not an average. There is no minimum useful-payload policy.
- Larger passenger setup can fail immediately on compatible oxygen containment. This is not a delivered population or a demonstrated shortage of money.
- Final Earth availability is zero working and 34 worn ships, versus 28 working in LEO and 22 on Mars. These are snapshot counts, not proof of permanent repair deadlock.

The improved run and isolated experiments distinguish these controller choices from the deeper filling and target-admission defects.

## Evidence and validation

`commands.json`, `save.json`, `year-*-save.json`, `five-year.json`, `doubling-times.json`, `final-audit.json`, `analysis.json`, `departure-samples.json`, and `action-counts.json` are local evidence. Five-year observations are reconstructed from immutable saves by the analysis tool. Support installation masses in `analysis.json` are authored game requirements, not estimates of real physical necessity.

Runtime was approximately **461 seconds total** across the two segments (277 seconds to year 20, 184 seconds thereafter). The result file reports only the resumed segment. This was not an isolated performance benchmark.

Mass checks passed on every command; final stored-precision relative error is zero. Save/reload and one-day continuation match. An independent full replay was not run. All 439 tests in 61 files and the production build passed during this investigation. No commit or server.

Reproduction:

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-linked-normal.ts /tmp/mars-linked-normal
npx vite-node tools/mass_payoff_playthroughs/mars-linked-analysis.ts /tmp/mars-linked-normal
```
