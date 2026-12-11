# Production and Routes — accepted direction

December 10, 2026. Record of user direction, **not a claim that this consolidation is implemented**. Continue the automated Planet B investigation first. Preserve the existing Item, Location, ProcessDefinition and ProcessBatch physical model.

## One place to configure each kind of work

- All transport goes through Routes. A one-time excursion is eventually a finite Route configuration, rather than an unrelated transport interface.
- All production and stock reservation goes through Targets. User-facing navigation can simply say **Production**; avoid exposing “production policies” as mandatory terminology.
- Location Targets remain ordered. Maintain specifies inventory levels, Grow specifies an automatically growing composition, Once specifies finite work, and Reserve protects inventory until its release/handoff condition.
- Items remain the physical inventory and process actors. A Target does not manufacture anything without the local actor, materials, services and time required by its ProcessDefinition. ProcessBatches still own consumed inputs and capacity claims while executing.
- Item pages can show the Targets and Routes using that Item. Move configuration out of scattered item-specific automation as the consolidation is implemented; do not remove existing working automation prematurely.

## Reservations belong in the configuration

The user explicitly links downstream consumers to reservations. A departure may use multiple reservations, for example cargo and propellant. The configuration specifies whether the consumer may draw those claims and whether successful consumption releases/deletes the reservation or leaves it active.

Authorization to consume reserved stock is distinct from consuming it. A failed launch must preserve its claims and inventory. A successful launch transfers the actual inventory into the flight and reduces the corresponding claims atomically. Never count reserved inventory as additional material. Cancellation, expiration, partial use and successor activation must have explicit behavior in the eventual implementation; do not silently release all other consumers' claims.

The current linked Target machinery is a starting point, not yet the complete interface described here. Eventually export/import these configurations as shareable blobs using catalog references. This does not introduce an old-save migration requirement.

## Reusable Mars critical imports

Add an authored **Mars critical imports** composition to the same preset catalog used by players and the playthrough. Separate its continuing replenishment purpose from the bootstrap starter pack. Presets fill configuration; they neither create inventory nor bypass Earth purchasing, tank containment or transport capacity.

Route Target configuration must be authoritative. Today `requestImport` edits generated/legacy `Schedule.rules` directly, including unrelated Earth-to-LEO schedules. A route with a Target regenerates those rows, overwriting such edits. Consolidation must route shortage adjustments through the configured Target (or an explicit additional Target/Route), not mutate derived rows. Reuse one composition across the two freight legs rather than copying private script lists. Avoid accidentally diverting the high-priority satellite route into industrial freight.

## Strategy and playable evidence

Keep the current growth comparison unchanged through year 25. Preserve pre-migration snapshots. The desired next strategy is sustained industrial growth followed by one large passenger conjunction, with a second conjunction only if fleet reuse justifies it. Do not replace this with repeated tiny human stages or prepare a million-person permanent LEO settlement merely as a staging prerequisite. Passenger transit remains awake and provisioned.

Defer the top-level completed-state menu until the internal playthrough actually achieves its objective. Do not ship an incomplete-checkpoint browser or temporary incomplete labels. Keep diagnostic saves in the repository for development; add each endgame state to the UI only after it is achieved. The provisional browser was removed following explicit user correction.

No tank-model redesign is authorized here. Keep full/empty/remainder Items and chemically compatible vessel families. A site storage summary may later improve visibility without changing those mechanics.

## Scarcity versus freight management

A shortage of imported copper can legitimately limit copper-intensive expansion while other feasible production continues. Do not compensate for that by granting free material or shortening real modeled travel. However, first eliminate avoidable allocation failures: the completed 25-year comparison leaves zero electronics/copper on Mars, and a favorable-date departure quote chooses 100 tonnes of polymer ahead of available electronics. Same-priority legacy rows are processed in insertion order. This is not evidence that natural scarcity alone explains the slower growth. See `playthroughs/mars-growth-restored/freight-quotes.json`.

## Priority correction after industrial audit

Restore Mars industrial expansion before further passenger work. Copper belongs in the local production composition; removing recurring copper imports must be paired with sufficient local processing capacity. Do not hide this behind arbitrary dynamic import requests. The route-composition relative-shortage bug is fixed; integration of the existing service with authoritative Targets and Earth repair-input protection remain pending. See `playthroughs/mars-target-audit/README.md` for the actual inputs, throughput and repair probes.

## Mixed shipments and upstream response

A repeating route Target should carry its authored composition together, subject to physical whole-item/tank constraints. Choosing one entire shipload of the most deficient material is not an implementation of that mixed-cargo requirement. Maintain targets may adjust shipments for existing and incoming stock; their semantics must not be confused with a repeating flow composition.

For local Grow, imports of an output or intermediate must reduce the corresponding remaining production and upstream input requirements. Derived work must be recomputed from current Targets/inventory/committed work, not retained as monotonically increasing private process targets. Explicit buffer Targets can preserve deliberate reserves. Fix and verify this before inferring which materials must be imported or changing copper throughput. A repeated seed package may serve as a simple experimental import composition once these semantics work.

## Superseding production clarification

The user's intended production model does not generate upstream ingredient requests at all. Intermediates and end products are authored explicitly in the Location Target composition. Each actor checks its own process outputs against active Targets and selects the most deficient feasible recipe, trying other demanded outputs when inputs or capacity block the first choice. Earlier language about recomputing recursive upstream requests was the assistant's mistaken interpretation, not an accepted requirement. Mixed cargo is implemented and committed first; the direct-output production model is tested afterward.


Implementation experiment: [Direct Location inventory Targets](direct-location-targets.md) now describes the direct actor scheduler, explicit intermediate composition, whole-machine feasibility checks and controlled strategy comparisons. Runtime demand at planned locations no longer derives upstream requests.
