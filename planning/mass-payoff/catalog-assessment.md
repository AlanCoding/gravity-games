# Catalog assessment and specification work

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


**The catalog is broad enough to guide implementation, but its engineering numbers are not yet a full specification.** Start with [the equipment audit](equipment-audit.md): it has one row for each working machine, its construction and operating coverage, and the specific missing work. Follow a process into [the detailed material reference](recipe-reference.md). The [complete process audit](process-audit.md) lists every operation and its physical hosts.

## What exists

The generated [audit snapshot](catalog-audit.json) counts **241 Items**, including **43 working/state equipment entries and 42 broken counterparts**; **272 processes** comprise **42 construction processes, 166 recovery processes and 64 other processes**. There are **39 locations**, **4 craft profiles** and **45 cash offers**. Every catalog entry has art.

Those counts should not become a completion percentage. Many recovery rules are generated from composition, and every process still carries assumption-level evidence. All catalog reference and mass-balance checks pass, but they establish internal accounting consistency, not chemical feasibility or credible power, throughput and flight performance. Executed runtime lifecycle references now cover Starhauler refurbishment and 20-year Earth/Mars support replacement; the broader real-world engineering acceptance conditions below are still not established.

The wider design shelf adds **46 original concepts** with art, purpose, scope and explicit missing fields. Eight are within MVP scope, including the three beginner concepts: separate methane/LOX tanks and a whole-craft refurbishment bay. The other MVP concepts are the orbital catcher, accelerated cargo capsule, complete commercial AI and dedicated computation satellites, and a fission power module. These remain proposals, not stock with invented “finished” engineering values. Fission is useful for eventual independence from sunlight; it need not block the first solar-powered lunar/Mars implementation.

## The primitive is still Item

An Item either supplies a function or participates in a process that consumes/produces other Items. A process is a definition of that behavior, not a collectible object, new resource or independent progression system. `Recipe` remains the current internal type name; the player-facing explorer calls them processes and shows **Processes run by this Item**.

```ts
Item.refinery.processes = [extractAlumina, refineOlivine, recoverEquipment, ...]
Item.solarArray.provides = [{ function: electricPower, rate: wattsAtLocation }]

extractAlumina = {
  inputs: { anorthite: 1000 * kg },
  outputs: { alumina, anorthiteResidue, anorthiteSlag },
  uses: [oneRefinery, electricPower, heatRejection],
  duration
}

buildRobot = {
  inputs: [exactElectronics, exactSteel, anyPureAluminumForm, ...],
  uses: [factory, constructionCapacity, power, cooling],
  outputs: { robot: 1 },
  duration
}
```

`itemProcesses()` derives the host/subject index from the current typed rules; it does not duplicate material definitions. The five construction rules without an exact machine host all request substitutable construction capacity. Cash acquisition is a separate EarthEconomy-backed offer for the output Item. It does not create a second kind of production or remove the physical construction definition.

## Coverage and remaining work

| Chain | Already represented | Needed for a full specification |
|---|---|---|
| Earth bootstrap and launches | Fleet, pad, separate fuel species, offers, customer cargo | Tank construction/capacity/refill; exact whole-craft refurbishment operation; booster profile, staged flight, return and receipts |
| Lunar/Mars expansion | Named mineral inventory, material forms, machinery, power/cooling, fuel chemistry, four craft profiles | Delivered installation examples with actual insertion/landing/return budgets; verify local production rates and whether self-expansion is physically possible |
| Metallurgy and fabrication | Balanced mineral splits, residue, steel/polymer/electronics and all 35 equipment construction rules | Replace generic splits with deliberately documented process abstractions; calibrate energy/throughput; resolve the separator with no hosted operation |
| Power, storage and heat | Solar/radiator per-kg functions, batteries and depot ratings | Charge/discharge behavior, finite storage rules, cooling/boil-off, temperature limits; do not double-count installed craft internals |
| Services and people | Food, gas, water, habitat grades, information, service work, waste, hibernation/reanimation | Numerical calibration plus compiled startup/spare/support requirements; validate a complete Earth installation and its Mars equivalent |
| Maintenance and disposal | Broken forms, robot repair, recycling, elemental-ish plasma products | Generic equipment repair vs rebuild policy; complete spacecraft refurbishment; phase/energy costs, oxidation/condensation/fallout and actual repair scheduling |
| Mass driver and scoop | Reference launch/scoop parameters, finite atmosphere debit, retained orbital inventory | Catcher/capsule designs, LLO/L1/L4/L5/LEO delivery cases; scoop species/density performance and consistent integrated power BOM |
| Whole computer satellites | Fixed-purpose distinction and component Items | Whole satellite designs, internal power/heat, useful output and lifetime; no operating pile of loose components |
| Earth replacement | EarthEconomy Item, services/waste/CO2 bookkeeping, retirement outputs | More defensible landfill/capital estimates, sector-specific displacement and emissions; an actual self-sufficient replacement installation |
| Future propulsion/industry | Visible concepts and prototype program outlines | Nuclear/isotope material forms, fuel fabrication, energy accounting, test units and performance envelopes; then credible transport examples |

