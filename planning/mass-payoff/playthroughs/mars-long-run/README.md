# Extended Mars continuation — failed at year 48.31

December 8, 2026. **The tested strategy is not reliably on track to Planet B. There is no measured completion date.** A continuation with a 100-year ceiling stopped at year 48.31 after the Mars power/cooling infrastructure failed. No residents were admitted and no chip fab was completed.

## What was executed

Continue the exact year-25 specialist-import save, retaining its complete normal-start command prefix. Increase import packages with the robot workforce, replenish Earth hulls/boosters, and give manual expansion priority over competing automatic processes. The initial package is 40 t electronics, 30 t polymer, 30 t graphite and 10 t copper; later packages scale with robot count. All cargo uses paid purchases, actual production, tank filling and physical flights. No world constants, stocks, cash or clocks are injected.

The preliminary continuation plateaued at 1,466 robots. The revised strategy disables admission of competing automatic processes and lets their existing batches finish before planning expansion; required maintenance stays enabled. That recovers another doubling, but does not establish sustainable industrial closure. Preliminary checkpoint summaries are retained as `before-priority-*` diagnostics; the final result and trace describe the revised continuation.

| Year | Robots | Factories | Array units | Refineries | Fabs |
|---|---:|---:|---:|---:|---:|
| 24.90 | 368 | 19 | 206,000 | 2 | 0 |
| 27.43 | 736 | 37 | 206,000 | 2 | 0 |
| 31.76 | 1,466 | 37 | 206,000 | 2 | 0 |
| 39.13 | 2,924 | 37 | 206,000 | 2 | 0 |
| 48.31 | 2,932 | 36 | effectively zero | 1 | 0 |

The tiny final residual array quantity (about 1.7e-11) is floating-point residue, not functional power infrastructure. The final compiler error mentions a tiny requested wattage because the strategy repeatedly reduces its proposed working lanes; it does not imply that an infinitesimal power plant would solve the problem.

## Actual terminal state

- 81 total Mars loads delivered.
- 1,894.624 t of additional specialist cargo after the common mineral seed, including the earlier 305 t.
- $12.01T cash remaining; orbital businesses are no longer earning at the final checkpoint because replacement was intermittent.
- 206,000 broken solar-array units, 28,000 broken radiators, four broken repair bots and one working repair bot.
- Final stock includes abundant steel, electronics, polymer, graphite and copper. The failure cannot be summarized as simply running out of money or all parts.
- No residents, no Planet B ending, no completed chip fab.

## Interpretation

The early robot doublings were real, but were not enough to justify an exponential finish-time forecast. Factory, refining, power, cooling, gas-storage and maintenance capacity did not scale together. A larger robot fleet could not manufacture its way through missing processing capacity. Expansion repeatedly failed on aluminum/silicon feed paths, gas containment, carbon/polymer processing and working machinery. The maintenance system then failed to keep the original supporting infrastructure alive.

This is a measured failure of this controller and its provisioning policy, not proof that every player strategy must fail. It has still not established a complete passenger-delivery controller or closed human-support installation. The 100-year ceiling was **not reached**; the executed run ended on a real blocking state at year 48.31. Waiting longer in that state is not a completion plan.

Before claiming the game is on track, a strategy should demonstrate: sustained growth in all supporting capacities; a completed first fab and carbon/water chain; maintenance/replacement that survives multiple equipment lifetimes; actual admission and transport of residents; and expansion of that working settlement to the ending target.

## Evidence and reproduction

[Result](result.json), [commands](commands.json), [final save](save.json), [growth checkpoints](growth.json). Run `npx vite-node tools/mass_payoff_playthroughs/mars-long-run.ts --stop-on-error` from the repository root. The script loads the retained year-25 save and appends ordinary commands; full replay starts from the original normal world.

38,443 commands are recorded. Save/reload and one-day continuation are identical. **All 38,443 commands replay identically from the original normal start.** Whole-world relative mass-accounting difference is about 2.1e-16, subject to planetary-scale floating-point resolution. The production build passes. No runtime rules were changed for this continuation; the previous 295-test suite remains the last complete runtime validation.

See [realism upgrade proposals](../../realism-upgrades.md), with primary sources and a distinction between measured science, provisional catalog values and suggested game mechanics.
