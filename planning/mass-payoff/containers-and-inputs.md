# Contained gases, exact excursions and purchased inputs

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


## Accepted transport distinctions

An excursion specifies **exact Items and quantities**: one NASA package, two robots, a chosen amount of material. The preview never silently substitutes cargo or adds filler. If it does not fit, or an Item is missing, explain the blocker and let the player change the manifest. A recurring schedule specifies **Item loading rules, priorities and optional per-departure caps**. Both resolve to a concrete manifest for the same physical journey compiler.

Initial NASA delivery packages are already available at Earth when play begins, one tagged package for each initial delivery contract. No payload manufacture, purchase or replenishment wait is required. Selecting a contract preselects its exact physical package in an excursion. Packages can ride together or with player cargo, and retain their contract identity through intermediate stops. The company supplies the transport, fuel, transfer/capture equipment and refurbishment. Base grants continue to require player-supplied operating infrastructure; they do not provide the base for free.

Seed each package once in Earth's actual inventory, with contract provenance referencing that same stock. Do not count a package again in the contract ledger. Existing initial capital accounting must exclude these separately seeded packages from EarthEconomy's capital. An unpaid mission does not create another free package merely because it is selected again; replacement of a lost package is a separate later contract-policy decision. Fixed reference costs/rewards need recalibration with the customer supplying the science package.

## Input purchases belong to the operation

A schedule may enable **Buy missing input if available** for selected required Items. For an Earth launch, those can be methane and liquid oxygen. This is an event-driven purchase for a concrete departure, not a recurring payment, subscription or extra launch-rate upgrade.

```ts
schedule.inputSources = {
  methane:       { useLocalFirst: true, buyMissingIfOffered: true },
  liquidOxygen:  { useLocalFirst: true, buyMissingIfOffered: true }
}
```

First resolve the journey and its physical input requirements. Use eligible unreserved local contents. Quote the shortfall from actual offers at that location, including the offered material form, quantity and price. Validate receiving tank capacity, cash, seller availability, the whole flight, and equipment before committing a launch-time purchase. Debit money and credit/debit the actual purchased material atomically with the departure. Re-evaluate if another operation takes the resources first. An idle or infeasible schedule spends nothing.

Purchases must not assume a supplier everywhere. Earth offers depend on EarthEconomy; space refueling needs real delivered or produced inventory unless an explicit local offer exists. Retirement removes the legacy supplier and global cash, so schedules become stock-only and wait if their independent supply is missing. Missing tanks are not silently purchased unless the operation explicitly includes that Item as an allowed acquisition.

For excursions, show the same shortfall quote beside the exact manifest; launching with the displayed purchase authorization performs it once. The old constant-free-refill proposal and its weekly capacity tuning are withdrawn in favor of operation-level acquisition. A starter stock remains a separate initial-condition choice, not an infinite refill.

More pads, craft, refurbishment throughput and actual available inputs increase launch rate. Do not add a launch-rate purchase detached from these Items. The purchase mechanism does not imply that Earth supply is unlimited; offer throughput remains a parameter to specify.

## Immutable tank Item types

Use **whole tank shells in several designs/sizes**. Each exact contents amount is part of an immutable Item type, never mutable state on a tank instance. An empty tank is an Item. A full or remainder tank is another discrete physical Item type whose composition includes both shell and contents. See the latest [automatic construction and fixed-design decision](construction-and-fixed-designs.md). It remains in the same location inventory. It is not a second location or a general nested inventory.

```ts
TankDesign {
  id
  shellMass: Mass
  shellComposition: ElementMasses
  internalVolume: Volume
  rating: { pressure, temperatureRange }
  supportedForms: ItemId[]
  capacityKg: Map<ItemId, Mass> // derived for each rated storage condition
}

TankItemType = ImmutableItemDefinition {
  design: TankDesignId
  contents: Empty | { item: ItemId, massPerTank: Mass }
}

Location.inventory: Map<ItemTypeId, CountOrMass>

mass(tank) = shellMass(tank.design) + tank.contents.mass
composition(tank) = shellElementMasses + contentsElementMasses
```

`capacityKg` and fill-state variants are derived data, not manually authored copies of every gas/size/fill combination. An Item definition for the contained gas still describes its physical form and composition. There is no independently spendable loose-gas credit for the same contained material.

There are three useful presentations: **empty**, **full**, and **remainder**. An operation consumes old filled Items and produces empty shells or new ad-hoc remainder types. Each Location has at most one remainder Item, quantity exactly one, per compatible tank design and species. Deliveries, purchases, completions and refunds normalize that pool into full tanks, empty shells and one remainder. A later withdrawal replaces its type again. Unreferenced derived definitions are cleaned up; saved keys reconstruct their immutable definitions.

