# Mars logistics checkpoint lab

This isolates scheduling and performance questions before another 25-year campaign. No game rules were changed in this investigation. Production build passes; the executable probe runs against the real simulation without inventory grants or modifications to source saves.

## Fixtures and command

`industry-before-passengers.save.json` is a frozen copy of the exact year-15 campaign checkpoint: 6,989 Mars robots, no residents in LEO or Mars, before human preparation. The late-logistics fixture references the original year-25 save (71,106 robots, 100 LEO residents, zero Mars residents). Each result records its source SHA-256. Neither fixture is replaced by the probe.

Run from the repository root:

```sh
npx vite-node tools/mass_payoff_playthroughs/logistics-lab.ts
```

The probe quotes actual single and bulk repairs with and without input purchases, records policies/stock/routes, and advances an independent copy for one day with a 2,000-event budget. It reports any unprocessed time explicitly. These are measured diagnostic results, not assertions that every policy is correct.

## Correction to the year-25 interpretation

Earth has 2,072 worn ships and zero working ships at the snapshot. Without intervening, **all 2,072 enter repair during the next simulated day**. The snapshot is just after an annual seller-allowance reset, before the next scheduled purchasing pass. A zero-working-fleet snapshot does not demonstrate permanent deadlock.

A direct quote for repairing all 2,072 concurrently succeeds: 14 days, 2,072 refurbishment bays, 2,072 workshops, 178 robots, and $4,144,000 in additional purchases for 20,720 kg electronics. Other required inputs are already available. Without purchases, the quote fails on exactly that electronics amount. This is a feasibility quote and one-day admission test, not a completed fourteen-day repair test.

Automatic repair is enabled, but consumes local inputs; it depends on the separate purchase policies. The archived midyear failure exhausted the electronics seller allowance while the business consumed electronics. Repair material must be protected before business expansion spends the available stock and annual procurement allowance. Operation-level purchasing is already supported by production; it is not enabled on this automatic repair path.

Earth purchasing is substantial: the current policy counters record 72,708 t copper and 759,578 t electronics purchased over the campaign. At year 25 there are 3,692 t copper on Earth and 3,198 t in LEO, but only 265.75 kg on Mars. The problem is allocation and delivery, not an absent purchasing policy.

## Fleet scheduling

The Earth–LEO freight route requests **14,222 Starhaulers in LEO**, derived from the Mars robot count. Although the route normally returns its ship to Earth, `dispatchOne` changes that departure to one-way whenever its destination craft target is short. This deliberately moves the Earth fleet into orbit. There is no LEO–Earth fleet-rebalancing route. The existing Mars return route ends in LEO.

A shuttle fleet and an interplanetary fleet therefore need distinct desired stocks. The LEO ship target should be based on the service workload and departure window, not simply robot count. The existing route mechanisms can perform the ferrying and refurbishment; the policies need coordination.

## Measured cost

The campaign was already using **daily production admission** from its first action. It was not an hourly-production 25-year run.

| Fresh sequential probe | One simulated day | Wear cohorts | In-flight records |
| --- | ---: | ---: | ---: |
| Year 15 | 0.286 s | 23,891 | 485 |
| Year 25 | 2.133 s | 24,673 | 0 |

Both probes completed the whole day. These are single headless samples with JIT/startup effects, not a controlled benchmark suite or browser frame measurements.

Historical run segments: years 0–15 took 947 seconds (15.8 minutes); quiet late-game 30-day intervals took roughly 7–24 seconds, while busy intervals took several minutes. The final approximately 1.06 simulated years took 372 seconds (6.2 minutes). There is no defensible single final-code end-to-end runtime: the implementation campaign includes checkpoint restarts, reruns, concurrent investigations, and an earlier unexplained long wall-time stall.

Daily production still leaves hourly filling, subdaily flight/pad events, completion events, and blocked instruction retries. The event clock invokes a broad settlement/planning pass at each event. Once human support exists, successful ordinary production also uses whole-world guarded transactions. Tens of thousands of wear records and remote work are repeatedly copied/scanned. This is implementation overhead, not an inherent requirement of inventory conservation.

The prior profile attributed 9,382/17,955 samples to whole-world copying below blocked instruction admission. The implemented preflight optimization avoids that copy for rejected work and preserved an identical one-day save. A proposed broader scoped-copy optimization changed the saved continuation and was rejected.

## Recommended next implementation and acceptance tests

1. Earth repair procurement and admission take priority over business growth. Keep repair inputs in an Earth Maintain target, and ensure business investment cannot spend that working reserve. Test a midyear near-exhausted seller budget, not only the annual-reset boundary. Disabling AI growth must also clear its derived automatic output target.
2. Explicit Earth shuttle and orbital transfer fleet targets, with existing routes doing any required ferrying. Test a full loading/return/repair cycle without progressively draining Earth of working ships.
3. One service order per departure window: one existing Once Target for final delivery and an ordered list of existing route legs. Intermediate arrivals satisfy staging; only final arrivals credit the order. Stage provisions first and bring awake passengers to LEO close to departure. This is a proposed model extension, not implemented here; independent leg Targets currently have independent completion bookkeeping.
4. Run scheduling/admission on a configurable daily roll call. Keep exact completion/arrival/energy-exhaustion events, but do not rerun every blocked planner for each event. Daily filling must batch the same kg/day throughput, not turn the existing hourly quantity into one daily quantity. Cache availability during each decision pass and retry blocked work on relevant changes. Group physically identical flights/age cohorts where exact identity permits it.
5. Test the whole two-leg order from the frozen pre-passenger checkpoint over one departure window. Require retained provisions, actual awake arrivals, replenished Earth fleet, bounded actions and measured event/runtime counts before another century-scale or 25-year attempt.

A multi-leg service still needs correct Earth procurement and fleet policies. It should reuse the current routes, manifests, fuel calculation, Items and Target modes rather than introduce a second transport simulation.
