# System breakdown and code boundaries

| Future runtime boundary | Responsibility |
|---|---|
| `model.ts`, `inventory.ts`, `commands.ts` | State, precise quantities, atomic stock transactions and mass ledger |
| `simulation.ts`, `clock.ts` | Ordered events, production intervals, active-play advancing and speed controls |
| `capabilities.ts`, `scheduler.ts` | Equipment, local power/cooling, equal-priority sharing, reservations and continuous processing |
| `transport.ts`, `missions.ts` | Dispatch validation, fleet allocation, travel, capture, return and repairs; service definitions remain separate |
| `economy.ts`, `answerComputation.ts`, `endgames.ts` | Finite Earth markets, purpose-specific installed satellites, ending-specific computation and independent completion records |
| `persistence.ts` | Versioned cookie state, validation, migrations and reset |
| `MassPayoffGame.ts`, `ui/` | Lifecycle, Transport/Processors/Inventories/Blueprints/Endings screens and inspectors |
| Population/habitat and later ecology/jurisdiction modules | Conserved humans and sustainable habitats for Planet B; biomatter, service demand, Money Retired and remaining endings |

## Proposed contracts

- `ItemDefinition`: ID, material form, display name, composition kind and elemental mass fractions, quantity kind, unit mass for discrete items, acceleration limit, typed function providers with fixed units, active-use wear and broken-form transitions. Inventory status changes availability, never identity or mass.
- `LocationState`: one stock ledger initialized with location material forms (Earth excluded from whole-body initialization), operating equipment, environment, restrictions. Available/reserved/processing/damaged stock stays here; in-transit manifests have one owner in the global shipment ledger to prevent duplication.
- `RecipeDefinition`: exact-form inputs, pure-element input selectors, concrete-form outputs including waste, in-use exact items and dimensioned functional requirements (power, cooling, construction), duration in seconds, minimum batch, environmental limits, wear. Separate installed equipment from consumed ingredients.
- `ProcessOrder`: recipe/location IDs, installed equipment allocation and requested processing rate, priority, paused flag, progress and reservations. Store committed progress; derive displayed limiting factors from the current allocation.
- `TransportService`: inventory-neutral control definition with craft class, requested count, ordered stops, load/unload/refuel instructions, manual/automatic mode and dispatch conditions. Creation/deletion leaves physical inventories intact; in-flight missions outlive deleted services. `Shipment` stores actual reserved fleet/cargo/fuel and arrival time, not a promise to fetch them later.
- `GameState`: schema/content version, elapsed seconds from 2027-01-01 UTC, money, locations, processes, services, shipments, market state, scientific work, completion records. Wall-clock timestamps are persistence metadata, not the competitive date.
- `EngineeringParameter`: value, unit, applicability, source, derivation, uncertainty range, and status (`sourced`, `derived`, `design-assumption`, `TODO`). Missing critical parameters must fail content validation rather than silently become zero. This is developer engineering provenance, not player research progress.

Use SI internally (kg, m, s, W, J, m/s); name units in fields and convert only for display. Dollar accounting is separate. Initial location inventories use exact whole-kg bigint balances. Extend the same location ledger with a precise representation for fractional processing before implementing runtime transactions: a small cargo transfer into a planetary stockpile must not round away. Continuous processes may accumulate fractional progress while discrete output counts remain integers.

## Simulation

Use a pure `advance(state, duration)` with daily production/dispatch accounting and explicit arrival/completion boundaries. UI frames interpolate presentation only. Advance accelerated intervals in bounded chunks. Provide speedup buttons; their presets remain tuning parameters. Advance only while the Mass Payoff route is active and the page is visible. Pause on route exit or page hide, and rebase the clock on return. Loading a save never advances elapsed simulation time from a wall-clock timestamp.

Candidate daily order: receive due shipments and completions; update retirement and available equipment; replenish markets; determine local budgets; allocate production; dispatch valid shipments; settle revenue/work; evaluate endings. Fix this order in tests. Newly built equipment should not recursively manufacture unlimited additional equipment in the same batch. Events within a day need deterministic timestamps, and crossing the 42 threshold should record its actual modeled time rather than the next render time.

Scheduler: descending priority with shared allocation among equally prioritized processes. Proposed detail: allocate proportionally to requested rates within each tier, honoring input/equipment limits and redistributing unused capacity. Atomic minimum batches for discrete machinery; fractional rates only for explicitly continuous processes. Reserve inputs exactly once, account for operating power over time, and release equipment when the batch completes. MVP has no cancellation action; pausing preserves committed work. Accumulate work and reservations only for actual processing batches; stop when local feed or capacity is exhausted. No maintain-stock targets or procurement-policy state. Shared rates must not produce fractional discrete outputs.

## Accounting invariants