Full/empty tanks aggregate by count, including enormous counts. There is no old-save migration requirement. There is no per-tank object loop. Bulk operations consume N full tanks arithmetically and adjust a boundary remainder. Redistribution within one compatible pool is deliberately free normalization: an explicit user-approved game abstraction. It preserves contents and shells and cannot mix species or designs. Changing design, capturing gas and filling selected transport shells remain actual powered operations.

The inventory displays the remainder Item's fill percentage, exact contents and shell design. Its composition and mass include shell and contents once. A material-content subtotal is a view, never another inventory.

## Filling, consumption and reuse

```ts
// 'full' means this design's capacity for this particular material/condition.
fillTank:
  consume emptyTank(design) + CO2(capacityForCO2)
  produce tank(design, CO2, capacityForCO2)
  use compressorOrProducer + power + declaredCooling

// Illustrative quantities, not a proposed tank rating.
withdraw30Kg:
  consume tank(design, CO2, 100 kg)
  deliverToProcess CO2(30 kg)
  return tank(design, CO2, 70 kg)

withdrawRemainder:
  consume tank(design, CO2, 70 kg)
  deliverToProcess CO2(70 kg)
  return emptyTank(design)
```

Withdrawal is part of the consuming operation. It does not leave free collectible gas beside the tanks. An ordinary process can keep declaring `requires CO2: 30 kg`; its material resolver draws the **contents** of compatible tanks, returns their shells/remainders, and accounts for consumed gas in the process's work-in-progress or products. It must not count the shell as CO2 or as an automatically available elemental ingredient. Recovering shell material requires deliberately emptying and recycling the tank.

For a Mars capture operation, debit CO2 from **Mars atmosphere**, consume an empty compatible tank at **Mars surface**, and produce the CO2-filled tank at Mars surface. Capture can replace a remainder Item with a fuller immutable type. Power, duration, compression and cooling belong to the capture operation. The naturally occurring gas never takes a detour into an uncontained surface inventory.

The scoop follows the same rule, with the empty tank at its operating orbit. Separate output tanks receive nitrogen, oxygen or other supported species. No mixed-gas cargo Item is needed. A selective capture process leaves uncaptured species in the source atmosphere; a coupled capture/separation process must account for every removed coproduct and provide its containment or an explicit return path. Missing output containment limits the process; it cannot erase unwanted gases.

Empty shells are fungible across the gases their design supports. Refilling a CO2 vessel with nitrogen requires it to be empty first. MVP transfers assume standardized compatible fittings and omit cleaning/purge detail. A tank rated for one phase/temperature is not automatically a universal cryogenic or hot-vapor vessel. Phase changes retain their physical mass and require compatible containment; the previous “uncooled liquid becomes unlimited loose local gas” proposal is withdrawn. Thermal loss/pressure behavior needs specification before implementation, rather than inventing a survival hazard.

## Location and transport rules

Natural atmosphere accounts contain uncontained species and need no tanks. Player-held gas at Earth surface, Mars surface, an asteroid or an orbit needs containment. Gravity alone does not make a stockpile of separated gas contained. Habitat atmosphere is internal to its whole habitat Item, just as spacecraft tanks are included in the craft's dry construction mass; neither creates a separately collectable mixed-air Item.

There are two distinct transport operations:

- **Carry a filled tank as cargo:** move the whole Item. Cargo mass includes its shell and contents. The destination receives that filled tank; no second destination tank is required merely to retain it.
- **Refuel from a local tank:** move material into the craft's already-accounted internal tanks. The storage shell stays at the origin, empty or partially filled. Do not add its shell to the craft or invent an additional internal tank shell.

Delivering fuel from a craft's internal tanks similarly requires a compatible receiving tank at the destination. A schedule may include empty-tank return as cargo; tank shells become part of the logistics chain. Exact excursions can select particular filled/partial tank variants. Schedule cargo selectors may match filled tanks by design/material and rank them, with the concrete variant and full cargo mass resolved at dispatch. That is distinct from the craft's own propulsion input.

Ordinary solids can still accumulate without a warehouse cap. Gas containment is a material-specific physical dependency, not a global inventory-size limit. No mixed-gas storage or generic bags-of-Items are needed for MVP.

## Small vessels through kilometer-scale tanks

Offer a small number of shell designs: transport vessels, industrial storage and megastructure reservoirs, including kilometer-scale designs. Each has its own construction mass, material composition, pressure/temperature rating, gas-specific capacity, construction duration and service requirements. Size is data, not a spatial simulation.

A vessel's volume is fixed; its stored mass depends on the species and state. The [NASA equation-of-state reference](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/equation-of-state/) explains the dependence on pressure, temperature and gas properties. Use appropriate density models for actual ratings, especially high-pressure or cryogenic storage. Do not assign every gas an identical kilogram capacity or extrapolate a small pressure vessel to a kilometer design at an unverified mass ratio.

The playable catalog implements these designs with provisional engineering values and self-describing remainder types. The strongest reason to retain partial fills is ordinary operation: arbitrary flight propellant quantities, continuous gas capture and human/industrial consumption must not require full-tank-sized batches.
