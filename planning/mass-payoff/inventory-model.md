# Inventory as the game model

Mass Payoff is about equipment making equipment from finite mass. Inventory carries the complexity: minerals, slag, factories, people, habitats and the existing Earth economy are all Items. Cash helps acquire the first equipment; it eventually disappears. The calendar begins in 2027.

## The primitives

```text
Location.inventory: Map<ItemId | ItemVariantKey, Quantity>
Location.naturalItems: ItemId[]  // occurrence annotation only
Location.vacuum: boolean

Item {
    quantityUnit: kg | wholeUnits
    massPerUnit: kg
    composition: Map<Element, Fraction>
    provides: FunctionCapacity[]
    operatingEnvironment?: vacuum  // restricts operation, not inventory ownership
    supportRecipe?: RecipeId
    wear?: { activeUse, brokenForm }
    specialRule?: EarthEconomy | ConservedHuman | CustomerPayload
}

Recipe {
    consume: (ExactItem | PureElementForm)[]
    use: (ExactItem | FunctionRequirement)[]
    duration: seconds
    produce: ExactItem[]
    emitWhileOperating: FunctionRate[]
}
```

`consume` changes material identity. `use` occupies existing equipment or capacity while work happens. A construction robot stays in the same location inventory while busy and becomes available afterward. This is the earlier construction-time rule, with no equipment loans, separate ownership ledger or extra inventory. Repair transforms a broken robot and replacement parts into a working robot and residue, using a repair factory and working construction capacity.

Functions are capacity supplied by Items or their operating recipes: power, cooling, construction, information, services and habitat volume. They are not material stocks. Requirements can name exact Items, accept pure forms of an element, or accept providers of a function. Different assembly-site construction robots can substitute through construction capacity; aluminum slag and graphite remain physical forms. Spacecraft themselves use fixed component formulas, including empty tanks and integrated power. They do not accept swappable MW providers. See [the latest fixed-design decision](construction-and-fixed-designs.md).

Eros starts with a vast mineral inventory. A processor consumes it directly. There is no extraction step into a second inventory. Earth has one surface inventory too, but no natural mineral endowment available to the player. Its atmosphere is a separate finite, non-travel gas account accessible to scoops.

**Natural here** describes the Item's occurrence at the selected location. It never classifies the Item globally, changes its recipes, or distinguishes mined stock from deliveries. Consumption and reuse are roles in a recipe, not inherent Item categories. “Available inventory” in build trees simply means stock already present in that example.

