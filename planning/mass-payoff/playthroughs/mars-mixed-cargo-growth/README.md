# Mixed-cargo growth comparison

**Robot doubling improves from 5.67 to 4.16 years.** Mixed cargo alone produces 58,825 working robots at year 25 versus 47,169 previously: 24.7% more, with no new configuration actions. It does not restore the older, different campaign's 2.54-year doubling rate.

This is a controlled continuation from the same year-20 checkpoint (25,590 robots), not a new normal-start run with mixed cargo active for all 25 years. Production logic, Targets, copper rates, daily admissions and 30-day simulation advances are unchanged. No passengers or material grants. The simplified direct-output production experiment remains deferred.

| Metric | Year 20 | Previous year 25 | Mixed year 25 | Previous doubling (years) | Mixed doubling (years) |
|---|---:|---:|---:|---:|---:|
| Working robots | 25,590 | 47,169 | 58,825 | 5.67 | 4.16 |
| Factories | 1,493 | 4,293 | 5,594 | 3.28 | 2.62 |
| Refineries | 152 | 415 | 511 | 3.45 | 2.86 |
| Online solar arrays (kg) | 69,157,221 | 109,274,808 | 139,838,726 | 7.58 | 4.92 |
| Chip fabs | 9 | 18 | 34 | 5.00 | 2.61 |

Doubling is the interval-average rate: `5 × ln(2) / ln(year25 / year20)`, not a claim of smooth exponential growth. The first monthly sample exceeding twice the year-20 robot count is year **23.9425** (59,671 robots), versus 38,916 at year 23.8604. Thus the observed first doubling occurred between **3.86 and 3.94 years** after the checkpoint. Subsequent net robot losses bring the full-interval average to 4.16 years.

## What changed and what remains

The previous equal-priority loader could allocate an entire hold to one material. Actual mixed departures now include all feasible components proportionally; one observed year-21.314 100-tonne shipment contains 32.63 t electronics, 36.30 t aluminum, 13.73 t silicon, 9.65 t steel, 5.09 t polymer and smaller copper, graphite and phosphorus quantities. Recipe rates and production decisions were not changed to obtain this result.

At year 25, Mars still has zero stored electronics and native copper; construction blockers also include aluminum and manufactured components. The Grow target has advanced beyond installed capacity (92,415 target robots versus 58,825 working; 92 target fabs versus 34 installed). These are observed shortages, not evidence that a recursive dependency-request system is the right model. The next authorized experiment is the user's explicit Location composition with actors selecting feasible demanded outputs directly, without recursive upstream requests.

The final transport snapshot also has no available Earth Starhauler, a Mars-bound payload-capacity wait and an infeasible return quote at that date. A snapshot does not establish that these conditions persisted throughout the interval. No passengers were attempted; Planet B remains incomplete.

## Reproduction and validation

- Runtime implementation: `46ac969c7039868d4422a8c54b10a59bd8829126`.
- Input: unchanged `../mars-growth-restored/year-20-save.json`; SHA256 `b862fb5ceb8a81fb1aaab00e0ce9f59bea323461adef0aebb351bb51bc63240e`.
- Continuation: `npx vite-node tools/mass_payoff_playthroughs/mars-growth-restored.ts planning/mass-payoff/playthroughs/mars-mixed-cargo-growth --resume --industry-only` from that prepared checkpoint. The checked-in final save is already at year 25.
- Five original successful configuration actions; **zero new actions** in this continuation. 249 historical commands plus 61 advances; 310 total commands. Navigation and field editing are not counted.
- Completed in **33.51 minutes**. No simulation failure, game over or human deaths.
- 452 tests / 63 files and production build passed for the committed runtime before this run. No runtime changes were made during the comparison.
- Accounted relative mass error: zero. Save/reload and one-day continuation: identical.
- Trace hash continuity, unchanged historical prefix and final-save hash verified. Full command replay was not run.
- Final SHA256: `c5c0cda626cb77852457c9eff04a84b0cfb9b5155d03796c431e173a878c86fe`.
- `five-year.json`, `doubling-times.json`, `history.json`, `comparison.json`, `target-audit.json` and saved states contain the evidence. Checkpoints before year 20 are copied historical lineage, not mixed-cargo results.
