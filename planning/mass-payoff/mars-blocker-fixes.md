# Mars blocker fixes — December 8, 2026

These implement the already-agreed venting, local construction and automation behavior. No new resource model, planner or user approval is needed.

## Gas output

The previous implementation deposited every output before applying the vent policy. That imposed storage for material the player had explicitly chosen to release.

Finite batches, construction previews and automatic processing now use the same output retention rule. Only retained gas needs compatible tanks: the greater of the configured reserve and gas needed by concrete queued construction steps. A queued intermediate is not surplus even when the configured surplus reserve is zero. Surplus gas moves directly into the existing finite atmosphere Location at a non-vacuum planetary surface. Releases at vacuum locations remain accounted in the exhaust ledger. No gas is destroyed, no empty tanks are fabricated, and liquids do not change phase for free.

Outstanding outputs share the configured reserve across the location rather than reserving it separately for each packet. Cancellation still needs space to return consumed inputs; cancellation does not silently vent those inputs. Disabling venting or raising its reserve must pass the usual outstanding-containment check.

Mars already has `mars-atmosphere`. Capture now connects `mars-orbit` to it through the same explicit `OnlineScoopDiver` operation, with real receiving tanks, machine occupancy, delayed arrival, finite depletion and cancellation refunds to the source atmosphere. The orbital rate uses the existing provisional scoop hardware profile, with Mars solar-distance derating; it is not a newly solved altitude-dependent Mars capture trajectory. This is separate from the surface venting correction.

## Refineries

The old starter preset contained a 50-tonne refinery that could not fit the approximately 49.1-tonne interplanetary payload. The fixed prefill no longer requests that whole Item. Its early tier instead includes an additional 25 t steel, 10 t aluminum, 10 t electronics and 5 t polymer. The ordinary construction solution assembles and commissions the refinery on Mars. No components are granted by applying the preset.

The rerun builds this initial refinery before consuming its seed bill on expanded factories. It also commissions a growing power seed (100, 1,000, then 6,000 array units) rather than committing the first giant installation at the tiny initial power level.

## Queued construction and automation

Starting the queue before automatic production was insufficient: if a queued batch lacked its full inputs or an available machine, recurring consumers took its feed while it waited.

`queuedInputFloors` derives the still-needed local inputs from concrete saved construction steps. Outputs promised by earlier steps in the same solution offset later requirements. These quantities remain ordinary inventory; no idle workers are claimed, and there is no new saved allocation object. Started steps own their inputs as before. Completion/cancellation immediately changes the derived floor.

Ordinary automatic production, repeated production instructions, fill policies, automatic venting and priority cargo loading respect those floors. Explicit player actions can still change stock. Existing essential human-support operations retain their support priority. The rule guarantees protection against recurring consumers, not the availability of missing materials or machines.

Purchases run before queue admission, filling runs after it, and normal production runs afterward. Ordered recipe lists and existing route priorities remain the scheduling mechanisms.

## Validation and rerun

Ten regressions cover no-tank vented output in an executable construction tree and automatic production, aggregate retained storage, cancellation safety, finite Mars orbital capture/refunds, accumulating queued feed, cancellation release, intermediate output offsets, and transportable refinery seed stock. The full suite passes 337 tests in 50 files, including the four global-list/mission UI regressions.

The new normal-start 25-year run is in [mars-blockers-fixed](playthroughs/mars-blockers-fixed/README.md). The previous [integrated run](playthroughs/mars-integrated/README.md) is preserved as the baseline. Its saved command hashes belong to the previous runtime rules.

Action counts remain submitted player intents, excluding clock advances, automatic executions, field edits and read-only previews. The runner now records actual 200/400/800/etc. workforce thresholds and annual total installed equipment, including busy actors. It still uses a conservative controller that waits for construction solutions and has not yet demonstrated a complete passenger-deployment strategy.

## Remaining issue exposed by the rerun

Input protection does not solve machine admission: an overlapping automatic plasma pipeline can keep the sole plant continuously occupied while a queued construction step waits for it. There is no explicit yield/drain policy for competing automatic machine pipelines in this revision. Growth resumed by year 23, so the observed waiting is not proof of a permanent deadlock. This is distinct from input-stock reservation. The run also encountered storage shortages for hydrogen retained for construction; those are distinct from vented oxygen, which now bypasses tanks.
