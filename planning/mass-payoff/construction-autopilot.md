# Construction composition autopilot

The player enables a code-defined composition prefill on the Robot `LocationItem`. The copied form can be edited and reordered. This is a standing instruction, not inventory, a construction project, or a new ownership system.

Each daily planning pass compares actual and already-running output against the desired composition. It follows the ordered priority list, with robot replication first in the Mars prefill. Discrete targets round down, so the Mars composition does not request a fractional chip fab. The current growth tier stays fixed while it is being built. Once the shared inventory satisfies that tier, the policy requests a 25% larger composition. An imported robot seed can raise the starting scale. Work remains counted `ProcessBatch` instances with ordinary material consumption, robot claims, power requirements and cancellation. Turning the policy off stops future planning without cancelling existing batches.

The planner recursively produces missing intermediates, configures stock-targeted automatic recipes on existing equipment, and increases ordinary supply-route targets for importable feed. Mars builds large stationary machinery locally. No waiting construction tree reserves imaginary inputs. Requests shrink to affordable batches rather than waiting for the entire next expansion tier. Before the first power source is online, robot battery work prioritizes solar commissioning.

Earth's prefill operates an orbital AI business through the existing purchase, production, refurbishment and route systems. Earth industry and the freight fleet grow with the Mars workforce. After industrial admissions, the optional settlement goal uses the existing human-support query, construction recipes, passenger preparation, freight and reanimation. It neither grants residents nor bypasses admission checks.

## Five player submissions

1. Select daily production batches.
2. Enable Earth orbital-industry construction.
3. Enable the Mars supply service.
4. Enable Mars industrial construction.
5. Enable Plan B settlement.

The test driver subsequently advances time and observes. Automatic purchases, launches and construction are simulation work, not hidden scripted player clicks. The Processes page exposes these same controls. Cadence options are one hour, six hours and one day; this changes future admission batches, not already-committed finish dates. The five-count is submitted configurations, not literal pointer clicks needed to navigate the UI.

## Transport and provisional content assumptions

Both supply legs use Starhauler: Earth → LEO and LEO → Mars surface. A destination spacecraft target delivers the flying craft itself one-way until satisfied; it does not duplicate the craft as manifest cargo. Ordinary service flights retain their configured return behavior. Recurring departures admit multiple available ships up to the fleet limit; an interval is no longer an accidental one-ship cap. Earth service cadence follows physical launch-pad capacity. Planning drains at most 256 departures in one call and can continue at later event boundaries. LEO holds ordinary tanked fuel and cargo in its shared inventory; no separate station storage mechanic is needed for MVP.

Starhauler's existing airframe is assumed to include Mars atmospheric-entry protection. Its direct LEO-to-surface envelope uses 3.6 km/s departure plus 0.9 km/s propulsive landing/margin, allowing its 100-tonne payload. Atmospheric braking supplies the rest. This is an explicit provisional game envelope, not a validated trajectory or a general reduction for unshielded spacecraft. Frostfire retains the conservative 10.1 km/s propulsive route.

Fluid destination targets count actual tank contents, including remainder and incoming cargo. Cargo contains real tanks with shell mass. Departure propellant comes from contained local inventory. Empty shells remain after use. A capture process cannot take a shell already required to contain the output of committed work.

The solar-array bill is now 30% silicon, 59% aluminum, 10% polymer and 1% power electronics by mass. It replaces the former 10% generic-electronics allocation; commissioning still costs its specified connections. This is a provisional balance assumption, not a manufacturing survey. Output remains unchanged.

## Limits

Planning is bounded per location per day. This is deliberately generous MVP automation, not an optimal resource scheduler. Blocked targets remain visible; priorities and target quantities can be adjusted. Whole-machine claims are rounded consistently for finite batches. Delayed continuous processing shares capacity through its existing aggregate pipeline accounting.

See `playthroughs/mars-autopilot/README.md` for measured results under this version. Earlier campaigns used different catalogs and controllers and are historical evidence only. Old-save migration is intentionally unsupported.

