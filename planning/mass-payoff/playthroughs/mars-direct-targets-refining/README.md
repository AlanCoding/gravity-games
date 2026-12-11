# Direct Location Targets — refinery-heavy Mars campaign

Completed 25 years from a normal start. Industrial growth only: no passengers, deaths or Planet B completion. One recorded composition change at year 5; the year-5 save is byte-identical to the standard run.

| Measure | Result |
| --- | ---: |
| Robots | 6,773 |
| Factories | 369 |
| Refineries | 205 |
| Chip fabs | 3 |
| Robot doubling, years 20–25 | 4.91 years |
| Submitted actions | 6 |
| Simulation wall time | 31.81 minutes |

Actions count submitted configuration intents, excluding navigation, field edits and clock advances. This is a UI effort lower bound, not a proof of the minimum possible strategy.

The larger refinery/power composition performs worse: do not promote it as the default. Extra infrastructure has real electronics and maintenance costs. Late observations remain electronics-starved despite copper stock. This experiment does not demonstrate that more refineries alone solve growth.

## Reproducibility and validation

See `commands.json`, immutable five-year saves, `five-year.json`, `doubling-times.json`, `direct-audit.json` and `target-audit.json`. Every command hash links to the next, and the final save hash matches both the final command and result. Save/reload and one-day continuation are identical. Full command replay was not run. Standard-run relative mass error is zero; the alternative is approximately 2.1e-16.

Final runtime: 468 tests across 64 files pass; production build and TypeScript check pass. Build retains its existing large-chunk warning. No server, push or new refactor commit. The older recursive automation remains on Earth; deleting that duplication is proposed in [the simplification plan](../../automation-simplification-plan.md). `Reduce` is a proposal, not an implemented mode.
