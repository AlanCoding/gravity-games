# Direct Location Targets — standard Mars campaign

Completed 25 years from a normal start. Industrial growth only: no passengers, deaths or Planet B completion. Five submitted configurations; no manual production interventions.

| Measure | Result |
| --- | ---: |
| Robots | 23,649 |
| Factories | 1,948 |
| Refineries | 137 |
| Chip fabs | 6 |
| Robot doubling, years 20–25 | 6.17 years |
| Submitted actions | 5 |
| Simulation wall time | 51.52 minutes |

Actions count submitted configuration intents, excluding navigation, field edits and clock advances. This is a UI effort lower bound, not a proof of the minimum possible strategy.

## Five-year observations

| Year | Robots | Factories | Refineries | Fabs | Robot doubling over preceding five years |
| --- | ---: | ---: | ---: | ---: | ---: |
| 5 | 978 | 19 | 2 | 0 | — |
| 10 | 1,292 | 120 | 9 | 0 | 12.45 years |
| 15 | 4,346 | 286 | 18 | 2 | 2.86 years |
| 20 | 13,487 | 1,229 | 97 | 4 | 3.06 years |
| 25 | 23,649 | 1,948 | 137 | 6 | 6.17 years |

## Actual limits and comparison

The earlier mixed-cargo continuation reached 58,825 robots with 4.16-year doubling over years 20–25. This result is materially worse (about 60% fewer robots). It does not meet the user's condition for declaring the balance satisfactory. These new runs start normally; the historical result continued an older-production year-20 checkpoint. Thus this is a campaign comparison, not an isolated code-only A/B test.

The year-25 inventory has 23,626 free robots, no broken robots, 1.26 GW spare power and 14,888 tonnes steel, but zero electronics, zero copper and only 676 kg aluminum. A robot needs 25 kg electronics. One additional refinery lacks 10.25 t electronics, 9.32 t aluminum and 0.25 t copper; a fab lacks 255 t electronics, 199.32 t aluminum and 5 t copper. Construction labor is mostly idle because materials are missing.

All 137 refinery lanes are occupied by the two aluminum stages at this instant; copper recovery reports no free actor despite abundant ore. Their batches have a one-day delay, so this snapshot alone does not establish permanent scheduling starvation. It does establish that simply authoring a copper stock target has not produced sufficient copper in this campaign. Target proportions, shared refinery allocation and electronic production capacity need further balancing; no new hidden upstream requests should be introduced.

LEO still holds 1,000 t electronics and 250 t each copper and aluminum. At this final date Earth routes report unavailable Starhaulers and the Mars leg waits for its minimum payload. This snapshot does not prove those conditions persisted throughout the campaign. Earth has 3,538 worn ships and 987.83 t electronics, with refurbishment enabled. Additional construction cannot spend inventory sitting in LEO.

Repair/bootstrap did not collapse. Whole-unit buffers permit the first fab, and six were built. This resolves the feared startup quantization failure, but does not prove general stability or optimal ratios. Grow buffers remain spendable; they are not reservations for future large builds.

## Reproducibility and validation

See `commands.json`, immutable five-year saves, `five-year.json`, `doubling-times.json`, `direct-audit.json` and `target-audit.json`. Every command hash links to the next, and the final save hash matches both the final command and result. Save/reload and one-day continuation are identical. Full command replay was not run. Standard-run relative mass error is zero; the alternative is approximately 2.1e-16.

Final runtime: 468 tests across 64 files pass; production build and TypeScript check pass. Build retains its existing large-chunk warning. No server, push or new refactor commit. The older recursive automation remains on Earth; deleting that duplication is proposed in [the simplification plan](../../automation-simplification-plan.md). `Reduce` is a proposal, not an implemented mode.