Vacuum is a separate location condition. An explicit vacuum-only equipment type, such as the chamberless photovoltaic fabricator, can be built and transported anywhere but operated only where `Location.vacuum` is true. The same generic operating check applies everywhere. Its solar-array output is the ordinary Item and is usable at either kind of location; see [the implemented formulas and assumptions](construction-and-fixed-designs.md#vacuum-is-a-location-condition).

## Transport moves batches of inventory

A service is an instruction, not an Item or an owner of Items. It selects craft, itinerary, cargo rules and a launch condition. Creation and deletion leave all physical inventory intact. Each launched mission retains its actual manifest independently. Launched flights retain their committed lifecycle. Production batches support whole cancellation with input refunds; this does not alter LocationItem automation. See the consolidated process model.

```text
Service {
    route: Earth -> LEO -> Earth
    craft: StarBarge
    mode: manual | automatic
    launch: whenFull | every(1 day)
    payload: [
        { item: commercialSatellite, priority: 100 },
        { item: internetSatellite, priority: 10 }
    ]
    schedulingPriority: 0
}

previewLoad(service):
    derive cargo capacity from the actual mission and propellant budget
    visit selected Items in descending payload priority
    load available whole units that fit, up to any configured per-flight cap
    fill remaining capacity from lower-priority selected Items
    return a preview; do not move inventory yet

launch(service):
    validate trigger, actual manifest and full itinerary
    atomically allocate craft, payload and propellant
    create independent physical mission
```

For example, with a validated 100-tonne allowance, three 20-tonne commercial satellites load first and forty 1-tonne internet satellites fill the remainder. If more commercial satellites are available, they can occupy the whole flight. If the player's satellite factory outpaces launch, its output waits at Earth as inventory.

Commercial satellites start at roughly ten available units and replenish slowly from EarthEconomy. Payment follows actual delivery; a unique delivery receipt prevents the same satellite earning twice. The count, refill rate, mass and price are tuning inputs. Their special customer identity prevents manufacturing a fake customer payload for free money. Refill admits whole Items only and stops at the local cap; no unlimited backlog builds while full.

Service scheduling priority determines which service gets shared craft/fuel. Payload priority determines what goes aboard that flight. These are separate ordering decisions over the same inventory. An Excursion uses the same dispatch machinery with a single chosen craft, exact selected cargo and no persistent service row. NASA payloads for initial delivery contracts are already in Earth inventory with contract provenance; selecting a contract does not create another package.

## EarthEconomy is an Item

```text
Earth.inventory = {
    EarthEconomy: 1,
    people: original population,
    landfillTrash: estimated existing retained waste,
    commercialSatellites: 10,
    launch equipment and company stocks: ...
}

EarthEconomy {
    quantity: exactly 1
    composition: material composition of the represented industrial capital
    outputs: resident support, cash-purchase goods, customer payloads,
             terrestrial waste and emissions
    specialRule: inputs may come from the unmodeled terrestrial environment
    cannot: be bought, copied, moved, ordinarily scrapped or plasma-arced
}
```

This is the one exception to tracked material sources. Its normal operation draws from an unmodeled Earth, rather than revealing a player-mineable crust. Record the exceptional inflows under this Item. Cash purchases, including enabled operation-input shortfalls, and customer replenishment belong to it; they are not additional perpetual sources. Support output stops as the corresponding delivered replacement takes over. No displacement slider is needed.

Resident support, industrial capital and accumulated landfill waste are different quantities. People are not part of EarthEconomy's mass. Existing landfill is already outside it. Its elemental composition describes capital that will become scrap, not everything it has ever consumed. Legacy annual waste and gross CO2 require their own measured-rate baselines and clearly bounded approximations.

```text
when replacement production supports all residents and itself:
    consume EarthEconomy × 1
    produce its exact elemental contents as rubble, metal slag and residue
    stop all remaining EarthEconomy outputs
    retire global money and remove its UI counter
    continue production, transportation and play
```

Retirement is a material transformation with a qualification condition. It does not destroy people, their newly supplied homes, or the replacement infrastructure. It does not release scrap before replacement is complete. The old economy's exceptional sources stop; the replacement economy obeys conservation, including its own trash.

## Stable colonies

People have support recipes and cannot be created or destroyed. The game is stable on idle, not a survival game. Earth's existing economy supports its residents while replacement is built.

Admit people when the configured production system has a theoretically closed support cycle, with sufficient throughput. Include food, gases, water, services, habitat operation, information, trash processing, repair and equipment replacement. Solar panels must operate; their eventual replacement must have material and construction paths. Hibernation still needs its supporting equipment and an eventual reanimation plan.

A full store is not a closed cycle. A cycle also needs a working starting set: one broken robot plus a repair recipe cannot bootstrap a working robot. Recurring transport, if needed, must supply the declared rates and propellant. Finite sources remain finite; ordinary operation should be stable, while consuming an entire body's resources is a genuine long-term limit. The closure checks are defined in [self-sufficient support](closed-support.md), with worked local rate examples for Earth and Mars. Batch scheduling and later configuration edits require the same physical allocations; no survival penalty system is introduced.

## The hidden computation ending

Build large numbers of costly, fixed-purpose computer satellites, provision their operation, and accumulate their useful computation. This uses the same material, construction and function model. It does not require a research tree or a separate scientific-work economy. “Inter-dimensional computer” is a tentative hardware name; its physics and workload are fictional content parameters, while manufacturing and support remain mass-accounted.

The Answer is a completion reveal. Do not show the number, an ending title containing it, spoiler art or revealing descriptions in the initial interface, locked-ending list or asset placeholders. Commercial AI satellites remain a different Item/purpose. The existence of this ending does not prescribe a first destination or make Mars the required first ending.

Continue with [the service designer](gameplay-and-ux.md), [Earth quantities](earth-baseline.md), or [the remaining questions](questions.md).

## Contained Items

Player-held gas is a discrete immutable Item type: tank design plus one material and exact fill. Empty, full and ad-hoc remainder types share the reusable shell; consuming contents replaces the Item type and unused derived definitions can be cleaned up. Count shell and contents once; no nested location or independently spendable duplicate gas stock. Natural atmospheric accounts need no tanks. Exact gas requirements resolve against contents and return shell/remainder variants. See [containers and input acquisition](containers-and-inputs.md).
