# Items and ProcessBatch execution

Status: implemented for new version-4 worlds, December 7, 2026. [Robot charge and single-remainder pools](robot-charge/README.md) supersede the mobile-robot startup and tank-lot details below. [Normal-start Mars evidence](playthroughs/mars-robot-charge/README.md) demonstrates battery-powered deployment and local mineral construction. Planet B remains blocked by the current settlement and passenger model. Old-save migration is out of scope.

Old-save migration is not required now or as follow-up work. Incompatible saves may be rejected and preserved; no converter is planned. Current implementation uses explicit refundable return containment for delayed gas inputs; unused source-vessel contents remain available locally. This conserves physical shells while avoiding commitment of an entire source reservoir.

## Agreed model

- One inventory per Location; identical Item types at that Location are fungible. Online/offline/broken are meaningful Item types, not individual objects or private project inventories.
- Commissioned online equipment supplies services or performs production. Its material bill includes connection hardware, installation metals and other necessary integration costs. No separate distribution-network Item or wiring simulation.
- Humans are always biologically online. Default living biomatter to the same treatment; do not invent an offline living state. Stored equipment, beginning with offline solar arrays, does not suffer storage-time breakdowns.
- Sufficient online repair capacity, actual maintenance parts and operating power prevent scheduled breakdowns of covered equipment. Repair bots also require upkeep. Human livability includes this maintained online infrastructure as shared location capacity.
- Quantities become floating-point numbers in catalog units, with shared display formatting. Physical accounting remains required; bit-exact integer micrograms do not.
- Every executable process definition names a primary actor Item type. Concrete work identifies its Location, definition, quantity and actor allocation. Assistants are additional requirements, not substitute primary actors.
- A `LocationItem` entry has an ordered list of automatic processes. Catalog defaults initialize it; the player can reorder it and reset it to defaults. No fractional allocation controls. Missing inputs block a start, not the existence of the configuration.
- Specialized chemical steps should have independently buildable equipment. Multiple-process actors remain useful for feed-dependent plasma recovery and repairs. Construction robots do not independently choose things to build.
- Automatic configuration and concrete work are separate. Turning automation off stops future starts. Cancelling concrete work does not change automation; enabled work can start again later.
- Inputs leave inventory when a batch starts. The active batch owns those inputs for mass accounting. Completion adds outputs; cancellation adds the original committed inputs back. Cancellation is whole-batch only. No retained paused work or partial cancellation.
- Borrowed machinery stays in inventory and has counted busy allocations. One million robots can have 1,000 assigned to each of two projects, leaving 998,000 free.
- `ProcessBatch` is the single concrete work model. Remove the separate `ConstructionProject` model. Discrete inputs/outputs impose whole-quantity constraints, not different execution types. Committing a feasible construction solution saves its chosen tree through linked queued `ProcessBatch` records immediately; queued records own no materials or equipment until they start.
- Missing indispensable local feed still prevents committing a construction solution. Waiting projects and passenger layover redesign are deferred, possibly indefinitely.
- Component scrapping is deliberate work with substantial robot/energy cost, approximately ten times corresponding assembly work. It conserves physical components and material.

## Definitions and records

Use consistent CamelCase model names. `ProcessBatch` is the single concrete execution model, replacing the proposed `ConcreteProcess`, `MaterialBatch` and `ConstructionProject` models. Do not introduce separate discrete/continuous batch types or an executable/composite class hierarchy:

| Record | Owns |
| --- | --- |
| `ItemDefinition` | Physical properties, component/commissioning bill, online/offline/broken relationships where applicable, service supply, baseline demand and maintenance requirements, capabilities, default automatic-process order |
| `ProcessDefinition` | Primary actor, material inputs/outputs, assistants, working service requirements, throughput/work, optional delay and environment restrictions; Item quantity constraints determine feasible batch amounts |
| `LocationItem` | Location and Item type, inventory view, Auto on/off and ordered process entries; one entry per type, never per physical unit |
| `ProcessBatch` | Queued/running/completed/cancelled state, aggregate quantity, committed input receipt, planned outputs, start/due time, allocations, dependency/child IDs and saved construction-solution explanation where applicable |

Keep a single authoritative physical ledger. `LocationItem` UI may join that ledger with configuration and a derived busy/free index; it must not introduce another on-hand quantity to synchronize. An Item's available actions can be indexed from process definitions, rather than duplicating actor authority in two catalogs.

