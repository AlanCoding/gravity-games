# Recipes, functions and in-use equipment

Use **Item** for anything inventory can hold: aluminum slag, a robot, a solar array or a broken robot. An item has a physical form and elemental composition. Some items also provide functions. A recipe can consume material, use particular items, and require functional capacity. These three requirements coexist but have different accounting rules.

A gas such as N2 is a mass-valued material form, including fractional kilograms. Natural atmospheres hold it directly. Player-held gas uses a contained Item variant with a discrete shell and exact contents. Process material requirements select the gas contents and return empty/partial shells; they never consume shell mass as gas. See [the containment model](containers-and-inputs.md). Elements are composition metadata and flexible-input matching labels, never another inventory. [Gas and disposal accounting](gases-and-disposal.md) covers atmospheric forms.

## Definitions

```text
Item {
    id: ItemId
    quantityUnit: kg | wholeUnits
    massPerUnit: kg
    composition: Map<Element, MassFraction>   // sums to 1
    supportRecipe: Optional<RecipeId>        // recurring needs of this item
    provides: List<FunctionProvider>         // may be empty
    wear: Optional<WearRule>
}

FunctionDefinition {
    id: FunctionId
    unit: fixed unit for this function
}

FUNCTIONS = {
    electricPower: W,
    heatRejection: W,
    construction: kgOfAssemblyWork / second,
    information: bit/second,
    services: civon/second,
    serviceWork: workerEquivalent,
    habitableVolume: m³
}

FunctionProvider {
    function: FunctionId
    quantityPerInventoryUnit: function.unit / item.quantityUnit
    environmentFactor: constant | averagedSolar
}

Recipe {
    consume: List<ExactItem | PureElement>
    use: List<UseItem | RequireFunction>   // may be empty
    duration: seconds
    produce: List<ExactItem>
    emitWhileOperating: List<FunctionQuantity>
    subject: Optional<ItemId>                // support recipient, not consumed or allocated as a worker
}

ExactItem      { item: ItemId, quantity: item.quantityUnit }
PureElement    { element: Element, mass: kg }
UseItem     { item: ItemId, quantity: item.quantityUnit }
RequireFunction { function: FunctionId, amount: function.unit }
```

An item ID and an element ID are different types. `PureElement(Al, 250 kg)` selects concrete pure forms to consume; it is not an item called Al. `RequireFunction(electricPower, 1 MW)` allocates capacity; it is not a mass ingredient and never appears in the elemental balance. Material outputs must always name actual items. Functions may be emitted while a process operates, but never become physical inventory. Information and services are flows; habitable volume is occupied capacity and does not accumulate.

Functions are named and dimensioned. Construction and electrical power are different functions even if a numerical value happens to match. The functions above are additive quantities, with a registry distinguishing flows from occupied capacity. Temperature, purity, acceleration tolerance and operating-environment compatibility are constraints, not additive functions: two cold ovens do not make a hot oven.

## Inventory examples

```text
aluminumSlag = Item {
    quantityUnit: kg
    composition: { Al: 100% }
    provides: []
}

solarArray = Item {
    quantityUnit: kg
    provides: [electricPower: 200 W/kg * averagedSolar(location)]
}

robot = Item {
    quantityUnit: wholeUnits
    massPerUnit: 500 kg
    provides: [construction: 100 kg/day per robot]
    wear: { afterActiveUse: 3650 days, becomes: brokenRobot }
}

brokenRobot = Item {
    quantityUnit: wholeUnits
    massPerUnit: 500 kg
    composition: sameAs(robot)
    provides: []
}
```

The example rates and wear life are provisional. Solar output uses the location's averaged sunlight and distance from the Sun. A different solar design or a future reactor can provide the same power function. A fueled reactor must actually consume fuel through its operating recipe; a battery needs a charged-energy state and discharge limits. Merely having a tank, battery or an unpowered reactor must not create free capacity.

Whole satellites and spacecraft do not expose internal solar panels as additional external providers unless their design explicitly exports power. Equipment and its internal components cannot both supply capacity.

## A construction recipe

```text
buildRobot = Recipe {
    consume: [
        PureElement(Al, 250 kg),
        ExactItem(steel, 150 kg),
        ExactItem(electronics, 75 kg),
        ExactItem(polymer, 25 kg)
    ]
    use: [
        UseItem(factory, 1),
        RequireFunction(construction, 500 kg/day),
        RequireFunction(electricPower, 41.667 kW),
        RequireFunction(heatRejection, 41.667 kW)
    ]
    duration: 1 day
    produce: [ExactItem(robot, 1)]
}
```

