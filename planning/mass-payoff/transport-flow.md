# Item-first transport and specific MVP proposals

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


The proposals below put the craft and its actual location first. A transport schedule is an instruction associated with available transport equipment; it owns no inventory. The same journey planner serves a one-time excursion and a repeating service.

## Default location view: Items with actions

Open a location on **Activities**, showing locally owned Items with intrinsic actions. Keep **All inventory** and **Composition** one click away. The global view groups these same rows by actual location; it is not a fleet detached from its inventory.

Examples: a transport craft can make a journey; a factory can construct Items; a refinery can process material. Solar panels can supply functions without needing a player-run action. Gases, minerals and slag remain ordinary inspectable inventory, selectable as inputs or cargo. Merely being inspectable, recyclable or transportable does not qualify an Item for Activities. A passive Item's supported functions still appear in its inspector.

Keep busy and blocked equipment visible. An action row can show “3 here: 1 available, 2 assigned,” the associated instructions, current phase and blocker. Flights underway appear under their schedule/flight section with origin and destination; they are not falsely credited to either location. Selecting a scheduled craft opens its existing schedule first, with a separate option to use available capacity for a new excursion. Huge identical fleets use counts/cohorts, not one card or ID per vehicle.

Transport and Processors remain global navigation screens for finding and managing instructions. Their New action begins by selecting an eligible location and actual equipment, reusing the local Item flow.

```ts
ItemDefinition.actions = [
  TransportAction { vehicleDesign },
  ProcessAction { processIds }
] // many Items have neither; function providers need not have an action

LocationActivityRow = {
  item, location, presentCount, availableCount, assignedCount,
  instructionSummaries, blockers
}
```

Action capability and current availability are separate. A blocked refinery still has an action; a missing refinery cannot be conjured by adding its instruction. Saving a draft moves nothing. Starting a new instruction from an Item requires that equipment at the chosen origin; existing schedules may subsequently wait for their assigned fleet to return.

## One journey editor

1. **Choose the craft at its origin.** The origin is prefilled and the available quantity is visible. Select one craft for an excursion. A repeat schedule may later set a concurrent-fleet limit, without creating or duplicating vehicles.
2. **Choose destination or a preset.** The preset supplies a stop list and suggested cargo/refueling instructions. The planner supplies actual departure, transfer, capture, landing and return operations where required. An unvalidated route is shown as not yet supported, not merely as missing fuel.
3. **Choose cargo.** An excursion selects exact Items and quantities, with no automatic filler or silent substitutions. A schedule selects Item loading rules, priorities and optional per-departure caps, including currently absent Items that factories will produce. Both resolve a concrete manifest for the same physical preview. NASA delivery packages start at Earth and can be preselected directly from a contract.
4. **Review the journey.** Show loadable cargo, unfilled cargo, separate fuel/oxidizer quantities, tank headroom, source of fuel at each stop, elapsed time, destination state and the exact blocker. Changes to cargo immediately recalculate fuel and capacity. “Earth → lunar surface” must not hide free staging/refueling inside its label.
5. **Choose how to run it.** **Launch excursion** commits one journey now and creates no persistent schedule. **Create schedule** retains the instructions, with manual / when-full / interval operation. An infeasible immediate launch is disabled with a reason; a physically valid schedule can wait for stock or a launch window.

Excursions end at their stated destination. Returning is an explicit itinerary leg. Repeating an Earth → LEO → Earth cycle brings the craft back; repeating a one-way Earth → LEO instruction waits for another craft at Earth. It never teleports the completed craft back. Stops can have their own loading/unloading rules, so a shuttle can deliver machinery and return with material.

Deleting a schedule leaves committed missions intact and releases only future claims. Editing changes future dispatches. No cancellation button is required. The global schedule page is an overview and editor for these same instructions.

## Fixed dry spacecraft

Spacecraft are fixed Item types with explicit component bills, including empty species-specific tanks. Local MW cannot substitute for their onboard systems. Fuel belongs only to the journey: inventory spacecraft are always dry. Custom power/tank/engine configurations would require new complete spacecraft types, not swappable function inputs. See [the current construction decision](construction-and-fixed-designs.md).

The flight map shows clickable ships driven by the simulation clock, with cargo, destination, progress and receipt inspection. The displayed motion is schematic elapsed leg progress, including driver charging and return/recovery; it is not a physical orbital track.

## Payload and propellant are one calculation

Implemented fuel policy: **load the amount required for the committed journey to its next explicit refueling stop**, including arrival/capture and any carried return/reserve propellant. Use actual local propellant Items, debit fuel and oxidizer separately, and track remaining onboard contents. The preview can expose an optional arrival reserve; default extra reserve is zero beyond the reserve already included in the route model. No automatic “fill all tanks” rule.

The craft has distinct constraints: dry mass, cargo allowance, maximum loaded mass where applicable, and capacities for each propellant species. Larger tanks alone do not solve launch thrust, landing, structural or cargo-envelope limits. Propellant carried as a delivered commodity counts as cargo; it cannot simultaneously be credited to the propulsion tanks.

For a single ideal impulsive burn:

```text
ve = Isp × g0
propellantBurned = massAfterBurn × (exp(deltaV / ve) - 1)
```

`massAfterBurn` includes the craft, cargo and propellant that must remain for later burns. Solve connected burns backwards between refueling stops; account for unloading, dropped stages and changes in vehicle mass. The [NASA ideal rocket equation](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/ideal-rocket-equation/) supplies this relationship, not a complete launch or low-thrust trajectory model. Those require their own validated performance model.

Use two interchangeable leg-planning interfaces:

