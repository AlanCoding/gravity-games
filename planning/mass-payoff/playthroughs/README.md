# Mass Payoff — normal-start playthroughs

Latest: [support repair continuation to year 130](workflow-support-repaired/README.md): support equipment now builds, biological seed delivered, Maintain funds whole units, commissioning budget corrected. Still no Planet B: copper-fed electronics and upkeep constrain the large remaining support bill. Includes exact support gaps, configuration expansion, growth/material/support charts and runtime. All runs stopped.

Latest: [100-year import-led continuation](workflow-import-led-100y/README.md): no Planet B; concrete support-template omissions and Maintain reservation limitation identified. Includes growth/material charts, expanded workflow, action counts and runtime. [Scientific workflow smoke test](scientific-workflow-smoke/README.md) validates a separate two-year strategy. Earlier entries below are historical.

Latest: [automatic Grow reservations, fresh 50-year run](workflow-automatic-reservations-50y/README.md): nine fabs funded without a special ladder, 12,196 robot-pool items and zero broken Mars robots; Planet B not reached. One preset expands to 26 Targets / 14 routes / 29 supply policies. Includes growth chart, expanded configuration, copper/freight blockers, and runtime measurements. Earlier entries below are historical.

Latest: [recovery-first 50-year workflow](workflow-recovery-first/README.md): repair precedence implemented, two configuration submissions / 39 workflow Targets, no Planet B. Includes expanded configuration and actual browser screenshots. The user-proposed quantized Grow reservation model is the next alignment topic.

Latest: [50-year workflow investigation](workflow-planet-b/README.md). Three configuration actions; Planet B not reached. Raw saves, traces and performance data are local generated artifacts and are now ignored; retain reproducible scripts, compact reports and selected figures in Git. Historical artifact links may therefore require regenerating the corresponding run.

Latest completed growth comparison: [25-year growth-first campaign](mars-growth-restored/README.md). Five configuration actions; 47,169 robots, 4,293 factories, 415 refineries, 18 fabs. No passengers or Planet B completion. Robot doubling 1.98 / 2.94 / 5.67 years over 10–15 / 15–20 / 20–25: early recovery, late regression versus the previous 2.54-year final interval. Critical imports accumulate in LEO while legacy route priorities choose bulk polymer at the next feasible departure. Power-aware filling is fixed; large-support containment remains unresolved. User rejected incomplete-state UI; it was removed. Next work should isolate and correct freight allocation using saved checkpoints. No commit/server.

Latest fresh normal-start validation: [25-year linked-policy campaign](mars-linked-seeded-normal/README.md). Two complete current-rule lineages fail Planet B. The stronger seed-first run ends with 887 working robots, 59 factories, 29 refineries, 1 chip fabs, zero Mars residents and 100 awake people in LEO; no deaths. 37 attempted configuration actions (33 successful). No sustained workforce doubling. A 777.6-tonne Earth LOX fill starts with only 1.8 kW and ties up 90 workshops for 13.69 years; larger support targets can be rejected by containment validation before construction. Calendar-based staging also overreaches the delayed base. All 439 tests and build pass; no game-rule changes in this investigation. Full replay and browser playtest not performed. Earlier growth/arrival results below are historical and do not supersede this fresh evidence.

Latest: [linked-policy awake passenger delivery](mars-passenger-linked-arrival/README.md). Real year-15 city continuation: 100 arrivals at year 17.80, alive another 40 days, 15 additional configuration actions. Not a fresh 25-year or Planet B completion run.

Latest completed experiment: [ordered Targets, year 25](mars-targets-normal/README.md) — 71,106 robots, 11 actions, no game over; 100 people still in LEO and no Planet B. Recorded checkpoint fixes, not a fresh final-code replay.

## Latest campaign

[Ordered Targets and staged awake settlement](mars-targets-normal/README.md): normal-start implementation campaign with recorded checkpoint corrections under the new LocationPlan/Target model. Preserve early industrial Grow, then add fixed human preparation and finite awake passenger orders. Source hashes and five-year checkpoints are recorded. See the report for current measured results; previous campaigns below use older rules.