Five basic robots provide 500 kg/day of construction work. Other robot designs may satisfy that requirement with different counts. The recipe names no particular construction-robot model. It still needs a particular factory; specific dependencies need not become functions.

The builders remain physical inventory throughout the job, reserved against other assignments. On completion the original builders become available again, with their working-life clocks reduced, and one newly built robot enters inventory. Consumed material accounts for the new robot's full 500 kg. No builder's mass becomes part of that robot.

The duration and function rates describe one batch at its nominal throughput. For this MVP model a batch runs when all requirements are met; extra capacity supports additional batches rather than silently shortening its specified duration. Construction work is rate × active duration; energy is watts × active duration. All are charged for actual progress, including any provider's own operating costs.

## Repair is another recipe

```text
repairRobot = Recipe {
    consume: [
        ExactItem(brokenRobot, 1),
        ExactItem(electronics, 5 kg)
    ]
    use: [
        UseItem(robotRepairFactory, 1),
        RequireFunction(construction, 100 kg/day),
        RequireFunction(electricPower, 200 kW),
        RequireFunction(heatRejection, 200 kW)
    ]
    duration: 1 day
    produce: [
        ExactItem(robot, 1),
        ExactItem(robotRepairResidue, 5 kg)
    ]
}
```

This requires one basic working robot (or equivalent construction capacity) plus the repair factory. The broken robot cannot help repair itself because it provides no function. Replacement electronics remain mass-balanced: the residue has the same composition as the electronics supplied. Incoming mass is 505 kg; outgoing mass is 505 kg. The working helper and repair factory are in-use, not consumed.

Proposed repair rule: completion creates a working robot with a full new use-life. The amount of replacement material, repair work and restored life need engineering estimates. If every robot is broken and no equivalent builder is available, local repair stops until working equipment arrives. A cash shortcut can supply it where purchasing is supported.

## Allocation and execution

```text
planStart(recipe, location):
    available = location.inventory minus existing reservations
    choose concrete items for all in-use/function requirements
    reserve their quantities once
    choose consumed items from what remains
    validate elemental balance and all operating constraints
    atomically commit input reservations and provider allocations

advance(job, elapsed):
    stop at next completion, feed exhaustion or wear event
    progress only while every requirement is supplied
    consume actual operating fuel / energy
    reduce working life of active provider cohorts
    preserve progress if a dependency fails

finish(job):
    atomically replace committed inputs with recipe outputs
    release surviving in-use equipment
    initialize output equipment's wear life
```

This is one location inventory with reservation metadata, not separate natural, owned, excavated or workshop inventories. Inputs committed to unfinished construction remain accounted for at that location. Neither unfinished output nor reserved equipment may be transported or assigned elsewhere.

One physical allocation may satisfy an exact in-use-item requirement and provide functions to the same job. It is counted once. If it provides multiple functions simultaneously, those are a bundle from that allocation. Across jobs, the allocated quantity cannot be claimed twice. Mass-valued panels can be split by quantity; whole robots remain integer units. Capacities from different allocated items add together, and repeated requirements for the same function add together too.

Power and cooling are available continuously, not just checked at job start. If a supplier breaks or fuel runs out, reallocate or pause the dependent job. Already completed work remains. Paused jobs do not age robots merely because they reserved them; any continued physical activity needs its own accounted operation. A job at exactly the wear boundary may finish its completed output, but the worn helper becomes broken before further work is scheduled.

## Wear without simulating individual robots

```text
InventoryCohort {
    item: robot
    quantity: 1_000_000
    remainingActiveUse: 400 days
}

allocate 20 robots:
    split a 20-robot cohort from the aggregate

run them for 1 day:
    those 20 now have 399 days remaining
    the other 999_980 still have 400 days remaining

at zero remaining life:
    robot × 20 -> brokenRobot × 20
```

Cohorts are compressed metadata on inventory, not positions or individual agents. Equal item/lifetime cohorts merge. The visible inventory can still show a single total robot count, with available, busy and wear details on inspection. Wear is active simulated use, unaffected by time spent away from the game. The wear transition retains mass and composition and removes the broken equipment's functions.

Continue with [the recipe reference](recipe-reference.md) for numerical batches, or [minerals and processors](minerals-and-processors.md) for the material-form walkthrough.

## Living subjects and external exceptions

People and biomatter use the same Item definition with recurring support recipes. Support subjects persist and can have multiple simultaneous needs; they are not allocated workers. Their allocated habitat, information, services and supplies must follow their physical location, including transit. EarthEconomy is the unique composed Item with an exceptional unmodeled terrestrial source; its retirement preserves composition. The finite atmosphere has explicit transfer and emission rules. See [people-and-earth.md](people-and-earth.md).