Persist preferences even when stock reaches zero. A delivery or newly built machine must not turn previously disabled automation back on. Apply catalog defaults once on first appearance; explicit reset applies the current catalog defaults thereafter.

Passive capacity such as solar generation or radiator rejection need not create fake material batches. It is derived operating capacity supplied by actual Items. Transport remains its own physical lifecycle; production cancellation does not undo an already launched flight.

## Online Items and commissioning

Use ordinary Item definitions, not a new installation entity. `SolarArray`, `OnlineSolarArray` and `BrokenOnlineSolarArray` are schematic CamelCase names; apply the repository's established ID conventions in saved catalog data. Online and offline variants aggregate by type at a Location, like full/empty tank variants.

Commissioning is an ordinary `ProcessBatch`:

`SolarArray + connection metals/components -> OnlineSolarArray`

The online Item's mass and composition include everything retained by that operation. Any construction waste is explicit output. Power-consuming factories likewise have their required integration hardware included in their commissioned construction bill. There is no `PowerDistributionNetwork`, connection-slot limit, cable routing, per-consumer network assignment, or reconnect action when a source changes. At the UI level, “Build factory” requests the usable online result and the construction solver includes the commissioning dependencies automatically. Offline outputs remain useful for shipping and component assembly.

Solar-array failure removes that source's power contribution. It does **not** remove a factory's connection hardware, charge the factory metals on the next tick, or require every consumer to reconnect. Repairing the source consumes its defined replacement parts, preserves intact installation hardware and returns equal-composition displaced material as residue. Do not charge its entire original commissioning bill on each repair. Full replacement/decommissioning recipes explicitly recover reusable mounting/connections or output their material; nothing disappears.

Scope: introduce online counterparts for deployable local industrial equipment and service infrastructure, including arrays, radiators, factories/chemical units, habitats and repair equipment as appropriate. Ordinary materials, components and tanks do not gain an online variant merely for being present; a tank can serve as containment without a new global “online everything” rule. Humans retain their existing resident types and baseline support. Living biomatter remains living; dead/processed biomatter is different material content, not a free off switch. Spacecraft remain fixed self-contained designs rather than receiving site-online variants.

Component and spacecraft recipes consume offline hardware. The solver must not silently decommission active infrastructure to obtain ingredients. Default transport loading selects offline transportable hardware; commissioned installations must be decommissioned before shipment. Decommissioning is an explicit process, checked against the remaining site's services and support. It returns the offline hardware plus recoverable installation material/components and any residue through a conserved bill. There is no free toggling between online/offline states.

Online status and automation are independent. Turning Auto off stops future `ProcessBatch` starts; it does not decommission hardware, stop its service contribution by definition, remove its baseline demand, or freeze online wear. Preserve the online `LocationItem` preferences across zero quantity and later recommissioning. Stored manufactured equipment supplies no operational services or production capacity and does not acquire storage-time wear in this MVP. Preserve existing accumulated wear in pooled cohorts when decommissioning, transporting, cancelling and recommissioning; storage stops further aging, not past aging. Actual repair/replacement is the only way to restore working life.

Mobile construction robots are directly working-ready Items with integral batteries and cooling. They have full/empty/one-remainder charge variants and require no commissioning. `OnlineRepairBot` is a dedicated maintenance role, not automatically interchangeable with a construction robot. Its rated upkeep capacity and any explicitly supported repair jobs share one finite work budget.

Commissioning costs, durations and parts bills should be explicit provisional catalog numbers with evidence labels. Include them in construction trees, total mass, service requirements and salvage calculations. Do not claim new physical coefficients are validated before testing them. An independent seed crew can commission the first installation; catalog actor requirements must not create a cycle requiring an online factory merely to commission that same first factory. New-game seeds must explicitly contain the paid-for working-ready assets and commissioned mass needed for bootstrap; revise source/baseline accounting rather than adding unaccounted connection metal to starter stock.

## Services at Location scope

Online Items provide services at their Location; they do not need perpetual “generating” or “living” batches merely to contribute baseline supply or demand. Keep three distinct responsibilities:

1. `LocationItem` quantity and operating eligibility determine supply and baseline demand from its Item definition.
2. `ProcessBatch` owns committed material and adds service demand required by its work.
3. Work allocations mark equipment/worker quantities busy where work needs that capacity. Presence, service contribution and exclusive occupation are not interchangeable.