[Construction-only targets and continuous growth](mars-growth-final/README.md): snapshot commit `e70441a`; implementation and evidence captured in the growth-results commit. Six configuration actions. The 25-year attempt ended at year **17.87269** with a gaseous-oxygen shortage and terminal death: 22,759 robots, 1,307 factories, 153 refineries, 13 fabs, 269 surviving residents, 68 completed locally fueled returns. No Planet B. Exact year-5/10/15 snapshots show robot doubling improving to **2.43 years** over years 10–15. No year-20/25 snapshot because the game ended. Remaining blockers include oxygen reserve/phase allocation, unbounded polymer production, depleted electronics and an authored copper-throughput constraint. 391 tests and production build pass. Historical results below refer to earlier versions.

Latest fresh start: [paid-cargo defaults for 25 years](mars-paid-normal/README.md), five configurations without interventions. 3,507 robots, 330 factories, four fabs and 265 completed return flights; no residents or Planet B. The final first-admission gate is 5.07 t steel, with additional feed-sharing, power-batch and transport-window limitations documented in the audit.

Latest continuation: [paid Mars imports](mars-imports/README.md), one service refresh after the year-25 ratio run. By 26.5 it confirms delivery of 999.35 t polymer, 250 t copper and 773.65 t electronics through the existing routes. No Planet B completion.

Latest: [inventory composition campaign](mars-ratios/README.md), 25 years with nine submitted configurations, 98 completed Mars-refueled returns and 86.95 t stored oxygen. No residents or Planet B; polymer/copper/electronics remain limiting. Ratio changes were recorded during the run. [Mature-city continuation](mars-ratios-recovery/README.md) separately checks shared processing and pending output.

Latest targeted validation: [early Mars refueling](mars-refueling/README.md), five configurations, two locally fueled returns by year 8; [year-25 city intervention](mars-recovery/README.md), three additional configurations to clear the phosphorus shortage. Neither establishes Planet B completion.

Latest: [Robot construction autopilot](mars-autopilot/README.md). Five configuration submissions, then observation only. At year 25: **11,571 Mars robots, 931 factories, 265 refineries, 11 fabs, zero residents; Planet B incomplete.** Both freight legs use Starhauler. [Findings](mars-autopilot/FINDINGS.md) identify the remaining support-capacity/recipe-priority conflict and feed/window constraints; this is not a financial impossibility claim. The measured configuration controls are available in Processes. **371 tests / 55 files and build pass.**

Previous: [two-route Mars supply](mars-two-route/README.md) tests tank-aware material targets and LEO refueling. The recorded normal-start campaign reaches 25 years with 140 actions, ten Mars robots, one factory and one refinery; Planet B remains incomplete. Direct landing payload and controller priorities remain limiting. [Implementation and physical envelopes](../two-route-refueling.md).

**Latest model:** [simplified stationary industry and recovery](../simplified-industry.md). [25-year campaign](mars-simplified-industry/README.md): 80 robots, one factory, one refinery, no residents or Planet B; 51 submitted actions. Freight/installation priorities and missing landing LOX prevent expansion, despite ample cash. The report preserves the year-9 strategy adjustment and remaining failures. The reports below precede this catalog change.

**Previous run:** [Mars after blocker corrections](mars-blockers-fixed/README.md) reaches 825 robots, 56 factories and 12 refineries in 25 years with 154 submitted actions. No fab, residents or Planet B. Final queues wait on plasma machinery and retained-hydrogen storage. Save/reload and continuation match; full replay not run.

**Previous shared-storage/service run:** [25-year Mars audit](mars-integrated/README.md) reaches 1,843 robots, 94 factories and eight refineries with 117 submitted actions. No fab, residents or Planet B. Save/reload and continuation match; full replay not run. The reports below use earlier models.

**Latest extended run:** [Mars beyond year 25](mars-long-run/README.md) grows to 2,932 robots, then fails at year 48.31 with broken power/cooling. No Planet B completion; no defensible completion-time estimate.

**Latest comparison:** [critical imports and local reinvestment](mars-strategies/README.md). Both reach 368 robots and 19 factories; neither reaches Planet B. Resource audit identifies missing local Cu/P, and testing fixes shared automatic-machine over-allocation.

**Latest concurrency experiment:** [parallel construction and freight](mars-parallel/README.md): year-8.43 mineral robot, 77 delivered loads, $8.46T cash and $1.161T/year final AI revenue; no Planet B ending.

