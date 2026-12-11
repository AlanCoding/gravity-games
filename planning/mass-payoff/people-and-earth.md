# People, habitats and replacing the Earth economy

## The person specification

People are discrete **Items**. Each has physical mass and composition, a support recipe and a conserved population group. Their needs recur wherever they are, including in transit. People cannot be created, destroyed, recycled into raw materials or relabeled into an easier preference group.

```text
Item person {
    quantityUnit: wholePersons
    massPerUnit: 70 kg                 // provisional population average
    conservedGroup: ordinaryHuman
    supportRecipe: supportPerson
}

supportPerson(per person, per day) {
    subject: person                   // persists; not an ingredient or in-use worker
    consume:
        food: 0.62 kg
        oxygenGas: 0.7719 kg
        liquidWater: 2.5 kg
    require:
        information: 1000 Mbit/s
        services: 1 civon/day
        habitat: 50 m³, at least standard quality
        power: 100 W
        cooling: 100 W
    return:
        CO2: 1.023 kg
        wastewater: 2.8348 kg
        biologicalResidue: 0.0341 kg
}
```

These figures are first-pass engineering inputs. The metabolism recipe is elementally balanced with the defined food composition, not a complete physiological model. NASA lists approximately 0.62 kg dry food and 0.84 kg oxygen per crew-day; the toy chemistry currently gives 0.7719 kg oxygen, a visible discrepancy to refine. [NASA life-support reference](https://ntrs.nasa.gov/api/citations/20210013975/downloads/Life%20Support%20Presentation%20to%20Space%20Portal%2004_21_2021%20V2.pdf).

The 1 Gbit/s information requirement is the chosen Google-Fiber-style gameplay benchmark, not a claim about current world-average connections or continuous traffic. Information is delivered capacity in bit/s, not a pile of megabits. A communications supplier must reach the recipient through a capacity-limited link; identical capacity cannot be sold to Earth and used elsewhere simultaneously. Operating internet satellites can displace the terrestrial supplier.

The support recipe belongs to the person, rather than reserving that person as a machine. It must follow the person into a shipment or another location. One subject gets one support allocation for an interval. People are conserved. Settlement is stable on idle; the support requirement uses a theoretically closed support cycle, including replacement equipment and waste recovery. There is no survival or unmet-needs penalty system. Transit must be supported as part of the same plan.

## Services: the civon

**One civon (cv)** is one fixed reference person-day basket of civil services: care, education, maintenance, hospitality, administration, personal assistance and similar activities. Food, breathable oxygen, water, habitation and information are accounted separately. This is a new design unit, not a dollar equivalent or an inventory item.

A civon measures delivered service work; it does not include the person's needs as recursive inputs. Providing one civon cannot require another civon from the same service loop. The baseline basket is fixed in the scenario, so its definition does not shrink as legacy industry disappears.

```text
provideCivilServices(per day) {
    consume:
        electronics: 20 kg
        medicalSupplies: 20 kg
        textiles: 20 kg
        precisionParts: 20 kg
        liquidWater: 1000 kg
        polymer: 10 kg
        steel: 10 kg
    use:
        civilServicesComplex: 1
    require:
        serviceWork: 10 worker-equivalents
        information: 10 Gbit/s
        power: 5 MW
        cooling: 5 MW
        supportedHabitatVolume: 1000 m³
    return:
        serviceTrash: 1100 kg
    deliverWhileOperating:
        services: 1000 civons/day
}
```

A service robot is an Item providing service-work capacity. It is in-use while operating, accumulates active-use wear, becomes a broken service robot, and can be repaired using a robot repair factory and working construction capacity. Construction robots and service robots have distinct functions; designs can eventually provide both.

The supplies have their own manufacturing recipes and material dependencies. This is where the economy's complexity lives: energy, communications, machinery, medicine, textiles, replacement parts and repairs. Consumed supplies become composition-defined service trash at the delivery location. Earth and space colonies retain it as ordinary inventory and can recover its elements through powered plasma-arc processing. The numbers and the initial breadth of the basket are provisional.

Complete civons are delivered locally: physical care and maintenance do not teleport from Mars. A complex on Earth can run on exported machinery, materials and remotely delivered information. Refining the basket into multiple sector-specific service functions later need not change the Item/recipe model.

## Habitats support people and biomatter

Habitable volume is occupied capacity in m³. It is not a production rate and does not accumulate with time. A habitat supplies that capacity only while its operating requirements are met. Plants, generalized biomatter and people share it.

| Occupant | Volume per unit | Minimum accommodation |
|---|---:|---|
| True believer | 20 m³/person | Minimal, including spartan Mars habitats |
| Ordinary person | 50 m³/person | Standard |
| Redneck hold-out | 500 m³/person | Space-palace quality |
| Generalized biomatter | 0.1 m³/kg | Minimal |

The sizes are provisional. Quality is an eligibility condition, not an additive score: a million minimal habitats cannot satisfy a palace requirement. A palace can hold biomatter instead of people, and mixed occupancy spends the same volume budget. The space occupied by factories and growing systems also competes for supported volume.

Exactly **one million true believers** accept the minimal accommodation, and exactly **one million rednecks** insist on palace quality. The remaining population uses the ordinary profile. These groups survive hibernation and transport unchanged. The current total of 8.2 billion is an explicit scenario placeholder for 2027, not a census claim. Earth's existing accommodation supports its residents until replacement or relocation; these acceptance rules determine new homes.

Before people relocate, both transit support and a suitable destination allocation must exist. Habitat capacity used for a forest cannot simultaneously be promised to an arriving colony.

## Food and biomatter

Food is a mass-valued Item with a defined elemental composition. The food bioreactor requires CO2 gas, nitrogen gas, water, phosphorus, sulfur, power and growing space. Its integrated process includes nitrogen fixation and nutrient preparation; this does not imply ordinary plants directly consume N2. ESA's MELiSSA work makes nitrogen conversion an explicit part of regenerative life support. [ESA nitrogen-cycle reference](https://www.esa.int/Enabling_Support/Space_Engineering_Technology/Melissa/Compartment_III_The_nitrifying_compartment).

```text
1650 kg CO2 + 540 kg water + 50 kg N2 + 4 kg P + 1 kg S
    -> 1000 kg food + 1245 kg oxygen
```

This provisional integrated recipe conserves each modeled element. Waste and nutrient recovery require their own processes; no source refills itself. Generalized biomatter is also an Item requiring supported habitat volume and a recurring support recipe. Its growth requires material inputs and a living seed, never just elapsed time. A palace full of trees is a valid allocation of expensive housing.

## Hibernation and reanimation

```text
hibernate {
    consume: person + medicalSupplies
    use: hibernationChamber
    require: serviceRobotCapacity + power + cooling
    duration: 1 hour                   // provisional
    produce: hibernatingPerson + medicalResidue
}

preserveHibernatingPerson {
    subject: hibernatingPerson
    supportingItem: hibernationChamber
    require: 100 W power + 100 W cooling
    information: none
    civons: none
}

reanimate {
    consume: hibernatingPerson + medicalSupplies
    use: reanimationChamber
    require: serviceRobotCapacity + power + cooling
    duration: 1 hour                   // provisional
    produce: person + medicalResidue
}
```

Each population group has its corresponding hibernating form. Both transformations preserve exactly one person and all physical mass. Medical inputs become retained waste. Reanimation needs its own chamber; it can arrive on a separate ship before wake-up. An occupied hibernation chamber remains allocated for preservation, travels with the sleeper when necessary, and cannot process another person simultaneously.

Before reanimation, reserve the awake person's supplies and suitable habitat. The source chamber remains supporting equipment until the reanimation process safely takes over. Clinical requirements and practical reversible human hibernation remain speculative; these are game-design placeholders, not claims of present capability.

## Earth's explicit exceptions

There is **one Earth surface location**. Launch operations, tanks, residents and terrestrial service complexes are all at Earth; a launch-site label never creates a separate Starbase inventory. Earth has no mineable mineral stock.

**EarthEconomy is one unique Item** in that same inventory, with a mass, elemental composition and special operating rules. It supplies residents with food, water, oxygen, information, civil services and existing accommodation. Cash-purchase goods, bootstrap propellant and commercial customer payloads also originate through this Item's defined supply rules. Its exceptional inputs come from the unmodeled terrestrial environment; they do not create player-mineable Earth minerals.

Existing landfill trash is another Item already in the Earth inventory. Legacy operation adds waste at a calibrated rate and emits CO2 into Earth's atmospheric account. Existing waste is outside EarthEconomy's capital mass, so retirement cannot release it a second time. Ordinary replacement service recipes retain their own consumed inputs as local trash. See [Earth quantities](earth-baseline.md) for sources and explicitly provisional estimates.

```text
Earth.inventory = { EarthEconomy: 1, people: population, landfillTrash: mass, ... }

onDeliveredReplacement(channel, amount):
    stop the corresponding EarthEconomy output

onCompleteIndependentReplacement:
    transform EarthEconomy into composition-preserving rubble, slag and residue
    stop all its remaining exceptional outputs
    retire global money and remove its counter
```

Unused resident support does not become exportable manufacturing feedstock. Actual purchases and tank supply have their own limits. Replacement must support residents and its own continuing operation; a stockpile or an installed nameplate is not enough. Stable support takes precedence over inventing shortage gameplay. Edits that break occupied support are blocked using cached location requirements; replacement must be ready first. See [aggregate simulation](aggregate-simulation.md).

### Planetary atmospheres are finite

All eight planets have atmospheric accounting locations, including Mercury's tenuous exosphere. They hold finite gas inventories using representative scoop-layer composition proxies. Aerostat missions are post-MVP. Planetary atmosphere masses are part of their total body budgets, never additional mass; giant-planet envelope allocations are explicit scenario estimates. See [atmospheric inventories](atmospheres.md).

### Earth's atmosphere

**Earth's atmosphere** is a separate, non-travel accounting location. It contains named gas inventories. Craft cannot fly to it, land there, build a surface mine there or use it as a freight stop. A scoop operating in its own orbital location is the explicit exception that can debit this account.

```text
scoopCapture(gas, mass):
    require installed operating scoop and throughput allowance
    require EarthAtmosphere.inventory[gas] >= mass
    atomically:
        EarthAtmosphere.inventory[gas] -= mass
        scoopLocation.inventory[capturedForm(gas)] += mass
```

The initial mean atmosphere mass is **5.148 × 10¹⁸ kg**, partitioned into nitrogen, oxygen, argon, CO2 and water vapor. Small trace species are folded into this approximate composition; the full mass is accounted for. The mass and mean water loading come from [Trenberth and Smith's atmospheric-mass study](https://staff.cgd.ucar.edu/trenbert/trenberth.papers/massERA40JC.pdf); dry-air composition is guided by the [NASA Earth fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html).

There is no automatic refill. Harvesting is a transfer of already counted mass, not an external inflow. Depleted gas cannot be harvested. Density-dependent scoop performance needs further engineering; the existing quoted throughput is an upper bound, not permission to extract absent gas. EarthEconomy emissions credit this same gas account through its explicit exception; normal transfers debit a source. Atmospheric sinks and oxygen consumption need calibrated exchange entries before interpreting the result as a realistic concentration trend. Complete atmosphere removal is incompatible with relying on natural Earth support; the support model must prevent promising both at once, without adding a survival minigame.

## Money Retired

**Money Retired** replaces the tentative global-government takeover objective. It is an independent ending, compatible with continued play and with people still living on Earth.

```text
GlobalState {
    money: { cash: USD, status: active | retired }
    // money has no location, mass, inventory item or shipping manifest
}

qualify MoneyRetired when:
    all conserved residents have their required support
    supplies and functions are actually delivered where required
    all displaced legacy economic flows have stopped
    replacement production covers its own inputs, repairs and replacements
    transport and communications are included in that dependency closure
    no cash shortcut or legacy producer is needed by the replacement system
```

This is a physical supply-and-demand condition, not a dollar threshold, market capitalization, political acquisition or arbitrary “maintain X for N years” timer. A stockpile alone does not demonstrate replacement productive capacity. Earth industry supplied by space exports counts; residents do not have to leave Earth. Hibernation cannot lower the target: sleepers retain provisioned wake-up support reservations for this ending.

After qualification, transform the unique EarthEconomy Item into its exact composed scrap outputs, record the ending, stop its exceptional production, and remove the money counter, monetary pricing and cash shortcuts. Items, industrial recipes, household demands, service functions and transport continue. The practical consequence of deploying replacements is that the old economy—including terrestrial information suppliers—ceases to be needed.

## Gas supplies and containment

Human/biomatter needs still specify gas masses. The operation draws those contents from compatible tanks or an explicitly integrated habitat life-support system; it does not consume the tank shell. Habitats remain whole equipment with internal atmosphere included in their construction mass. No player-held mixed-air commodity is required. See [contained gases](containers-and-inputs.md).