Derive the Location balance for each service: operating supply minus baseline demand minus active work demand. It is a derived view, not a second material inventory. Power and cooling use W internally (MW in presentation); data transfer uses bit/s. Inference in tokens/s is an optional future service, not a new human-work requirement for this refactor. Unused service capacity does not accumulate, and cancelling work does not refund already delivered service.

Only eligible online arrays/radiators supply site power/cooling. Providers with operating requirements contribute only when those requirements are met; an unpowered computer supplies no free inference. Charge each baseline/working requirement once. Validate the finite catalog's service dependencies; do not introduce a general optimizer for arbitrary service cycles or assume ungrounded circular supply is available.

Humans' baseline support continues while they work. A repair assignment can occupy labor without assigning the person exclusively to a “living” batch. Food/water/waste still pass through actual material transactions. Busy worker quantity and service-provider quantity are not automatically the same calculation: a person remains alive while busy, and a panel can serve several consumers without being exclusively reserved once for each. Conversely, equipment physically committed into a batch or broken cannot also supply the location.

Spacecraft keep fixed onboard provision. Embedded components are not separate local inventory and their internal capacity is not added to the site's pool. Constructing/servicing a ship can draw local services; a flight cannot borrow its departure site's MW.

### Preventive maintenance — accepted rule

The user chose: **prevent scheduled breakdowns while sufficient maintenance is supplied**, rather than requiring every covered device to break and wait through timed repair. Treat `OnlineRepairBot` as real maintained infrastructure with quantified service capacity, operating power/cooling and parts requirements. This is the accepted closed-support abstraction; it is not a full reliability simulator.

Item definitions specify maintenance workload and material replacement rates. Aggregate demand across online quantities and compare it with effective online repair capacity. Include repair bots' own maintenance and energy in that same finite balance; no infinite recursive “a separate robot for every robot” tree. A bot busy with unrelated work cannot supply the same maintenance labor simultaneously. The actor/capacity accounting must support this without inventing a permanent fake batch to justify being online.

Execute the material part of maintenance in grouped `ProcessBatch` work per Location/definition/tick: debit real parts, use actual working capacity and power, and produce displaced material/residue with conserved composition. At the boundary, apply coverage only for maintenance actually delivered; do not give credit for missing inputs, a cancelled batch or future completion. Never increment a covered cohort's failure countdown and also charge preventive upkeep as if both regimes applied. The same uptime accounting must avoid multiplying maintenance for a fleet by the number of delayed production batches it supports.

Implementation default: funded maintenance prevents new wear for the covered operating interval; uncovered online operation advances the existing remaining-life accounting. Existing damage or overdue repairs are not erased by merely enabling maintenance. Offline storage freezes that remaining life. Paid explicit repair/replacement may restore life according to its recipe. Keep pooled cohorts/aggregate carries rather than one counter per machine. No random catastrophic failures in this MVP; model predictable wear, inadequate upkeep and explicit physical damage already represented by content.

Maintenance has an enabled, visible default automatic entry for the relevant repair actor, with ordinary list order/settings. Turning it off has a real effect; do not secretly maintain equipment against those settings. Essential maintenance consumes capacity ahead of discretionary work through the shared support/admission constraint, not through private human-owned robots. Where service eligibility depends on material upkeep, an installed-but-unfunded repair bot does not certify a maintained habitat.

### Capacity checks and fallback

Construction ordinarily takes offline components, so it cannot accidentally consume generating arrays. Explicit decommissioning, scrapping, population admission and new work still check the actual post-change service balance and shared human-support condition. Do not count future outputs as current supply, silently decommission providers, or cancel unrelated jobs to make a deliberate command pass.

When maintenance is insufficient, covered stock remains protected and uncovered stock follows its remaining life. If a real failure occurs, retain the broken Item with its installation materials, recompute supply, and cancel/refund optional whole batches in deterministic reverse priority if needed. Recompute after each cancellation. Auto settings remain unchanged; invalid work cannot restart into the same deficit. Restoring generation supplies existing factories without new interconnection charges.

A correctly provisioned, maintained support installation must run through repeated old lifetime boundaries without routine interruption. If essentials nevertheless become infeasible with no physically viable recovery, retain the existing no-death world-clock guard and report a playability failure. A stopped clock cannot finish a timed repair; do not portray that guard as recovery or add unaccounted emergency supplies. The accepted maintenance abstraction should make this an exceptional invalid-state boundary, not the normal aging loop.

## Ordered automation