- **Validated launch envelope:** a staged Earth-launch preset has fixed/provisional propellant quantities and a hard cargo ceiling for a specified destination state. Within its envelope, a less-full flight may consume the same propellant. The envelope must include the relevant booster/ship recovery assumptions. It is not a universal model for the craft everywhere.
- **Variable-load maneuver model:** cargo determines the propellant requirement; separate tank and performance limits determine how much cargo fits. Chemical transfers can use appropriate burn models. Electric tugs additionally need a qualified fixed onboard-power profile, burn duration and a low-thrust trajectory; local power equipment cannot change the craft type.

At a safe intermediate stop the craft may wait for local refueling. Never depart on a segment without the fuel for that segment's complete arrival/capture. Preview whether the planned cycle relies on future destination production. A waiting craft remains at that location. Colony-critical routes need additional support certification before they can be relied upon for human support.

```ts
compileJourney(plan, actualInventory, availableEquipment) => {
  legs,
  cargoActuallyLoaded,
  propellantLoadedByItem,
  fuelRemainingAtStops,
  equipmentOccupancy,
  duration,
  blockers,
  conservedTransfersAndExhaust
}

// Same compiler and atomic commitment for both modes.
launchExcursion(plan) = commit(compileJourney(plan, world))
dispatchSchedule(schedule) = commit(compileJourney(schedule.plan, world))
```

The compiler finds a route-feasible cargo allowance. Scheduled loading resolves priority rules; an excursion validates the exact selected manifest without shrinking or substituting it. Whole Items stay whole. Missing fuel does not silently reduce a when-full load into an almost-empty launch; report “waiting for propellant.” Interval departures and a manually triggered schedule may use a smaller feasible manifest and show it before commitment. An exact excursion either fits or asks the player to revise the manifest. Concurrent schedules must recheck availability atomically so the same craft, cargo or fuel is never assigned twice.

## Proposed schedule defaults

- **When full:** absence of stock is not fullness. Wait when another selected Item could fit but is merely unavailable. Dispatch when the planned load is complete: capacity prevents any additional permitted Item from fitting, or every explicit finite per-flight cap is satisfied. Show “capacity reached” versus “manifest complete.” Empty flights never qualify. Fractional materials fill to the ledger's representable mass limit.
- **Priority:** load available higher-priority cargo first, then lower-priority cargo. A missing high-priority Item does not reserve empty space by default. Equal priorities use displayed order. These are payload rules; schedule priority arbitrates shared equipment/fuel separately.
- **Interval:** when due, dispatch one feasible nonempty load. If blocked, retain one pending departure, not a growing queue. After dispatch, resume at the next future cadence slot. Physical availability and the concurrent-fleet limit still apply.
- **Fleet limit:** maximum simultaneous craft committed to this schedule, not the number of craft multiplied into each departure. The default departure is one craft; identical simultaneous departures may be grouped internally without changing their manifests.
- **Waiting explanation:** show a concrete cause such as “no craft here,” “18 t LOX short,” “waiting for selected payload,” “destination capture unavailable,” or “next launch window.”

## Concrete proposals for the other specification gaps

| Gap | Proposed MVP definition | Evidence required before treating it as complete |
|---|---|---|
| Whole-craft refurbishment | At the required duty limit, the craft is unavailable for flight. One operation occupies one craft plus a refurbishment bay and working construction capacity. Replacement material enters; equal displaced material leaves as composed refurbishment residue; craft mass is retained. Cash can shortcut the same operation on Earth. No tile/subsystem controls. | One full launch/return/refurbish cycle with all material, time and fleet occupancy accounted; reconcile current turnaround values. |
| Earth propellant supply | Use local stocks first; an operation may explicitly buy missing input Items from an available local offer. No recurring payment or free refill. Quote actual inputs per departure, verify receiving containment and commit only when feasible. | Tank BOM/capacity, species/phase-specific offers and delivery throughput; launch cadence follows physical fleet/pad/refurbishment/supply constraints. |
| General storage | Uncapped ordinary solid inventory; player-held gases require compatible tanks. Empty, full and partially filled tank variants include shell and contents in one Item. Natural atmospheric accounts need no tanks. See [containers](containers-and-inputs.md). | Shell mass, species/phase-specific capacity, containment-aware processes and cooling. Phase changes cannot create unlimited loose gas or erase matter. |
| Whole computer satellites | One commercial AI satellite Item and one dedicated Question satellite Item. Each has a fixed construction BOM including computing core, arrays and heat rejection, fixed useful output, defined environmental envelope, and whole-unit wear/recovery. Internal components cannot supply local functions a second time. | Pick one reference orbit/illumination, size internal power/heat, then specify complete unit mass and useful output. Early units may be solar-only; nuclear variants can be separate later designs. |
| Processor rates | The operating process owns its physical batch, duration and host occupancy. Generic advertised kg/day is derived from a named reference feed, not a competing rate multiplier. Exact hosts plus flexible function requirements still govern operation. | Calibrate anorthite → Al/O, water/CO2 → propellants, electronics and robot construction first; include all coproducts and energy. Remove or give a real role to the currently unassigned separator. |
| Self-expansion and support | First prove an uncrewed seed that makes additional working construction/manufacturing capacity while accounting for imported bottlenecks. Separately prove the full human-support installation on Earth, then at Mars. Include reserves, startup inventory, waste treatment and equipment replacement. | Grouped simulation over startup and at least one full modeled replacement cycle; no unexplained material credit or progressive support deficit. Report replication time and external feed requirements, not just positive daily averages. |

These proposals define work to finish; they do not assert engineering validation or introduce new achievements. Nitrogen, carbon, electronics and other supply constraints remain reasons to expand through real inventory dependencies.