- No negative stock, cash spending beyond available credit policy, double-assigned spacecraft, or fractional discrete units.
- Ordinary recipes conserve every element including waste. EarthEconomy owns the sole unmodeled terrestrial material-source exception, covering purchases and customer supply. Its retirement conserves its capital composition. Propellant becomes explicitly accounted exhaust; transfers never erase mass.
- Power and cooling cannot be reused by multiple processes in one interval. Electrical supply alone does not authorize computation without heat rejection.
- Equipment in transit, damaged, or consumed cannot supply local capacity. Refurbishment and return legs consume time and resources.
- Route validation covers every leg, payload package acceleration, fuel tank limits, surface capabilities, refueling availability, and return obligations. Earth ascent needs its own stage model; an ideal vacuum delta-v equation alone is insufficient.
- Blueprint visibility does not imply affordability or environmental eligibility. Every inaccessible blueprint explains its blocker.
- Saves contain state, not DOM or derived budgets. Stop cancels timers/listeners; run restart must respect Gravity Games record ownership; no game-specific erase-all-records control.
- Future humans remain conserved across active/hibernating/transit states; manufactured minds are separate. Defer implementation but avoid item contracts that preclude this.

## Browser integration

The existing root uses `RunningGame.start/stop`, hash routing, and cookies for achievements. Inspection found no general simulation save system to reuse. Use game-specific versioned cookies, as requested, with guarded parsing, migration, storage-failure feedback, and integration with the Gravity Games restart/record lifecycle. Plan a compact aggregate save format and measure its encoded size before content expansion. If chunking is needed, use a bounded set of cookies and a versioned manifest so incomplete writes can be detected; validate round trips and cleanup when replacing a run save without erasing Gravity Games records. No localStorage fallback or offline catch-up. This is a new game-state adapter using the existing cookie approach.

## Mass payoff and endings

Use `T_payoff = M_system / mass_delivery_rate`, with explicit units and the source engineering model’s system/delivery boundaries. A zero delivery rate has no finite payoff. Research should reproduce existing designs’ payoff results before adapting their parameters.

Endgames are independent definitions with completion conditions and first-date records keyed by ID. Mars settlement is a likely early ending and 42 accumulates distributed scientific work; its completion never stops the simulation or automatically completes another ending.

Transport and Processors are separate main screens. Early gameplay emphasizes manual/automatic prepackaged transport rows with progress bars. Processors correspond to installed machines and normally run continuously. Satellites remain integer units with self-contained operational support; composition becomes inventory only through explicit dismantling/recovery. See [database.md](database.md) for orbital storage and delivery constraints.

## Physical-time and supply rules

Use averaged solar duty factors. Speedup changes wall-clock mapping only; construction, transport and ending dates remain physically grounded from January 1, 2027. Processors and automatic missions consume local stocks directly. Cash purchasing is an alternate acquisition path to recipe outputs, with explicit delivery location and finite Earth capacity.

An operation may use local contents then explicitly purchase an input shortfall from an available local offer. Validate receiving containment, cash and physical feasibility before atomic acquisition/dispatch; no recurring payment or free refill. Tank variants retain shell and a single contained material, with exact partial fills. A single aggregate StarBarge refurbishment operation restores the craft, initially through an Earth cash shortcut and eventually through local equipment, retaining displaced material as residue.

## Dedicated computing and prototype knowledge

Track AI revenue and the 42 Answer computation independently. Installed AI satellites cannot switch to the Answer computation; bare components do not generate operational output alongside the satellites containing them. The 42 accumulator has no role in equipment qualification.

For selected advanced families, add program/test definitions, physical test runs and nonphysical qualification records as described in [prototype-programs.md](prototype-programs.md). A construction recipe may check a predecessor test without consuming predecessor hardware. All test fuel, waste and damage remain in the material ledger. Permit final designs to have lower construction mass than their prototypes. Start with StarBarge already qualified; do not add a general research-tree subsystem.

## Excursions and contract settlement

An excursion builds the same dispatch request as a service, with one craft, source/destination and an exact selected manifest, but has no persistent service ID. Physical validation/reservation/launch must be shared; a temporary definition is discarded only after successful dispatch. Independent missions survive it.

Initial customer-supplied NASA packages exist once at Earth; contract provenance references that stock rather than duplicating it. Contract-tagged cargo participates in all payload limits and maintains identity across rideshares and intermediate transfers. A trusted physical capture/landing/base evaluator emits a receipt. Settlement atomically records the paid contract, transfers delivered customer cargo to its boundary ledger, and credits the fixed reward. No runtime actual-cost multiplier. Retried callbacks and repeated deliveries cannot pay twice. Player-owned infrastructure funded by a base grant remains inventory.

Each location owns one inventory. Whole-body data defines its initial quantities only, not a second runtime ledger. Processors debit concrete material forms and credit products in that same inventory. Pure-element selectors resolve to eligible physical forms before atomic reservation; exact-form inputs are allocated first, so no quantity satisfies two requirements. Every body can be fully depleted. Exact conservation spans location inventory, reserved/in-process quantities, shipments, waste and external/customer boundaries.

## Verification before implementation is complete

