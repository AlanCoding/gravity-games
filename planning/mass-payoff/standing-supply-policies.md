# Standing supply policies

Implemented December 8, 2026. Keep the player's decisions distinct from the execution of those decisions.

## Player controls

- **Earth suppliers → Keep this quantity stocked.** Purchase up to a chosen inventory target while retaining the chosen cash reserve. Purchases remain paid, annual seller limits still apply, and gases need compatible receiving space. Temporarily away craft and refurbishment outputs count toward owned stock, so a flight does not trigger a needless replacement purchase.
- **Fill and reuse vessels → Keep this mass filled.** Maintain a filled-gas stock target in one shell design. Choose maximum batch mass and parallel transfer workshops. Inputs, shells, services and time are real. Completed target vessels are excluded from the next batch's feedstock; the policy cannot repeatedly drain and refill its own output.
- **Fill this total automatically.** The same operation with a finite admission budget. Already-admitted batches count toward the stock target. Disabling stops future admission; cancellation is separate and refunds the concrete batch under existing rules.
- **Journey planner → Deliver entered quantities as totals.** A standing route dispatches whole craft as capacity, fuel, launch infrastructure and windows allow. Every departure has a concrete manifest. Quotas debit only after a successful departure; the final smaller load departs without waiting to fill the entire ship. Existing schedule priority and concurrent fleet controls apply.

A finite fuel-cargo delivery holds its remaining cargo tanks out of that departure's propulsion quote. Launches must buy or use other fuel rather than burn tanks promised to subsequent departures of the same order. This does not globally reserve a delivery's stock against unrelated construction or other competing routes.

Policies show their blocker and work counters in the browser. A policy can wait for money, tanks, materials or a free workshop. It does not conjure inputs or bypass admission checks. Parallel filling uses up to 100 kW per claimed workshop, still 1 MJ/kg, and is limited by actual site power/cooling. More workshops aggregate into one batch, not one object per workshop.

Purchasing checks daily; filling checks at the simulation's next applicable hourly/admission boundary. Fulfilled finite orders remain visible without repeatedly executing transactions. No server or external task scheduler is required.

## Counting user effort

Every submitted purchase target, fill policy, route order or construction solution counts. Updating a target counts again. Repeated quantities are not secretly coalesced after the fact. Engine-triggered purchases, fills and departures do not count as further user actions because the same automation exists in the browser.

The harness counts semantic submissions, excluding navigation and typing; this is a lower bound on UI effort **for that strategy**, not a proof of how many actions the game necessarily requires. A scripted million-item build can be one group. A script choosing a million single-item builds is a controller problem unless a real game restriction prevents grouping.

The old 30,788-action result therefore does not establish a necessary workload. New campaigns must use bulk quantities, standing policies and saved construction solutions before judging playability. "Fewer than the old script" is not by itself a claim that the current experience is fun.

The policy campaign also corrects two controller errors: stop custom ore automation when its sole refinery is needed for a construction solution, and bring enough steel/aluminum to bootstrap local steelmaking instead of repeatedly importing electronics beside a steel-making deadlock.

## Validation and scope

Regression coverage includes cash reserves, quota accounting on failed departures, final partial loads, prevention of burning later fuel cargo, parallel workshop claims, target-output protection, cancellation, and deterministic save/reload continuation. The full suite and production build are rerun with the final campaign; see its report for the final count.

The [true-believer survival criteria](true-believer-survival-draft.md) are a separate draft. This patch does not replace current human admission rules or implement a death/game-over loop. Planet B's independent-million-resident criterion remains unchanged.

Remaining UI polish: supply-row editing should prefill its existing form; literal click/typing telemetry is not implemented; policy priorities beyond existing schedule/production ordering may deserve a simpler shared presentation. These are not reasons to hide the actions a controller actually submits.


Saved construction solutions now allocate repeated steps across available machines and operating service capacity, with construction throttled to actual robot capacity. A four-robot order with two factories is one batch using two lanes for two days, rather than four days through one factory. Dependency steps remain ordered; this does not create free construction speed or a separate per-item object.

A campaign also exposed an independent save bug: concrete steps can move in the batch array when admitted. Validation now checks dependency existence, location and graph acyclicity rather than assuming array position is dependency order. This is current-save correctness, not old-save migration.
