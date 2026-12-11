# Diagnostic runs — superseded by the isolated campaign

**Do not use this directory’s mixed progress/returns files as the final campaign.** An earlier process remained alive after SIGTERM and wrote here alongside continuations. Both were stopped with SIGKILL. A year-17.0534 checkpoint matching its command hash, and matching year-5/10/15 prefix checkpoints, were copied to [the isolated final campaign](../mars-growth-final/README.md). The diagnostic failure and profile checks below remain useful.

Snapshot before implementation: `e70441a` (December 8, 2026). Implementation and this campaign remain uncommitted.

## Strategy

Fresh `initialWorld()`, the same five submitted configurations as the paid-cargo baseline:

1. Daily production cadence.
2. Earth orbital-industry construction.
3. Mars starter-pack service, initial fleet limit 32.
4. Mars industrial construction.
5. One-million-person settlement objective.

At year 16.0678, a sixth submitted action sets the Earth AI-satellite construction amount to zero. Cash was already above $100 trillion; existing satellites keep earning until their ordinary expiry. This limits further orbital-business expansion while retaining Mars supply and passenger planning. The campaign was resumed from its own recorded checkpoint to apply a behavior-preserving performance patch. No free inventory or changed recipe yields. Automatic purchases, builds and flights are not counted as further actions. Six submissions are not six literal UI clicks. Results after year 16 include this strategy adjustment; they are not a pure five-action comparison.

## Changes under test

- Robot composition accepts construction outputs only. Material replenishment configures processor targets separately. Missing construction equipment joins the robot selection list.
- Growth follows built capital mass with a 25% investment horizon instead of requiring every composition target to complete. Filled tanks contribute shell mass only. Imported equipment counts; uncompleted output cannot inflate built capital.
- Essential support precedes industry; industry precedes discretionary methane/LOX accumulation. Actor output shortfalls break ties within priority classes, independent of inventory insertion order.
- Continuous production reduces batch throughput to available services and assisting machinery. Atmospheric capture reduces its whole machine count.
- First-admission protection includes steel/electronics/textiles/precision parts, while leaving upstream mineral feed available for processing.

## Copper throughput bound

The default Mars construction composition contains **19,424.64 kg copper per scale** (100 target robots and the accompanying infrastructure). Its one refinery can recover **1.8 kg copper/day** from the current basalt recipe. If every refinery ran copper full-time and the colony continuously reinvested into that fixed composition, the copper-only doubling bound is:

`ln(2) × 19,424.64 / 1.8 / 365.25 = 20.48 years`.

This optimistic calculation ignores all other refinery duties, build delays and upkeep. It excludes imports and depletion of existing copper stocks; it is not a prediction for this import-supported campaign. It shows that the authored composition and recipe throughput cannot support rapid *locally supplied* replication together. It is not a claim about real Mars engineering. See `composition-throughput.json` and its reusable calculation tool.

At year 17, 123 refineries could produce at most 221.4 kg copper/day if all were dedicated to copper. Thirteen fabs would consume 2,600 kg copper/day at full electronics throughput, before direct construction and other copper demand. A larger import buffer or a deliberately revised extraction-throughput/composition balance is necessary; scheduler changes alone do not remove this arithmetic.

## Evidence

`five-year.json` contains exact year 5/10/15/20/25 observations. `year-N-save.json` retains each corresponding world for diagnosis. `doubling-times.json` calculates effective interval doubling times as elapsed years × ln(2) / ln(final / initial), reporting null for no positive growth. These are measured rates, not forecasts or proof of a constant exponential law.

Worker availability and service budgets are instantaneous observations, not integrated utilization. `progress.json` retains annual observations; `commands.json` records submitted actions and clock advances. `run-context.json` identifies the source and snapshot commit.

## Performance evidence

A five-day continuation of the year-15 checkpoint produces identical complete state before and after skipping non-aging material wear scans and unnecessary automatic-process sorting. One check took 12,994 ms before and 11,753 ms after; concurrent host workload means this is not a controlled benchmark. See `performance-check.json`.

The checkpoint contains 24,639 wear cohorts, including 19,931 AI-satellite cohorts. Profiling identified wear detachment/scans, garbage collection, and transfer work as significant costs. The extra strategy action avoids continually expanding that business after financing is ample; it is a workaround, not a claim that large-fleet simulation performance is solved.

## Correctness failures found during the campaign

- A current fractional construction batch with one machine failed save validation. The validator now accepts the same `lanes <= max(1, count)` rule as production. The fractional-construction regression includes save/reload.
- The first ten awake settlers incorrectly triggered game over at year 17.8015: automatic living work demanded the rate for all 635 reserved occupants, including 625 not awake locally. There were still 11.16 t food and 60.58 t liquid water. Actual living rates now use the awake local count, while incoming capacity stays reserved. The corrected branch resumes at the preceding year-17.0534 checkpoint; the failed branch is preserved in `diagnostics/arrival-rate-bug`.
- The death-save check exposed that the population ledger omitted remains. Current game-over saves now account for them and load in a fresh module graph; the clock remains frozen. Tests now move existing people rather than creating an extra person that masked this mismatch.

These are current-game correctness fixes, not old-save migration or a survival exemption. No resident was manually revived or removed from the corrected strategy.

Results will be filled after the run completes.