The latest user direction resolves the earlier multi-recipe question: multiple automatic recipes are represented by a priority list, not percentages or player-assigned fractions.

Proposed UI: an overall Auto toggle, pictured process rows with enabled state and reorder controls, and **Reset to defaults**. Each row can show running quantity or a short blocker. Disabling a row, reordering, and reset affect future starts only. Reset restores the catalog list, order and row enablement; preserve the overall Auto toggle to avoid starting a deliberately disabled machine just by resetting its list.

Suggested default categories:

| Actor | Default automatic behavior |
| --- | --- |
| Online dedicated chemical or refining unit | Its ordinary production process |
| Online plasma-arc plant | Explicit ordered recovery recipes for designated slag/residue feeds |
| Online robot-repair factory | Repair construction robots, then service robots; order editable |
| Online general-purpose factory | Empty automatic list initially; explicit construction requests use it |
| Construction/service robots | No autonomous building choices; assigned to requested processes or defined services |
| `OnlineRepairBot` | Preventive maintenance as the default service-support workload; explicit repairs where supported |
| Other online multipurpose equipment | Audited explicit defaults; knowing a recipe does not automatically enable it |

The plasma list is a list of specific processes/feed recipes, not a new universal “trash” property of Item. Do not automatically destroy working equipment, useful construction components, biological circulation feed, people, or customer packages. A mineral residue can still be useful elsewhere; the visible list makes that choice inspectable and changeable. List eligibility remains limited by the actor's supported processes. No new global natural/consumed classification.

At a scheduling boundary, visit enabled rows in order:

1. Check local inputs, containment, environment, power and currently free actors/helpers.
2. Start a feasible aggregate batch using as much available capacity as its defined batch rule permits.
3. Debit inputs and allocate equipment immediately, before considering the next row.
4. Continue down the list with the remaining capacity. A blocked row does not block later feasible rows.

This is strict priority. A perpetually supplied first process may occupy all machines; lower rows can starve. That is understandable behavior for this control, not a reason to add hidden fractional sharing. Reordering does not interrupt existing work. Newly acquired capacity follows the same list. Failed starts produce a blocker, not an ever-growing collection of queued jobs.

For continuous production, the configured simulation batch interval determines input admission volume; for discrete repairs, start a whole counted batch bounded by available broken inputs and equipment. Do not start an infinite-duration job just because a process is automatic. Derive physical rates internally, but never require player-entered fractions to operate this interface.

Proposed cross-source ordering: retain essential support feasibility first; within remaining service capacity, explicit queued work precedes automatic production in stable priority order. Existing transport priority schedules retain their documented behavior. The actual shared dispatcher must settle all allocations atomically and deterministically; no caller gets to allocate the same machine twice.

## Catalog audit and specialization

The current catalog's generic `chemical-plant` hosts thirteen recipes: ammonia splitting; CO₂ and water electrolysis; water, methane, steel and polymer production; carbon oxidation; oxygen, hydrogen and nitrogen liquefaction; ice melting; wastewater recovery. The intermediates exist, but independent equipment for these steps is not yet fully modeled.

Other current multi-recipe hosts include refinery (mineral routes and recycling), factory (assembly/manufacturing/disassembly), plasma-arc plant (different residues), food bioreactor (food/biomatter), robot-repair factory (two robot types), repair unit (multiple repairs/transfers and auxiliary work), and human preparation/reanimation chambers (person-type variants). Some catalog `uses` entries are assistants, not hosts; do not infer the primary actor by taking the first `uses` entry.

Implementation must explicitly classify each operation, including hardcoded atmosphere capture, vessel transfer, driver charging and crew preparation. Introduce specific equipment for independent chemical steps with plausible composition, mass, power and throughput. Update build trees, defaults and support requirements together. General-purpose hosts can remain where that is a useful physical abstraction; the ordered-list model handles genuine exceptions without making every chemical plant universal.

## Material ownership, allocations and cancellation

For any active batch, its input receipt is authoritative physical stock. Its planned outputs are not additional mass. On completion, replace that owned stock with its products in ordinary inventory. On cancellation, return its original committed physical inputs and discard the output plan. This intentionally treats unfinished internal transformations as reversible bookkeeping until completion, in accordance with the requested game abstraction.

Borrowed actors/helpers are different: they remain on hand but cannot simultaneously work, ship, or be consumed elsewhere. Derive:

`free(location, item) = onHand(location, item) - sum(active allocations)`

