# Mass Payoff — a century of play

**All three games reached 100 simulated Julian years (36,525 days). None completed its ending.** The original normal-start command sequences were replayed and continued; game prices, formulas, markets, support rules and objective thresholds were unchanged.

| Objective | Year-100 outcome | Cash remaining |
| --- | --- | ---: |
| [Money Retired](money-retired/README.md) | **0 independently supported residents**; first-certificate deadlock persists | $59.04B |
| [Planet B](planet-b/README.md) | **0 independently supported residents**; first-certificate deadlock persists | $58.521B |
| [The Question](42/README.md) | 18,140 satellites delivered; 18,060 working; **0.0002682%** of the workload | $33.663B |

## What the extra time changed

The computation strategy now **keeps growing and repairing its fleet**, rather than stopping at the original 1,000 satellites. It manufactures new computers throughout the century, delivers an orbital repair workshop and replacement parts, and replaces aging Earth infrastructure using real purchases and launches. Its useful work totals **2.68186026e+28 operations**. The current target is still approximately **372,875.505 times larger**.

The two population strategies maintain the Earth business and retry certification each decade. The first certificate still demands materials obtainable only from an already certified installation. No amount of waiting resolves that rule. Further Mars expansion is suspended at that proven gate; the initial idle outpost's factory eventually becomes broken equipment. These are not claims of a growing century-old Mars colony.

## Recommended direction

[Realistic tuning recommendations](TUNING.md) separates implementation deadlocks from physical constraints and gives numerical examples. User review accepts slower construction with fewer assigned builders/power, capped at the authored maximum rate and with an unchanged material bill. The support/storage proposals need clarification. Keep the computation target while testing expanding industrial capacity; this run kept roughly ten factories, 200 robots and one launch pad. The earlier workload-reduction and economic-handover recommendations are withdrawn as implementation directions. Apply the existing true-believer preference for simpler accommodation consistently.

For this exact executed growth strategy, the illustrative workload checkpoints bracket as follows; these are **counterfactual readings of the accumulated work**, not ending awards or reruns under altered rules:

| Workload | Observed crossing bracket |
| --- | --- |
| 1e+27 operations | After year 20.036 and by year 30.021 |
| 1e+28 operations | After year 60.019 and by year 70.021 |
| 2e+28 operations | After year 80.019 and by year 90.038 |
| 1e+29 operations | Not reached by year 100 |

## Reproduce and inspect

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/century.ts
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/century-report.ts
# Or add --only planet-b, --only money-retired, or --only 42 to century.ts.
```

The computation run and its full replay take several minutes. [Input](input.json) · [Compact results](summary.json) · [Derived tuning numbers and sources](tuning-reference.json). Each objective folder has the full command transcript, a validated importable game save and a player-strategy narrative. Previous short examples remain available [one folder up](../README.md).

All 70,853 commands, including each original transcript, replay from an unmodified starting world to identical final SHA-256 hashes. Exact mass error is **zero micrograms** in every run; save/reload and another day of continuation agree. No policy reported an interruption in the final runs. No browser playability claim is made.

These are bounded, authored strategies, not a global optimization or proof that no imaginable industrial strategy could achieve the computation objective. The support deadlock is a separate catalog-wide reachability result. No suggested world changes have been applied.