## Corrections found by running the policy

- A cargo sum a few floating-point ulps above 100 tonnes no longer blocks the entire route. Real overloads still fail.
- Continuous production scales to available elemental feed, as it already did for Item inputs. A polymer plant can run a smaller batch instead of demanding a full day's maximum carbon supply.
- Requested gas feed raises the retained buffer, and the construction target includes the shared shells needed to hold it. Filled shells count toward that target. Output containment is still checked before admitting work.
- Eligible buildings of at least 100 tonnes take precedence over lower construction targets' competing feed during that planning pass. Their prerequisites may still be built. This is admission ordering, not an inventory claim before a concrete batch exists.
- Offered material imports remain a backstop after local manufacture starts. Hardware still builds locally. The first fab does not implicitly cancel its own import lifeline.
- Settlement plans the next passenger wave (at least 1,000 people, otherwise two per construction robot), rather than immediately provisioning 100 people per robot. It uses existing obligations to grow that horizon. Reanimation capacity is sized to process a wave over a year, rather than one machine per passenger in the preparation batch.
- Maintenance residue is produced by actual maintenance and then sorted. It is no longer a prerequisite startup stock for the human-support loop.
- Finite production uses whole-machine claims consistently. Atmospheric capture cannot steal containment promised to another active batch.

The performance changes preserve those transactions: reject unavailable departures before copying a world; isolate purchase/capture writes; sort only matching wear cohorts; periodically collect unused dynamic Item definitions rather than scanning the entire world after every transaction.

Gas-filled whole buildings request the feed for one unit when no whole unit is affordable; they can still batch multiple units when stock permits. This avoids requiring temporary storage for an entire unbuilt neighborhood. Atmospheric capture uses only the whole machine lanes needed for its selected batch, leaving other available plants for another gas.

The industrial starter prefill includes a 1,000-robot paid seed after its ten-robot bootstrap tier. The service shortcut starts with 32 concurrent ships. Relative to the former 100-robot seed, the extra 900 robots cost $1.8 billion and add 450 tonnes before transport costs; the normal market and manifests supply all of them.

An additional engine correction separates service deficits by consumer. An unfinished civil-services installation can lack habitat volume while the site builds its habitat. That deficit no longer cancels unrelated robot or factory batches that consume only construction capacity, power and cooling. Human admission still checks the entire support chain, and an actual deficit in a running batch's consumed services still cancels/refunds that batch.

## Measured transfer performance

A seven-day continuation of the year-17 save took 9,975 ms before scoped transfer transactions and 4,145 ms afterward (about 2.4× faster in this sample). Serialized resulting worlds were byte-identical. The sampled CPU profile attributed about half of its time to full-world `structuredClone` calls for fills and departures. `transferAtomic` retains the same material/population guards and rollback, but copies inventory/age/purchase state and append-only flight/batch arrays; existing work and policy records are read-only in these callbacks. Regression tests compare full/scoped transactions and failed-transfer rollback. This is one benchmark, not a general browser frame-rate guarantee. The 25-year campaign resumes its saved normal-start trace after this optimization, with no additional player actions or changed rates.

The completed [25-year report](playthroughs/mars-autopilot/README.md) records five submissions, 11,571 robots, 931 factories, 265 refineries, 11 fabs and no residents. See its [findings](playthroughs/mars-autopilot/FINDINGS.md) before interpreting this as goal completion. Browser persistence now prefers IndexedDB snapshots: the valid 4.12 MB final save exceeds the former raw loader cap and its compressed representation exceeds the cookie budget. Current-model JSON loading allows up to 32 MB; cookie fallback remains for browsers without IndexedDB. No old-model conversion is implemented.

## Phosphorus and refueling follow-up

The Mars preset now includes early methane/oxygen machinery and coordinated fuel storage, with phosphate recovery ahead of bulk refining. Ready higher-priority automatic work drains competing pipelines. The optional settlement goal preserves first-wave startup capacity and feed through automatic spending limits. See [Mars return refueling](mars-return-refueling.md) for implementation and measured campaigns.