The nominal processor ratings also need reconciliation with individual process batches. A machine's label “10,000 kg/day” cannot silently override an operation that occupies it for a different throughput. The operation must declare occupancy and delivered rate consistently.

## Full-specification acceptance conditions

For each equipment family, record:

1. Identity, discrete/mass unit, composition, whole-unit mass, exact construction inputs, substitutable input selectors, builder functions, duration and cash availability.
2. Every useful operating mode: host occupancy, feed/output forms, function requirements, delivered functions, time basis, location/environment restrictions and competing uses.
3. Calendar/active-use wear, retained broken form, repair/rebuild/recovery path and the resulting waste. Nuclear processes additionally need a physically consistent treatment of transmutation and mass-energy conversion; elemental conservation cannot simply be assumed there.
4. Storage/tanks and integrated subsystem boundaries. Transport additionally needs thrust, propellant, exhaust, staging, route/capture limits and return/refurbishment.
5. Evidence and uncertainty, a mass/element accounting test where applicable, and a worked end-to-end case that exercises the installation over its lifecycle. Qualification prerequisites must point to physical prototype tests with actual numerical inputs and completion conditions.

These are engineering acceptance conditions, not new player requirements or a checklist shown in the game.

See [specific proposals and the journey editor](transport-flow.md) for proposed definitions that close these gaps.

## Development order

1. Finish one purchasable launch fleet and one complete cargo delivery/return chain. Specify separate Earth tanks and aggregate refurbishment; prove customer rideshare and independent excursions using the same flight compiler.
2. Close a lunar manufacturing seed and a Mars alternative: actual imported equipment, material deficits, energy, produced equipment and shipping costs. This is the first useful economic/self-expansion balance test.
3. Finish whole computer satellites, storage/heat behavior and maintenance. Then exercise the Earth/Mars support reference with compiled reserves and actual grouped job advancement.
4. Extend the scoop/driver supply routes, their capture hardware, and independent Earth services replacement. Finish the EarthEconomy retirement case without introducing intermediate achievements.
5. Promote later concepts only after their physical fields and test programs are supplied. Do not import another game's balance numbers as engineering truth.

Scope filters are navigation aids. The 73-Item Beginner shortlist is intentionally smaller than the MVP catalog; cross-links may lead outside it. No Item is locked because of its designation, and the location's material inventory/composition always remains complete.

## Containment and immediate contract cargo

The playable runtime now resolves gas operations through reusable shells and immutable empty/full/remainder Item types. The latest component migration gives fixed dry spacecraft explicit empty-tank, engine, structure and guidance formulas; automatic construction searches their local dependency trees including assisting equipment. See [the current implemented decision](construction-and-fixed-designs.md). The current numerical gas equations remain material requirements, not permission to hold uncontained industrial gases. Flight input purchases are enabled per operation against actual local offers. Initial NASA science packages are supplied at Earth; reference mission costs exclude buying those packages. See [the current containment design](containers-and-inputs.md).
