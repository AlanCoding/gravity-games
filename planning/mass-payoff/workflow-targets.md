# Target workflows

## Recovery-first follow-up

Eligible `Reduce` Targets are matched before all output-demand Targets, regardless of their list position. Reduce work may consume stock covered by an **unspent** Reserve or inherited claim. Those claims then wait for replacement stock; materials already consumed into active batches and occupied actors remain unavailable. Missing ingredients still block work, disabled actors stay disabled, and default repair-before-scrap recipe order remains intact. Existing living/maintenance admission precedes ordinary work. This is fixed precedence. Ordinary direct input requests now share remaining material with automatic whole-output reservations; see [the allocation model](quantized-grow-reservations.md).

The Planet B preset now includes a parallel Mars damaged-equipment Reduce Target with zero caps. Growth never hands off to that Target or to the human-preparation branch: all run concurrently when eligible. The 100,000-robot threshold is a separate gate; Mars Grow retains its own 2,000,000-robot stop condition. The alternate topology of a capped Grow followed by both an uncapped Grow and support preparation is supported, but was not needed to keep growth active here.

The earlier investigation used a fab-specific ladder. That branch and its UI button/runner commands have been removed. Preset-click count must not be presented as the number of decisions needed to author the expanded configuration.

Implemented December 10, 2026. Targets remain shared inventory objectives. A node owns either a Location production target or a Route target; it does not own inventory, machines or a private executor.

## Definition and execution

`Target.workflow = { dependsOn: string[], activatedAt?: number }` adds AND dependencies on globally identified Targets, across any locations or routes. Roots run in parallel. Fan-out and fan-in are supported; cycles, missing IDs and rewiring in-flight/running work are rejected. Completed milestones remain completed even if their inventory is subsequently consumed.

Optional `Target.condition` is either:

- `Inventory`: explicit location and Item quantities, all of which must be present. This counts real stock using existing tank-content and robot-pool accounting, not projected batches or inbound ships.
- `Window`: period, offset, before/after tolerances and earliest time, in seconds. The event clock wakes at the opening boundary. A gate latches when reached; it does not impose a new cliff on later route departures. Existing departure delta-v/payload rules continue to apply.

Grow may have an Inventory condition and finish when it is met. The same condition mechanism works for another finite workflow stage. `Gate` is another Target mode that performs no production or transport: it observes a condition and finishes. Maintain stays active indefinitely unless explicitly given a completion condition or canceled. The Planet B preset keeps permanent support active and uses a separate readiness Gate.

Once still credits actual production completions or route arrivals. Completing a Target stops new admissions but does not cancel already committed ProcessBatches or flights. Reduce still prioritizes consumption of unwanted inputs. Existing exclusive `nextTargetId` reservation handoffs remain available; dependency fan-out does not duplicate reservations. An inherited claim stays protected while its recipient waits for other predecessors. Cancellation disables a node and releases its claims; it does not count as completion for its dependents.

`advanceTargetPolicies` evaluates a bounded fixed point at ordinary event boundaries. It changes eligibility only. Production, purchases, physical fills and transport use their existing transactions, delays and mass accounting. No stock grants or hidden callbacks perform workflow stages.

The long run exposed an arrival-age collision: a maintained resident cohort and the newly credited arriving robots could have the same due date. Arrival now selects the unmaintained cohort created by `credit`, matching its grouping predicate. It preserves both the resident ages and transported ages, rather than weakening the accounting check. A regression fixture covers this collision.

## Initial strategy

The UI's Planet B workflow setup and the recorded playthrough call the same `configurePlanetBWorkflow` function. One setup action configures the following graph, including daily production cadence:

```mermaid
flowchart TD
  E[Earth industry Grow + ship Reduce] --> F[Standing freight and fleet services]
  S[Four seed carriers + first seed to LEO] --> L[First seed to Mars: at least 80 t payload capacity]
  L --> B[Bulk seed stock routes]
  B --> R[Mars 1,000 robots and a factory]
  R --> I[Critical-material freight and Mars returns]
  M[Mars industry Grow] --> T[Mars 100,000 robots]
  T --> P[Maintain permanent support for 1,000,000]
  P -. observed inventory .-> Q[Permanent support readiness Gate]
  Q --> K[Orbital habitat and provisions freight]
  K --> O[Orbital inventory readiness Gate]
  O --> W[Conjunction gate: ±20 days]
  W --> A[Once: awake passengers Earth to LEO]
  A --> C[Once: awake passengers LEO to Mars]
```

