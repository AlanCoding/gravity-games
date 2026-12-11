# Quantities, construction projects, passenger staging and salvage

> Historical design discussion. The [version-3 implementation report](online-infrastructure/README.md) supersedes descriptions of the previous runtime below.

Status: earlier design note recorded December 7, 2026. The subsequent [Items, processes and construction implementation plan](process-model-implementation-plan.md) takes precedence. Runtime behavior has not changed. Cancellation, process ownership, ordered automation and queued process identity below have been corrected to the subsequent user decisions.

## Floating-point quantities — user direction

Use floating-point values for game quantities and round for human presentation through shared formatters. Integer micrograms were an implementation choice, not a user requirement. Preserve physical material accounting and balanced recipes; stop treating bit-exact arithmetic as a gameplay requirement.

The runtime currently uses scaled `bigint` ledgers, `~`-encoded save values and integer fill amounts in tank type identifiers. A conversion must cover inventory, jobs, flights, prices, support progress, tank definitions and old-save migration together. Merely converting display values would not implement this decision.

Suggested implementation defaults:

- Store quantities in ordinary catalog units: kilograms for bulk material, counts for discrete Items. Formatting never changes inventory.
- Keep discrete quantities whole. JavaScript numbers can represent the requested count of one quadrillion exactly; do not promise single-item resolution at arbitrarily larger magnitudes.
- Validate finite values and genuinely insufficient inputs. Use documented numerical tolerances for conservation and rounding noise, scaled to the operation being checked rather than the mass of an entire planet. Do not use a large world-relative tolerance to waive a meaningful local shortage.
- Preserve the remainder-tank mechanic. Immutable variant definitions hold numeric contents; rounded labels are not identity keys. Reading an old save must preserve its physical quantities to floating-point precision.
- Replace zero-microgram assertions with bounded numerical-error checks, including large counts, repeated transfers, save/reload and different advancement chunk sizes. Prior exact-arithmetic reports remain historical evidence.

## Construction solutions as persistent projects — user direction

Today `queueSolution` flattens a successful tree into finite instructions with predecessor links and resolved inputs. Jobs link to instructions. The parent request, complete chosen tree and reason for each instruction are not persisted as one project. The UI pauses jobs/instructions but has no project cancellation or location-wide cancellation.

**Subsequent model decision:** remove `ConstructionProject`. Retain the chosen construction solution through linked `ProcessBatch` records created immediately on commitment, with the root batch carrying the requested result and saved explanation. Discrete inputs/outputs impose quantity constraints on the same batch lifecycle. No separate discrete/continuous execution types or project lifecycle are needed.

Each running batch owns only its own committed inputs and allocations. Queued batches hold neither. Completed parts return to the ordinary local pool; no private warehouses or provenance restrictions. Reopening a build must show the saved solution rather than silently solve another tree against today's stock.

The user requests individual cancellation and one location-wide cancellation control. Whole-build cancellation follows the saved links from the root `ProcessBatch` to its unfinished prerequisites. Cancel the selected concrete work without changing `LocationItem` automatic configuration. Cancelled project children do not recreate themselves, but independent enabled automation may start new work at the next scheduling boundary. Cancelling a dependency must leave its dependent work explicitly blocked/stopped, not make the missing predecessor look completed. Already completed components remain ordinary inventory.

**Subsequent user decision:** cancellation ends the entire selected batch and returns its original committed inputs; it does not retain unfinished work or wait for the batch to finish. No partial cancellation and no new process pause state. Turning Auto off separately prevents future starts while existing work finishes. Individual, project and location-wide cancellation release associated busy equipment. Completed output remains ordinary stock; flights already underway retain their physical lifecycle. The new plan addresses containment receipts and old saves that do not retain the original inputs.

## Waiting projects and very large production goals

**Current behavior:** missing final components are fine if the solver can manufacture them from available local feed and assisting assets. Missing indispensable raw feed or a manufacturing seed makes the tree infeasible; the outline remains viewable but cannot be queued. A successfully queued step can later wait if other work takes its inputs. Ordinary standing instructions can wait for missing inputs, subject to their initial host check.

**Subsequent user decision:** keep missing indispensable local materials as a reason to reject commitment. Waiting projects are deferred, possibly indefinitely.