- Building a prototype without testing does not qualify its successor.
- A valid test consumes declared resources and operating time, respects local limits, and records its result once.
- Qualification alone never changes material inventory.
- Scrapping a tested unit recovers only its physical contents; it neither deletes knowledge nor creates a second qualification reward.
- A smaller/cheaper final design is permitted without allowing the player to skip required tests.
- 42 computation and AI revenue cannot qualify an unrelated prototype.
- Existing StarBarge operations do not acquire a retroactive test-program requirement.

## Functional requirements and working-life cohorts

The definitions and execution rules are in [recipe-functions.md](recipe-functions.md). Consume exact material forms or pure-element matches; allocate in-use physical items once to satisfy exact dependencies and additive function rates. Rates must have the registered function unit. Inputs and providers share one reservation boundary, so a robot cannot be both consumed and in-use unless two units exist. Providers must be local and operational throughout progress, not merely present at dispatch. Future fueled providers need explicit operating recipes; batteries cannot supply power without charge accounting.

Working-life cohorts group identical items by remaining active-use seconds. Split only the quantities assigned to work; merge equivalent cohorts. Stop integration at wear boundaries and transform expired units into mass-identical broken items before reallocating. Robot repair consumes broken hardware and replacement material, uses a repair factory and construction capacity, retains waste, and initializes the repaired output lifetime. Nominal recipe durations do not shrink automatically with surplus allocated capacity.

## People, support flows and Earth boundaries

Items can have `supportRecipe` and conserved `populationGroup`. A support recipe's `subjectItem` persists; it is neither a consumed input nor an exclusive in-use worker. The scheduler assigns each subject's support once per interval, following its location or transit manifest. Human transformations must conserve each preference group; ordinary manufacturing cannot output additional humans. Hibernation support and reanimation are separate recipes with explicit chambers and durations.

Function quantities distinguish flows from occupied capacity. Recipe `emits` publishes functions only during validated operation. Consumers reserve published supply budgets; function quantities cannot be stored as material inventory or emitted in a burst at completion. Habitat volume claims require both capacity and grade checks. Delivered communications require routed capacity; service complexes provide locally fulfilled civons with service robots and diverse consumed inputs.

Earth surface has one inventory, no mineable minerals, an initial landfill stock and one unique EarthEconomy Item. That Item supplies legacy resident support and bounded bootstrap goods through the exceptional terrestrial source boundary. Replacement displaces its corresponding outputs. Ordinary industry conserves mass. The finite `earth-atmosphere` accounting location is inaccessible to trips; validated scoop operations debit it atomically and credit captured gas at scoop-orbit. All other harvesting paths must be explicit.

Money is a global scalar. Money Retired needs a validated delivered-supply graph with independent feed/repair/replacement/transport capacity; this check is not implemented by merely comparing a few inventory totals. Consume EarthEconomy once into composition-preserving scrap, record the ending and remove cash and its UI counter without stopping physical simulation.

## Atmosphere and waste accounting

Initialize one atmospheric gas inventory for every planet. Non-Earth atmospheric quantities are part of, not additional to, each full-body partition. Atmospheric accounts are non-travel sources; all transfers require explicit scoop operations. Earth still has no surface mineral initialization. No vertical terrain simulation or aerostat mission is required for MVP.

Service outputs contain `service-trash` with composition derived from the consumed ingredients. Apply outputs at the job's location. EarthEconomy emits separately calibrated landfill waste and gross CO2 through its exception. Do not also emit the replacement recipe's wet service waste for that same legacy activity. Retirement stops these outputs; realistic atmospheric trends additionally require signed sink/source exchanges. Plasma recipes consume a waste mixture and return named forms; never create abstract element inventory or allow human decomposition.

## Loading and colony admission

Transport services select payload Items and priorities, with launch-when-full or interval triggers. Keep cargo priorities separate from service scheduling priority. Reserve a resolved batch at dispatch; preserve whole units and customer/contract identity. A scheduled departure does not authorize an infeasible mission or imply accumulated catch-up flights. Exact fullness and missed-departure behavior remain proposed defaults in [questions](questions.md).

Stable-on-idle habitation is the requirement. The support requirement checks a theoretically closed, adequately sized support cycle before migration/reanimation, including starting machinery, replacement and waste processing. Do not implement a hunger/distress system. Block edits that invalidate support until replacement is ready. Cache protected quantities and capacity on the location; revalidate affected dependencies, not every tick.

The hidden ending catalog is internal. All player-facing ending lists and artwork selection must use completion-aware projections; never reveal its number before completion.

## Large counts and presentation projections

Use aggregate integer counts, job groups and work remainders from the beginning. Runtime cost scales with distinct state groups, never physical unit count. Coalesce timing cohorts conservatively; synchronized failures are one event and must not silently become a smooth rate. Compile support floors and downtime/input bounds according to [aggregate simulation](aggregate-simulation.md).

Composition charts are read-only mass projections. Ignore lists belong to per-location/view presentation state. Derive elemental mass from Item composition, preserve huge balances until final angle calculation, and keep all trace entries reachable in the legend. Item inspectors link the recipe graph and runtime activity; no placeholder schedules are fabricated.