This is authored strategy, not a claim it wins. The actual graph contains parallel production/repair, orbital assembly and hardware-production nodes as well. A paid Earth fleet buffer of 64 hulls is active only while the first seed is being delivered. Bulk seed transport outranks the later critical-material feed, and the later ship ferry waits for the seed milestone. Mars Grow has an optional 2,000,000-robot completion cap, so starting support preparation at 100,000 does not stop growth. Routes keep their separate fleet caps and priorities; workflow ordering does not grant exclusive access to ships unless a reservation does so.

Oversized orbital installation bills are expanded at **preset configuration time** into their authored component bills for freight; no runtime machine discovers upstream demands. This is an explicit displayed configuration, not automatic dependency propagation. The downstream assembly target uses the local inventories and ordinary recipes.

## Saving for indivisible industrial expansion

Eligible Grow recipes that fail admission for missing material now create saved `AutomaticReservation` records. They accumulate a direct bill for one whole recipe batch, share available material with ordinary production, and yield to Reduce/living/upkeep. They are visible in the reservation list, never workflow nodes. See [implemented model](quantized-grow-reservations.md). The old staged-fab runs remain historical evidence of the failure this replaces.

## UI

Play → Workflow shows nodes, dependency edges, locations/routes, waiting/running/completed states, and inventory threshold progress. Each node exposes its mode, composition, condition and predecessor IDs as editable JSON. A form adds condition nodes. This is a preliminary developer-facing editor, not a finished graphical drag-and-drop builder. Completed nodes are immutable through this editor. Production/route setup remains in the existing views; the graph includes those Targets automatically.

## Audit of remaining model boundaries

- The workflow campaign uses explicit Location Targets. The legacy item-based recursive planner remains for other presets/sites without a LocationPlan; it is not deleted or claimed converted.
- Standing market purchases and tank fills still use SupplyPolicy. A `targetId` association now gates these by their owning active Target, and they are visible in the workflow view. They are not independent graph nodes; this is an explicit remaining boundary.
- Direct manually queued production still exists outside Targets, as do passive service provision and physical wear. This change does not prohibit manual actions or require a solar panel to start a generating process.
- Human support is still compiled from the authored human program. LEO admission currently requires a supported orbital site; awake flights themselves consume finite provisions. This makes the current million-person orbital staging plan much larger than a pure transient transfer model would need.
- Reservation ownership remains exclusive and explicit. Multiple dependency edges are control signals, not claims on the predecessor's materials.
- Route Grow still means an indefinitely repeated composition; Location Grow scales inventory goals with built equipment. They share Target data and dependency semantics but perform different physical actions.
- A new cross-shipment correction prevents a whole fluid vessel from being starved because it exceeds its proportional share of one manifest. Grow considers delivered and in-flight quantities and gives a lagging indivisible item space on a later shipment. It never splits a cargo tank.
- No old-save migration or completed-state UI browser is added. No claim of browser playability testing from unit tests alone.

## Evidence

Run: `npx vite-node tools/mass_payoff_playthroughs/workflow-planet-b.ts planning/mass-payoff/playthroughs/workflow-planet-b 50`.

A fresh runner submits one preset command, then only advances time and records observations. No threshold callbacks or fab-specific commands remain. Raw saves, commands, annual samples and node-transition logs remain local and ignored by Git. Reports expand the configuration and record measured outcomes separately.

## Remaining allocation boundary

The new equal input sharing applies to direct production admissions and automatic material claims at a Location. It is not a universal fair-share scheduler across routes, purchases, machinery capacity and all workflow nodes. Routes retain dispatch priorities and supply policies their own loop. Active batches keep their materials and occupied actors; Reduce cannot preempt them. Equal sharing also cannot guarantee that an insufficient seed funds a complete bootstrap chain.