All busy quantities must link to live concrete work. Count a primary actor only once, even if it also satisfies a function requirement. Queued/terminal work holds no allocations. Never hide double booking by clamping a negative free count to zero. Maintain a derived allocation index for efficient queries, rebuild it on load, and test it against a direct sum. Power/cooling claims follow the same single allocation authority, although MW is capacity, not material stock.

Cancellation commands operate atomically on a snapshot of the selected work:

- Individual: cancel the whole concrete batch, regardless of multiplicity.
- Project: cancel its unfinished child processes; completed intermediates remain ordinary inventory.
- Location: cancel queued and active production/material batches at that Location, including automated work. Do not secretly exclude human-support work. Already departed flights are outside this production command.
- Cancelling a required predecessor also cancels its unstarted dependent project branch; it must not count as satisfying that dependency.
- Repeated cancellation is harmless. No refund of spent time, electricity, money or already incurred machinery wear. Purchased inputs are returned as physical stock; a completed purchase is not reversed.
- Automatic settings remain untouched. Restart can occur at the next scheduling boundary, never recursively inside the cancellation command. A future notice is recorded in [eventual UX tasks](eventual-ux-todos.md).

Replace process pause controls with cancellation and automation controls. If machinery/power loss makes active work invalid, use the maintenance/failure strategy above: cancel/refund affected whole batches, shed optional work in deterministic priority order, release allocations, and report the blocker. Keep the world-clock pause and existing no-death safety boundary; do not solve shortages by leaving ownerless busy machinery or inventing human supplies.

### Containment and provenance need explicit receipts

Current gas withdrawal changes full vessels into empty/remainder variants while returning only a logical gas debit to the caller. Those replacement vessels may then be used elsewhere. A future cancellation cannot safely restore the old inventory snapshot or assume an empty receiving tank still exists.

Implementation baseline: commit selected whole source vessels into the batch, including their unused contents as pass-through material. Completion returns unused contents/shells alongside products; cancellation returns the original vessel Items. Commit required output vessels as well. This ties up some surplus gas during a batch, but gives honest, guaranteed containment without a second tank-reservation system. This is a conservative implementation choice within the agreed cancellation rule; validate its effect on support buffers. If it makes ordinary processing impractical, use explicit protected return containment without weakening refunds or introducing loose gas.

Receipts also retain original source Location and relevant pooled wear information. Cancelling atmosphere capture must return extracted stock to its source, not turn repeated cancellation into free local mining. Refunding a used component must not rejuvenate it. Never roll back unrelated work performed since this batch started.

## Discrete multiplicity and continuous delay

A discrete process can represent one million robots with one count and bounded metadata. Its inputs commit together, outputs arrive together, and cancellation refunds the whole group. Existing finite waves may retain their slower duration at limited concurrency; they must not expose completed partial outputs while still offering a whole-group refund. A finite target spanning multiple independently completed batches is a separate future convenience, not a prerequisite for counted discrete work.

Continuous processes admit material in configurable steps, initially hourly. Inputs for that step must already exist locally. Industrial batches retain their machinery/power claim for at least the admission interval, and longer residence delays retain their `ProcessBatch` until due. This prevents robot recharge from reusing industrial power already promised for that interval. Biological/service flows whose power is covered by passive baseline demand can settle at the boundary. Never bank missed production during blocked hours or spend tomorrow's delivery today. Use the same admission, ownership, completion and cancellation lifecycle for all batches. Discrete inputs and outputs constrain allowable quantities: no half robot, even when the other ingredients are bulk materials. Throughput, work and optional delay remain physical definition parameters; they do not require a discrete/continuous execution-mode split. Enforce feasible amounts before admission rather than rounding outputs after consuming inputs.

For 1,000 identical machines at one `LocationItem` running the same process during one hourly admission tick, create **one aggregate `ProcessBatch`**, not 1,000 entries. Debit the aggregate input quantities immediately; the record schedules the aggregate outputs for their due time. Its input receipt supports mass accounting and cancellation but is not available local inventory. A discrete process consuming bulk materials follows the same ownership rule: bulk inputs do not imply a continuing draw after the batch starts. Separate recipes, completion times or independently cancellable project requests remain separate batches; do not split by physical machine.

For example, 1,000 machines each admitting 100 kg/hour with a three-hour delay admit 100,000 kg into one `ProcessBatch` at each hourly tick. That batch records the recipe's corresponding outputs and one completion time. If there is no meaningful delay, the batch can start and finish at the same boundary without retaining an active record.