**User priority:** very large counted discrete processes without per-unit objects. One million or one quadrillion repetitions can be represented by one counted group. That concrete group commits all its inputs at start and has whole-group completion/cancellation; there is no partial cancellation. A finite goal spanning separately completed smaller batches is a possible later convenience, not a requirement to change this atomic group rule.

## Passengers, intermediate stops and finite supplies

**Deferred by subsequent user instruction, possibly indefinitely.** The ideas below remain context, not scope for the current implementation plan.

**User direction:** eventual Mars settlement capacity can still be checked before departure. In transit, humans need temporary provision, not a complete closed ecosystem. Multiple transport legs are necessary; a single spacecraft must not be required to serve Earth surface through Mars surface. Multi-hop route schedules are not a required solution.

Current transport already has separate Earth–LEO, LEO–Mars-orbit and Mars-orbit–Mars legs, allowing different craft and local refueling. Current berths instead use fictional hibernation with integrated power/cooling and no time-limited food/air inventory. This allows indefinite modeled waiting and is not a finite transit-provision system.

Preserve separate questions:

1. Can the destination support these eventual residents?
2. Are there actual supplies, accommodation, power, cooling and waste containment for the next journey and any wait?

**Research/design work remains:** who supplies people while waiting at an orbital Location; how much waiting time to provision when windows or cargo change; whether supplies travel with berths or are replenished at a shared station; and what happens when the next connection is delayed while preserving the no-death game. Inventory consumption must account for waste as well as provisions.

A possible architecture uses independently scheduled transport legs and shared local transit facilities, with a passenger journey record linking the intended destination and commitments. That record need not dispatch ships or become a multi-hop route scheduler. This is an option to investigate, not a chosen implementation. Do not resolve layovers by requiring closed ecosystems at every stop or by retaining unlimited provisions under a different name.

## Component-preserving scrapping — user direction

Scrapping should recover recognizable components and structural materials while conserving mass. It requires robots, energy and time, with a proposed burden around ten times original construction. It should make reuse much more attractive than reducing hardware to basic material and rebuilding everything.

Current spacecraft already have `spacecraftBills` and `disassemble-*` recipes returning those components. Their blanket one-day, 100 kW operation lacks the requested construction-work burden. Other generic recycling routes often return 90% elemental material plus a 10% residue; these also need examination when comparing the salvage paths.

Suggested implementation:

- Give composite Item types a canonical recoverable component bill. Build and disassembly definitions share that data where assembly is genuinely reversible. The historical construction solution must not determine salvage: identical Items at one Location stay fungible even when manufactured by different routes.
- Disassemble one level at a time. A spacecraft returns empty tank modules, structure, engines and guidance. Further disassembly can recover structural metals or smaller assemblies through ordinary recipes. The user chooses how far to go; a later salvage tree can organize those steps.
- Never blindly reverse an arbitrary chemical/manufacturing recipe. Recover retained components, not historical fuel, consumed reagents, robot time or energy. Any unrecovered material becomes explicitly composed scrap/residue; it does not disappear.
- Interpret the proposed 10× cost initially as ten times the corresponding assembly step's robot work and process energy, with normal power, machinery and throughput limits. At the same crew/power this means roughly ten times the duration. This is a proposed interpretation of “burdensome”; do not multiply time, crew and power independently and accidentally charge 100× or 1,000×. Whether the multiplier should instead refer to the full recursive build is still a tuning question.
- A disassembly step does not also charge for dismantling components it returns intact. Deeper steps pay their own cost.
- Account for contents and damage. Loaded vessels cannot discard their contents; spacecraft inventory starts dry. Broken equipment must not become pristine components through a free repair loophole. Component age/damage handling needs a conservative policy compatible with existing pooled wear, without unique object inventories.
- Do not have automatic construction silently dismantle working assets to find an ingredient.

Validate mechanical salvage against the **entire elemental-recovery-plus-remanufacture path**, comparing energy, robot work, machine occupancy, time and retained component value. A 10× multiplier alone does not ensure that the current provisional numbers make salvage attractive. Correct over-generous elemental recovery if it undercuts this intended distinction; do not claim the balance is already demonstrated.

Useful acceptance examples: spacecraft → intact tanks/engines/structure; structural module → ordinary metal stock; filled vessel → preserved contents and shell accounting; cancelled salvage → original committed object returned, no retained WIP; broken equipment → no free rejuvenation. Rebuilding and scrapping repeatedly must never manufacture extra matter or bypass wear for free.