**Latest attempt:** [settlement freight and The Question](mars-settlement/README.md). 25 Mars loads, $7.378T cash, 100 scientific satellites; Planet B remains incomplete. The trillion-dollar AI fleet expires because the strategy neglects replacement during freight. All 14,512 commands replay identically.

**Latest evidence (December 7):** [balanced orbital reinvestment](mars-growth-balanced/README.md) reaches $499.44B cash and $58.44B/year receipts after 25 years with the charged-robot/online-infrastructure model. It demonstrates scalable financing, not Planet B completion. See [current model status](../AGENT-START.md); the older deadlock findings below are historical.

**Historical follow-up:** [revision 3 startup and growth](../startup-and-growth.md) resolves the waste/certificate deadlock. [New century campaigns](growth-century/README.md) use the changed model and expanding industrial capacity. The original reports below are historical; use the new runner for current experiments rather than expecting old command hashes to survive rule changes.

**Historical continuation:** [100-year runs and tuning recommendations](century/README.md). All three prior games were continued under their original world rules. The shorter examples below remain as the original checkpoints; all statements below about a startup deadlock describe that earlier model.

**Three executed strategy attempts, zero completed endings.** These runs establish working production/logistics and expose why the current game is not yet an end-to-end completable campaign. They start from the ordinary **$5 billion** game, with no added inventory, funds, people, support certificates or computation. Results were generated on December 6, 2026.

| Ending | What the strategy actually achieved | Result |
| --- | --- | --- |
| [Planet B](planet-b/README.md) | Paid for and staged a four-ship Mars fleet, delivered a working 30.5 t seed, and built another robot on Mars by day **1,041.3**. | **Blocked:** the first support certificate cannot bootstrap. No passengers admitted. |
| [Money Retired](money-retired/README.md) | Built eight factories, 100 robots and ten 100 t vessels by day **237.042**, with automatic customer service and refurbishment. | **Blocked:** the same first-certificate deadlock. Retirement correctly refuses. |
| [The Question](42/README.md) — contains hidden-ending details | Manufactured and launched **1,000** computing satellites, then observed the real simulation through **12 years**. **680** remain working and **320** have expired. | **Horizon reached:** **0.00000279155%** of the required computation. This bounded strategy is not a proof of global impossibility. |

Each linked example contains a player-strategy summary, dated milestones, exact failures, machine-readable results, replayable commands, and an importable game save. Share an example's `README.md` for the narrative, or this entire folder to retain all supporting files.

## The important findings

**Population endings have a structural startup deadlock.** The first 1,000-person support block demands **1,139,000 kg wastewater, 16,000 kg biological residue and 444,000 kg service trash**, among its other buffers. None exists at any initial location or in any purchase offer. Every recipe that creates these three materials is restricted to an already certified support installation. The runner checks all their producers and records the actual command rejections. The same issue applies on Earth and Mars. More money, machines or waiting cannot supply the first certificate. See the [producer audit](objective-reference.json).

This needs a reachable startup sequence: begin with legitimate feedstock, run the startup chemistry/service flows, and accumulate the circulating materials before granting independent-support status. Simply injecting waste, granting a certificate, or ignoring its mass would invalidate the test. That support initialization change is **not implemented by these examples**; the current physical references still test installations provisioned by fixtures.

**The computation target is extraordinarily large.** The runtime demands 10³⁴ operations at 10¹⁵ operations/s per satellite: approximately **316.9 billion satellite-years**. This example accumulates **2.791553256 × 10²⁶ operations**. At its final 680-satellite rate, ignoring repairs and further expansion, the remaining workload is about **466 million years**. That is a scale comparison, not an executed completion date. A much larger autonomous growth/repair strategy or a balance change would be needed for a useful completion example.

Waiting alone cannot complete this particular fixed-fleet strategy: even 1,000 full 3,650-day satellite lifetimes provide at most **0.0000031536%** of the target. The policy stops adding satellites at 1,000 and does not repair them. This finite-fleet bound does not rule out other strategies that continue expanding industry and replacing hardware.

**Two real transport defects were found and fixed while executing these runs.** Purchasing departure propellant could alter an exact cargo tank's immutable fill type before loading. Loading now removes cargo before the input purchase, matching the quote compiler. Repeated satellite arrivals also removed older resident wear cohorts instead of the fresh arrival cohort, accidentally renewing old satellites. Later arrivals now preserve the existing fleet's deadlines. Both fixes have runtime regression tests, and all saved results were regenerated afterward.