Throughput and residence delay are distinct. One hundred machines feeding a fourteen-day pipeline must not require another hundred machines for each hourly `ProcessBatch`. Use a shared concrete running allocation for that Location/actor/process and link its active `ProcessBatch` records; allocate the participating machines once. Keep occupied capacity attributable to the live pipeline as it drains after Auto is turned off. Process definitions specify occupancy and operating power during delay; do not multiply per-hour work by fourteen days merely because output is delayed. This small shared record is justified even though individual continuous machines have no individual process objects.

Group equivalent `ProcessBatch` records only when actor allocation, material receipt, due time and cancellation ownership remain equivalent. Work belonging to different root requests must remain independently cancellable. Runtime and save size scale with distinct types, active aggregate work and delay horizon, not physical unit count.

## Saved construction solutions within ProcessBatch

There is no separate `ConstructionProject`. Persist the chosen solution and all its queued `ProcessBatch` IDs in one transaction. Use dependency/child links between batches to retain the reason for each intermediate operation. Queued batches have no committed material, equipment or completion time until they actually start.

Proposed simple representation: the requested final operation is the root `ProcessBatch`, and prerequisite batches link beneath it. For “build ten robots,” the final assembly batch depends on battery and power-electronics batches as needed. The root retains the chosen solution explanation and requested result. It uses exactly the same execution lifecycle as its prerequisites; no synthetic parent needs to consume the entire recursive bill a second time. Tree progress is derived from the linked batches, separate from the root operation's own execution state.

Start each batch only after its dependencies complete and the ordinary compiler admits it against current local inventory. Missing intermediates produced by those prerequisites are legitimate dependency waits; missing indispensable raw feed or a manufacturing seed still rejects the initial solution. Completed intermediates enter shared local inventory. Other work can consume them and temporarily block a later batch; expose that blocker. Opening the saved solution must not silently regenerate a different tree against today's stock.

Cancelling a root request cancels its unfinished linked batches. Refund only inputs actually owned by each running batch, once; queued batches refund nothing. Completed prerequisites remain completed and their products remain ordinary stock. Dependency links must not duplicate a shared prerequisite's material ownership. Cancelling a required predecessor stops its unstarted dependent branch. Independent automatic equipment may still start new work according to its unchanged `LocationItem` settings.

The UI can still call a linked build a “project” conversationally, but its model and saved identity are `ProcessBatch`. Show explanations such as “LOX tank for Starhauler” and allow individual-batch, entire-build and location cancellation without a second project lifecycle.

## Human support from a stable online requirement graph

Refactor the support catalog around a stable, location-qualified requirement graph: resident types depend on online habitat/biological capacity, actual food/water/air circulation, power, cooling, other defined services and sufficient supplied online maintenance. The graph and formulas are catalog definitions; population mix, installed quantities, current feeds and configuration are runtime inputs. Do not search a newly invented alternative industrial ecosystem on every tick or recreate per-person settlements.

The query remains a shared inequality: given the Location inventory and operating configuration, what whole population can it sustain? Sum demand across residents before rounding discrete equipment. Existing/intermediate online assets satisfy the graph; only actual deficits require construction. No private per-person robots, factories, tanks or minimum stock entitlements. Returning capacity is conservative and must respect local habitat/environment restrictions and incoming passengers already promised admission.

“Static” means stable requirement topology, not frozen resource values or immortal equipment. Use explicit per-unit throughput/service/maintenance coefficients and modest physical startup/circulation buffers. Actual food, waste and replacement parts must still move through `ProcessBatch` accounting. `OnlineRepairBot` provision is a first-class livability requirement, with parts/power/upkeep included, not a Boolean that silently creates matter. The formula can be precompiled and cached by location/population/configuration revisions rather than continuously replanning every repair scenario.

The existing specialized human planner may supply reusable demand/flow calculations, but must be adapted to this stable online graph and common service/allocation authority. Remove assumptions that stored factories/arrays contribute operating capacity. Account for commissioning materials in all support estimates. Do not run the old hidden rate program beside the new ordered automation or double-book the same maintenance crew. Enabled recipes and actual service supply must agree with what the capacity query assumes. Validate simple dispatch behavior against clean-water startup and closed-loop references; resolve catalog/order issues without adding player fractional controls.

