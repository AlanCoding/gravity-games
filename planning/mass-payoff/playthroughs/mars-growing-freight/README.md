# Growing freight — short Mars comparison

Same normal-start year-10 checkpoint; Mars industrial composition unchanged. Measurement ends after 810 simulated days, at year 12.21766. This is a checkpoint continuation, not a fresh-start validation of the new preset.

| Measure | Unchanged control | Growing freight |
| --- | ---: | ---: |
| Initial robots | 1,292 | 1,292 |
| Final robots | 2,182 | 3,819 |
| Effective robot doubling | 2.933 years | 1.418 years |
| Factories | 223 | 443 |
| Refineries | 14 | 38 |
| Chip fabs | 1 | 2 |

Effective doubling is `elapsed × ln(2) / ln(final / initial)`. This window includes a major delivery/construction wave, not proof that 1.42-year doubling will persist. Growth is 75% ahead in final robot count. No residents, deaths or Planet B.

One additional preset application; the source checkpoint used four high-level setup actions. This count excludes field edits/navigation and treats a disclosed multi-route preset application as one action. All clock advances and automatic work are recorded separately.

## What actually moved and grew

The ship inventory, including worn ships, in-flight carriers and refurbishment inputs, grows from **1,128 to 2,636**: a net **1,508 additional Starhaulers** with ship purchases disabled. The new ship-delivery route lands 538 carriers at LEO.

New Earth–LEO freight arrivals include **6,958 t electronics, 3,479 t polymer, 3,479 t copper and 10,438 t aluminum**. The Mars route lands **4,303 t electronics, 2,651 t polymer, 1,902 t copper and 5,205 t aluminum**. Mars deliveries include starting LEO stock as well as new upstream imports; they are not all newly purchased material.

See `comparison.json` for exact arrival credits. Physical fuel/vessels and construction are paid and conserved. The first trial failed to deliver new Earth freight because unlimited high-priority satellite exports monopolized ships; it is retained in `../mars-growing-freight-first`, not presented as the successful configuration.

## Remaining limits

- Aluminum returns to zero after the delivery-driven construction wave. Final stock has 2,618 t electronics, 1,948 t copper and 3,352 t steel; the shortage is no longer simply electronics/copper imports.
- Mars has 278 MW spare power and 290 MW spare cooling at the endpoint. More generation alone does not solve its current material shortage. The charts support reassessing how much aluminum goes into power equipment versus other growth.
- Earth has 1,311 worn ships and no free working carrier in the final snapshot. Its robots are committed to large construction batches; repair reports unavailable construction capacity despite spare electrical power. Fleet manufacturing is real, but allocation to repair is not yet proven stable indefinitely.
- Whole methane tanks distort the upstream per-flight composition: actual arrivals contain much more LOX relative to methane than the requested ratio. The loader reallocates space when a whole tank cannot fit its fractional share. Long-run shipment balancing across flights remains a limitation; no tanks are split or fluid mass lost.
- Launch windows still limit Mars departures and returns. This run does not establish unlimited continuous transport or a permanent closed industrial cycle.

## Charts

30-day samples (and exact endpoints), not daily extrema. Inventory excludes inputs already consumed into active work. Installed electrical capacity is derived from online solar mass with the catalog's Mars illumination factor; available service accounts for current claims.

![Growth](growth.png)
![Services](services.png)
![Inventory](inventories.png)

SVG counterparts and raw `series.json` are included for sharing/replotting. `plot-growing-freight.py` generates them using matplotlib.

## Runtime cost

The corrected 810-day run took **158.69 seconds** with V8 CPU sampling enabled; sample collection took **0.005 seconds**. A separate isolated, unprofiled 30-day advance from its final save took **6.35 seconds**, equivalent to about **77 seconds per simulated year at this state**. The normal command wrapper took 6.18 seconds on a repeat and produced the identical final save; the small timing reversal is warm-up/noise, not negative overhead.

The earlier standard 25-year campaign took 51.52 minutes. The new small-state benchmark must not be extrapolated as a guaranteed 25-year runtime: event/cohort counts change as the world grows.

The profile's largest self-time entries are tank parsing (~15%) and contained-material queries (~11%). A precise-coverage probe of one day at the common starting checkpoint counts:

| Function | Calls per simulated day |
| --- | ---: |
| Event settlement | 27 |
| Tank-type lookup | 292,855 |
| Material-content lookup | 101,188 |
| Available inventory | 1,558 |
| Service budget | 147 |

The final world has 284 inventory entries, 29 active batches, 22 flights and 5,205 wear cohorts. Huge Item quantities are scalar. The cost comes from repeated queries, temporary objects, nested recipe sorting and per-event whole-world work, with additional non-scalar wear/flight records. This is not an intrinsic cost of calculating physical quantities.

Recommended optimization order (not implemented here):

1. Pre-index recipes by actor/output; sort demanded work once until an admission changes state. Do not recompute all demands after every failed candidate.
2. Build one per-location projection of available stock, tank contents, pending outputs and service budget. Reuse it until a local mutation invalidates it. Preserve reservation ownership and cancellation semantics.
3. Avoid splitting ordinary non-tank IDs; cache immutable parsed tank variants with bounded storage. Parsing alone is only about 15% of the profile, so this cannot provide an order-of-magnitude improvement by itself.
4. Retry blocked routes/processes when relevant stock/capacity or time-window conditions change. Production cadence is already daily; events between daily admissions still trigger broad settlement passes.
5. Profile again before replacing the event queue or coarsening wear cohorts. Graph writing and observation collection are not the bottleneck.

## Validation

472 tests across 65 files pass; the corrected preset's four focused tests were rerun after tuning, and the final production build passes (existing large-chunk warning). Changed-run mass relative error is 2.07e-16, save/reload and one-day continuation are identical. The isolated raw-engine/command benchmark produces identical saves. Commands, hashes, snapshots and CPU profiles are retained. No full fresh-start replay, browser manual test or Planet B completion claim. No commit, push or server.

The exact 810-day control was independently rerun in `../mars-growing-freight-control-short`: every observation matches the earlier longer control prefix, mass error is zero, reload and one-day continuation are identical, and both command hash chains verify against the same source checkpoint. The longer diagnostic control had an unresolved in-memory continuation mismatch at year 14, outside this comparison; a fresh-process continuation of its saved state matched. Its diagnostic status is retained separately rather than counted as a passed validation.
