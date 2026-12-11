# Planet B workflow — 50-year investigation

**Planet B was not reached.** At year 50: **6,783 robots, 3,375 factories, 143 refineries, 32 chip fabs, and zero Mars residents**. No human deaths occurred because passengers never moved. The workforce peaked at **42,960** at year **38.029**, below the 100,000-robot trigger for human preparation.

This is a normal-start lineage with three recorded configuration actions and checkpoint resumptions after diagnosed errors. It is **not a fresh replay of the final preset**: the final preset includes the fab branch from the start; this investigation added it later. No free stock, edited clocks, objective overrides or unrecorded strategy callbacks were used. Subsequent game fixes are listed below.

![Growth and services](growth.png)

## Measured growth

| Actual sample year | Robots | Factories | Refineries | Chip fabs |
|---|---:|---:|---:|---:|
| 0.000 | 0 | 0 | 0 | 0 |
| 5.010 | 0 | 0 | 0 | 0 |
| 10.021 | 608 | 15 | 0 | 0 |
| 15.031 | 1,035 | 83 | 5 | 0 |
| 20.041 | 14,036 | 1,591 | 143 | 4 |
| 25.051 | 33,422 | 2,669 | 143 | 4 |
| 28.008 | 39,984 | 3,194 | 143 | 4 |
| 30.062 | 40,510 | 3,249 | 143 | 8 |
| 35.072 | 42,278 | 3,277 | 143 | 8 |
| 38.029 | 42,960 | 3,341 | 143 | 8 |
| 40.000 | 7,264 | 3,375 | 143 | 16 |
| 45.010 | 5,397 | 3,375 | 143 | 16 |
| 50.000 | 6,783 | 3,375 | 143 | 32 |

From year 15.031 (1,035 robots) to 18.070 (7,313), effective robot doubling was about **1.08 years**. That was a short expansion phase, not a sustained city-wide rate. Fab expansion later increased capital while robot numbers fell. Counting only the fab stock would conceal the workforce regression.

## Workflow transitions and actions

1. Configure the Planet B workflow at normal start: parallel Earth/Mars growth, Earth ship Reduce, seed delivery, continuing freight, and dormant human stages.
2. At year 28.008, add the explicit fab-saving branch. It reserved electronics and handed them to finite builds of 4, 8, 16, 32 and 64 fabs.
3. At year 38.029, expand unfinished fab reservations to complete construction bills when the eight-fab stage was blocked by aluminum and copper. The exact action time and command hashes remain in the local trace.

There were **3 attempted / 3 successful configuration actions**, and 609 clock advances. The action count treats a submitted preset as one intent; it is not a count of every field or a claim that designing the preset took one click.

Key events:

- First seed was staged in LEO by year 0.642; the full first Mars seed completed at year 6.794.
- The 1,000-robot seed milestone completed at year 14.825, activating continuing Mars freight, fleet delivery and returns.
- Four extra fabs completed at year 28.988.
- The next eight-fab stage completed at year 39.157, after its input reservation was expanded.
- Sixteen further fabs completed at year 47.376, leaving 32 total. The next 32-fab stage was still accumulating inputs at year 50.
- The 100,000-robot gate never completed. Permanent-support preparation, orbital provisions and passenger migration therefore remained dormant. Their million-person execution is **unproven**, not a successful part of this campaign.

## Actual blockers

**Allocation and quantization:** smaller feasible builds consumed electronics before the 255-tonne minimum input for another fab accumulated. Reserving electronics enabled the first expansion, but other required inputs remained exposed. Reserving whole bills enabled further fabs while withholding ingredients from unrelated repair and production. This ordered reservation strategy is too greedy to sustain the workforce.

**Repair and upkeep:** repair recipes reported missing local inputs while material existed in protected fab reservations. A separate runtime defect also ranked routine maintenance behind targeted repair recipes on the same online repair-bot actor. The late fix gives maintenance first use of that actor; it does not release claimed materials or undo earlier losses. The combined effects are observed here; the campaign is not a controlled causal decomposition of every robot loss.

**Late industrial trigger:** the chosen 100,000-robot threshold never fired, so none of the human chain was tested by this run. More elapsed years alone do not establish that this strategy will reach the threshold: workforce had fallen sharply while capital accumulated.

**Transport startup:** early rejected trials exposed missing seed carriers, poor-date seed launches, and a continuing material route outranking bootstrap freight. The measured lineage uses four explicit seed carriers, a paid 64-hull Earth buffer during first-seed delivery, an 80-tonne minimum departure capacity for that seed, and bootstrap freight ahead of the continuing feed. Startup still took nearly 15 years to reach the full seed threshold.

## Runtime corrections and validation

- Grow cargo now makes room for a lagging whole vessel across shipments, using delivered plus in-flight quantities. The old per-manifest fractional allocation could strand methane forever.
- Arrival-age handling now selects the unmaintained fresh-credit cohort, preserving existing maintained cohorts with equal due dates. The run stopped at year 11 on that collision and resumed from its recorded checkpoint after the regression-tested fix.
- Routine maintenance ranks before discretionary repair recipes within an online repair-bot actor. This was fixed late in the run; existing batches were not canceled.
- Workflow configuration commits complete graph definitions before condition evaluation, preventing an already-satisfied gate from executing a half-assembled branch.

Final save reload and one-day continuation are **identical**. Global relative mass error is **0**. No full independent replay of the final code/preset was performed. Focused and full test results are recorded in the implementation landing page. No dev/preview server, browser playtest, commit or push.

Recorded runtime across the accepted saved segments was **19.96 minutes**. This excludes discarded trials and lost/replayed work between checkpoints. It is not a speed benchmark for a healthy million-person city: this simulation never reached that population or industrial scale.

## Next allocation decision

The user's equal-share proposal remains unimplemented. The evidence supports separating workflow eligibility from resource allocation. A useful allocator must accumulate a Target's share toward whole-item builds without allowing those claims to starve ongoing upkeep. Avoid replacing this failure with resource grants or more hidden recursive planning.

The latest preset and the **Play → Workflow** editor expose this strategy for investigation; they are not a certified winning scenario. See [model and audit](../../workflow-targets.md) and [Git footprint audit](../../git-footprint-audit.md).

## Reproduction artifacts

Scripts and this compact report/figure are suitable for Git. Full `commands.json`, `save.json`, observations, transitions and hashes remain local under the ignore rules. To start a new final-preset run:

```sh
npx vite-node tools/mass_payoff_playthroughs/workflow-planet-b.ts /tmp/planet-b-workflow 50
```

The final preset starts the complete-bill fab branch at its 10,000-robot gate. Its outcome may differ from this documented late-edit lineage. Older recorded commands retain explicit legacy defaults in the harness so the edits are still meaningful; engine fixes can change a fresh replay's timings.