Humans remain always biologically online, including while repairing equipment. Existing transit/hibernation states retain their separate physical semantics; do not introduce an offline-human storage escape hatch. Default living biomatter likewise retains its physical support/consumption rules. Passenger layover redesign is out of scope.

Recompute Earth/Mars support requirements after commissioned bills, dedicated chemical units and the maintenance policy are implemented. Prior measured masses are evidence for the old runtime, not estimates for the new design. A maintained installation must survive more than one historical replacement cycle without repeated safety stops or implicit replacement donations.

## Floating quantities and component scrapping

Convert inventory, process counts/receipts, shipments, support progress, variant contents, purchases and persistence consistently to numbers. Use kilograms for bulk and whole counts for discrete Items. Reject nonfinite values and genuine shortages. Numerical tolerance must relate to the local operation, not planetary mass; display rounding never changes stock. One quadrillion is representable as a whole number, but unit resolution above JavaScript's safe-integer range is not promised.

Preserve immutable remainder-tank types with precise numeric definitions and stable identity; rounded labels cannot be keys. Test repeated transfers, tiny local transactions beside large planetary inventories, save/reload and advancement chunking. Do not invent compensating material to conceal arithmetic drift.

Give composite Items a canonical recoverable component bill, independent of their historical construction path. Scrapping is an explicitly requested process with an actor and assistants. Recover one level of retained components, not chemically reverse every ingredient or recreate consumed energy. Return all unrecovered mass as explicit residues and preserve vessel contents. Avoid free repair through disassembling broken equipment.

Proposed initial burden: ten times the corresponding assembly step's robot work and energy, approximately ten times its duration with the same crew and power. Do not multiply time, crew and power independently. Compare against the entire elemental-recovery-plus-remanufacture path; current provisional recovery recipes may need correction to make component reuse attractive. Cancelling scrapping returns the original committed object under the same lifecycle as other batches.

## Implementation sequence and readiness

The design is sufficiently specified to implement. The maintenance clarification was answered: supplied preventive maintenance prevents scheduled failures. No remaining product question blocks work. Use the ordinary defaults below and report test-discovered conflicts rather than initiating another broad planning pass.

1. **Definitions, actors and online catalog:** enumerate all executable paths; define quantity constraints, primary actors, online/offline/broken relationships, commissioned component bills and dedicated chemical units. Specify baseline services, working demand, upkeep rates and ordered defaults. Preserve fixed spacecraft and always-online residents. Do not introduce `PowerDistributionNetwork`.
2. **Quantities, transactions and saved state:** convert scaled values to floating catalog units with local tolerances; define input/source/containment receipts, pooled age transfer, one busy/service allocation authority and a versioned save format. Use whole source-vessel commitment as the initial guaranteed-refund implementation described above; validate its buffer cost.
3. **Unified `ProcessBatch`:** implement queued/start/complete/cancel for counted and time-step work, shared pipeline allocation, no partial refunds and no paused work. Persist chosen solutions using root/dependency IDs; add individual/build/location cancellation. Do not change existing flights into reversible production batches.
4. **Online lifecycle and automation:** commission/decommission/repair through the ordinary compiler, default user-facing equipment requests to usable online results, add ordered list/reorder/reset/Auto controls, and implement grouped preventive maintenance. Stored hardware must neither operate nor age. Include robot working power and maintenance self-demand once.
5. **Shared human capacity:** compile the stable online requirement graph, quantify supplied maintenance and operating buffers, use common dispatch/material ownership, and replace the old dynamic assumptions. Preserve no-death admission and incoming-passenger promises. Validate startup and repeated lifetime boundaries before declaring the new support model complete.
6. **Scrapping:** canonical component bills including retained commissioning hardware, substantial work/energy burden, conserved damage/residue, contained outputs and normal cancellation. Compare against elemental recovery plus remanufacture.
7. **Persistence, performance and play validation:** full test suite and physical references, Earth/Mars support costs, large quantities/types/batches, reload/chunking, browser controls and production build. Re-run normal-start support strategy and report progress toward endings separately from provisioned fixture success. No server, commit or push without separate authorization.

Primary code boundaries: `data/catalog.ts`/runtime content for variants, actors and bills; `runtime/state.ts`, `materials.ts`, `production.ts` for ownership, quantities and allocations; `construction.ts` for chosen batch trees; `support.ts`/`human-capacity.ts` for stable requirements and maintenance; `engine.ts` for event order; `persistence.ts` for current-version persistence; UI views for online status, build trees, service totals and automation.

