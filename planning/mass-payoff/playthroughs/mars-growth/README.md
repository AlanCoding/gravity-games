# Orbital reinvestment — first attempt

Executed December 7, 2026, from the unmodified $5B normal start. **No Planet B ending; no Mars residents.** This is an executed financing and industrial-growth experiment, with the existing small Mars seed campaign interleaved. It does not attempt the entire human-support build after diagnosing its missing inputs.

## Result at year 25

| Measurement | Actual result |
|---|---:|
| Cash remaining | $335.17B |
| Operating AI satellites | 6,400 |
| Operating internet satellites | 16,000 |
| AI receipts at final fleet size | $46.752B/year |
| Internet receipts at final fleet size | $11.688B/year |
| Combined receipts at final fleet size | $58.440B/year |
| Starhauler hulls, including occupied/refurbishing | 24 |
| Functioning boosters | 15 |
| Online pads / refurbishment bays / repair units | 16 / 8 / 10 |
| Earth online factories / remaining full-charge construction robots | 256 / 3,904 |
| Recorded manual Earth launches, excluding automatic customer launches | 2,076 |
| Mars freight loads landed | 13 |
| First Mars robot from imported components | Day 1,058.13 (year 2.90) |
| Mars mineral-intermediate robot | Day 7,760.40 (year 21.25) |

Receipts are an annualized final rate, not cumulative revenue or net profit. Satellite prices, launches, fuel, construction and replacement are paid separately. The run expands to 16 boosters; one has failed by the final checkpoint. Robots used to build repair bots explain the difference from the 4,000-robot target.

## Player strategy

1. Use ordinary customer delivery contracts to help finance early factories, robots, arrays, cooling and transport.
2. Buy commercial satellites with earned cash, lift actual manifests into LEO, then reinvest receipts into the next portfolio and more production/launch capacity. There are no free cash or inventory grants.
3. Ship the original charged-robot Mars seed, deploy its arrays locally, and manufacture its first robot. Grow the Earth businesses between subsequent Mars freight groups.
4. Manufacture and commission the real equipment for Mars mineral processing. Land 13 exact loads in total and make another robot through mineral intermediates.
5. Probe the first resident and local chip fab, record actual missing requirements, then maintain the Earth businesses through year 25. Buy and launch replacements for five-year satellite failures.

| Year | Completed investment wave |
|---|---|
| 1.17 | 100 AI / 500 internet satellites; $1.096B annual operating receipts; 3 Starhaulers, 2 boosters, 2 pads, 487 robots, 32 factories. |
| 4.14 | 400 AI / 2000 internet satellites; $4.383B annual operating receipts; 6 Starhaulers, 4 boosters, 4 pads, 976 robots, 64 factories. |
| 9.79 | 1600 AI / 8000 internet satellites; $17.532B annual operating receipts; 12 Starhaulers, 8 boosters, 8 pads, 1952 robots, 128 factories. |
| 17.73 | 6400 AI / 16000 internet satellites; $58.440B annual operating receipts; 24 Starhaulers, 16 boosters, 16 pads, 3904 robots, 256 factories. |

The target portfolios grow 100 → 400 → 1,600 → 6,400 AI units and 500 → 2,000 → 8,000 → 16,000 internet units. The finite final targets are script choices, not world revenue caps. Counts at a wave's completion can be lower than its target because the earlier satellite cohort ages while the other business is being expanded. Solar, cooling, factories and robots grow together; spacecraft and boosters are purchased through ordinary offers. Mars-bound equipment uses actual construction and loading commands.

This attempt leaves refurbishment undersized: eight bays for 24 ships. The subsequent [balanced run](../mars-growth-balanced/README.md) buys 16 bays and finishes the same Mars milestone earlier. It is the current preferred strategy evidence.

## Actual remaining blockers

The first-resident query still requires the shared support industry, including two chip fabs and 162 industrial vessels. This script has delivered only a mineral-processing seed. At the fab attempt, the solver rejects missing local materials and steel-making machinery; cash on Earth does not substitute for those Items on Mars. The exact rejected commands and final support shortfalls are in [result.json](result.json).

The script's serial cryogenic-fill preparation, limited transfer manifests and transfer-window policy remain slow. It does not spend its final wealth on a fully scaled Mars supply campaign, and therefore does not establish a minimum completion time or prove that year 25 is impossible. The next experiment needs to budget and deliver the complete support chain using the expanded industrial base. Chip-fab bills and human-support rules were deliberately left unchanged.

Mandatory passenger hibernation remains an implementation limitation. Its previously estimated $87.92B paid launch-service floor is still a cost under current rules, but the old $31.25B gross-income ceiling has been removed. The new strategy can finance that amount; it has not yet executed those passenger launches.

## Reproduce and verify

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-growth.ts
```

This runs the strategy and then replays every command from a new normal world. [commands.json](commands.json) contains 22,244 commands; [save.json](save.json) is the final importable save. [result.json](result.json) records validation status and final hash. **Every command replays identically from the normal start.** Save/reload and a one-day continuation are identical. Whole-world relative mass error reports zero at planetary scales; that coarse measure is not a claim of exact floating-point conservation for every small operation.

The campaign itself takes 160.5 seconds on this execution host, with replay additional. Four revenue regressions and the complete 293-test suite pass; the production build passes. See [economic assumptions and launch-capacity explanation](../../orbital-economy.md).