**Fuel manifests still require careful player orchestration.** The Mars strategy pauses customer launches while preparing cargo fuel, because uncommitted future cargo is ordinary available inventory. In LEO it uses smaller departure-fuel remainders so the automatic draining order leaves the larger descent-fuel cargo tanks alone. That works through current commands, but it is awkward gameplay. The example does not add a hidden reservation system.

## Run and change an example

From the repository root, with the existing npm dependencies installed:

```sh
# Generate all three runs and verify each by full replay and reload.
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts

# Run a single example.
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --only planet-b

# Re-execute a recorded sequence from a brand-new normal world.
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/42/commands.json

# Try a copied/edited input without overwriting the checked-in examples.
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --input /tmp/my-question-input.json --out /tmp/my-playthrough
```

Inputs are in [inputs](inputs/). For the computation example, change the fleet target, satellites per load, parallel batch cap or time horizon. A 10 t satellite limits each Starhauler load to ten. The Mars manifest and descent-fuel plan are coupled; its current policy accepts at most 30.5 t and still needs the factory, robot, power and component seed to execute its authored milestone. These are small explicit strategies, not a general optimizer or an automatic route planner.

The [strategy code](../../../tools/mass_payoff_playthroughs/strategies.ts) uses the real construction solver for robot expansion and a simple greedy batch algorithm for repeated manufacturing. Each production group goes through the production compiler and waits on the event clock. Markets, containment, shared machines, active robot power, schedules, wear, launch windows and flight manifests remain enabled. Operation purchases use local material first. NASA packages remain conserved and unused in these examples.

## What is verified

- Every command is one of the supported player operations and runs inside the game's atomic boundary. No direct inventory-credit or progress-setting command exists in the harness.
- Each run is replayed from `initialWorld()` to an identical final SHA-256. No generated save is used as the starting state.
- Exact total mass minus accounted external sources remains unchanged at every command boundary, including long event-clock advances: **zero micrograms of error**.
- All expected rejected commands leave state unchanged. Endings come only from the runtime's own records.
- Each final save passes the game's ownership/population/certificate validation, reloads identically, and produces an identical extra day of simulation after reload.

The files use the game's `~123` bigint encoding where necessary. Displayed dates/currency are rounded for reading; the saved inventory, trace and computation totals remain exact. `save.json` can be imported through the game's existing save controls. These results **do not test browser discoverability, input ergonomics or fun**, and do not establish that the full endgame can currently be completed.

## Other catalog endings

The remaining nine catalog concepts have no implemented completion conditions and therefore no runnable ending strategy yet. They are deliberately marked **not implemented**, rather than represented by successful fixture tests:

| Catalog objective | Status |
| --- | --- |
| The Venus Project | Not implemented |
| Beltalowda | Not implemented |
| Rewilding | Not implemented |
| Silent Running | Not implemented |
| The Simulation Argument | Not implemented |
| Just in Case We Need Them | Not implemented |
| Orphans of the Sky | Not implemented |
| Wake Me When We Get There | Not implemented |
| We Are Legion | Not implemented |

The exact inventory-derived support footprints, workload reference and catalog coverage are in [objective-reference.json](objective-reference.json). Compact outcomes are in [summary.json](summary.json).


December 8: [ore/vent engineering fixture](ore-vent-reference/result.json) and [historical UI-action audit](action-audit/result.json). The fixture is seeded, not a normal-start campaign; the action audit does not replay old worlds. All new Campaign verification reports now include action counts.

- [Lunar glassworks and sling exports, year 23](lunar-export-23y/README.md): normal-start checkpoint lineage; local solar manufacture, first sling and orbital solar/beamed-power operation; early 1.24–1.30-year robot doubling, late electronics constraint. Includes charts, expanded controls and validation.

## Lunar expansion branches

- [Island Three branch, revised years 23–25](expansion-islands-revised/README.md)
- [Heliocentric 42 branch, revised years 23–25](expansion-42-revised/README.md)
- [Mercury branch, revised years 23–25](expansion-mercury-revised/README.md)

These are started strategies, not completed objectives. See the [research/model report](../expansion-research.md) for the new catcher, lunar ion tug, copper feed and bounded location history. The explicit late-industry hull fixture is only an engineering test.