Ordinary implementation defaults: no storage aging for manufactured offline hardware; living biomatter stays biologically online; factory build actions include commissioning automatically; decommissioning recovers explicit installation materials; finite old wear is preserved when stored or cancelled; maintenance is grouped per type/tick; all hardware-related mass remains in Items or live batch receipts. Exact commissioning coefficients are provisional content to document and validate, not new user-facing controls.

Old-save compatibility is explicitly out of scope by user decision. Do not implement migration adapters, legacy online variants, or historical-receipt reconstruction. Preserve/reject incompatible backups without treating this as unfinished work. Any much later compatibility effort requires a new user request and may remain best-effort.

## Acceptance scenarios

- Commissioning consumes offline hardware and explicit integration materials; mass/composition match the online result and residue. No distribution-network Item exists.
- A spacecraft can consume/ship offline arrays without changing site generation; online arrays cannot satisfy that recipe until explicitly decommissioned. Decommissioning checks remaining support and recovers accounted connection material.
- Failure/repair of an online array does not consume factory connection metals. Repair preserves intact installation material and charges only its specified replacement parts.
- Offline storage across multiple old lifetime periods causes no new wear, but decommission/recommission/cancel cannot reset existing age or damage.
- Supplied online maintenance prevents scheduled failures across repeated old lifetime boundaries. Parts, energy and displacement residue are real, bot self-upkeep is counted, and maintenance capacity is not simultaneously assigned elsewhere.
- Missing/disabled maintenance gives no phantom protection: uncovered use advances remaining life. Actual failure retains broken stock and sheds optional work; an unsafe settlement is a reported playability failure, not secretly supplied power.
- Human baseline support remains accounted while humans perform work; no exclusive “living” allocation prevents labor. Service providers pay their operating requirements once and do not require fake perpetual batches.
- Two concurrent jobs use 1,000 robots each from one million; free count is 998,000. Cancelling one returns its inputs and frees only its own 1,000.
- One thousand identical machines admitting the same process in one hourly tick create one aggregate `ProcessBatch`, with immediate aggregate input debit and one output due time.
- Mixed bulk/discrete recipes use the same `ProcessBatch` lifecycle; admission respects whole discrete input/output quantities without rounding away matter.
- A million- or quadrillion-unit discrete group creates bounded record counts and has no partial cancellation/refund exploit.
- Committing a multi-step feasible build creates root/dependency `ProcessBatch` IDs and saves the chosen tree immediately. Queued children own nothing. Missing raw feed rejects commitment atomically.
- Individual, project and location cancellation return original inputs exactly within numerical tolerance, preserve completed components, release all relevant allocations and remain idempotent.
- Cancel an automatic repair batch: broken robots return, Auto stays on, and the next scheduling boundary can start repair again. Disable Auto: existing repairs finish and new repairs do not start.
- A plasma plant skips an unavailable first feed, processes the next available designated residue, and respects reorder/reset. Useful equipment is never automatically scrapped by a catch-all rule.
- Robots never spontaneously choose a building. A newly built dedicated chemical unit follows its default list even if it initially has no ingredients.
- Reordering and reset do not interrupt running batches or forget saved preferences. Persistent missing inputs do not produce growing queues or repeated expensive searches without relevant changes.
- Cancel gas processing after unrelated work elsewhere: contained source Items return without undoing the unrelated work. Capture cancellation cannot create free local gas.
- A fourteen-day pipeline accepts hourly inputs at its rated throughput using one shared fleet allocation. Turning Auto off drains existing `ProcessBatch` records; cancelling releases only capacity whose live work is gone.
- Shared support cannot double-count machinery, ignore list settings or rely on private stock floors. The stable online requirement graph admits arbitrary mixed populations from the shared inventory. Clean-water startup, maintenance and delayed-flow references still work with actual dispatch rules.
- Scrapping returns canonical components/residues, preserves contents and does not rejuvenate damaged stock. Its work and energy compare favorably with elemental recovery plus remanufacture as intended.
- Number conversion preserves bounded local errors, save/reload, chunking and large inventory behavior. Old-save handling states honestly which legacy work cannot supply an original input receipt.

Implementation verification should include focused lifecycle/priority/project tests, existing physical references, large-count and distinct-type benchmarks, browser checks without starting a server unless authorized, and `npm run build`. Current results and any remaining limitations are recorded in the linked implementation report.
