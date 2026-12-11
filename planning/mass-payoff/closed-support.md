# Self-sufficient support installations

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


An installation supports people using the same Items, recipes and functions that run the rest of the game. The requirement applies equally to Earth, Mars and orbital habitats. An Earth installation is a Biosphere-style demonstration of independence from EarthEconomy, without creating a separate location or inventory. It is a configuration and allocation of Items already at Earth.

The design standard is stable operation, including waste recovery and replacement of the machines doing that recovery. First demonstrate this for a small Earth population. The same rules then support colonies and eventually replacement of EarthEconomy. If a real dependency cannot be closed, revise the recipes or the affected ending requirements; do not certify it through a new resource, achievement or exemption.

## Required contents

```text
SupportPlan {
    location
    allocatedItems: quantities from that location's existing inventory
    recipeRates: batches / day
    habitatAssignments: people and biomatter -> eligible operating habitats
    operatingSchedule: construction, recovery, repair and replacement batches
    startingBuffers: actual material already in the same inventory
}
```

An allocation records how existing inventory is used; it cannot copy it. Several installations at Earth must share the same availability and function budgets. The local first case uses no inter-location dependence. A later network certificate may include automatic transport, provided it also closes fleet replacement, propellant, transit buffers and departure capacity. An import must have a certified source, not a perpetually refilling stock.

All human needs must be met: food, water, oxygen, information, services, appropriate habitat, power and cooling. Include the needs of supporting biomatter. Sleeping people keep their chambers and supporting functions; reanimation requires the awake support plan too. The existing human preference groups remain relevant at Earth and elsewhere.

## 1. Close the material and capacity rates

For each concrete Item, sum recipe production, recipe consumption, and transformations caused by wear. In a fully closed material cycle the net rate is zero. A positive rate of untreated trash fails just as a negative rate of food fails. Closed material circulation still requires an energy source and heat rejection.

```text
for each Item:
    production + wearOutputs = consumption + wearInputs

for each function:
    suppliedCapacity >= simultaneousRequiredCapacity

for each working machine:
    recipe occupancy <= installed available quantity
    repair/replacement rate >= wear rate

for each supported person or biomatter quantity:
    support recipe operates at the required rate
    assigned habitat has sufficient volume and quality
```

Pure-element recipe inputs select actual pure-form outputs. A kilogram of aluminum slag can satisfy aluminum demand; aluminum inside a discarded satellite cannot do so until a recovery recipe processes it. `Element` helps validate the balances and matching, but never becomes an inventory or replenishment source.

Capacity arithmetic must include the machines that build the replacement machines. Replacing panels requires panel manufacturing, electronics, working construction robots, and the power to perform that work. Those facilities also wear out. Iterate the capacity plan until these recursive requirements fit; failure to converge is an engineering problem to resolve.

Human support output cannot bootstrap its own providers for free. A working robot must exist to fix a broken robot. A repair factory must operate; an unpowered habitat provides no usable housing. Information can come from a local information hub, so the Earth reference does not depend on free offsite satellite operation.

## 2. Bound downtime and protect the working quantities

Having a repair shop closes a dependency, but it also needs adequate throughput, parts, power and a working repair provider. Equipment under repair supplies no operating capacity. If support needs 10 working units and a repair takes one unit offline, one spare covers that outage. The required spare count follows the maximum overlapping downtime and the repair rate.

Compile the operating quantities, spares and circulating material buffers from the recipe/rate plan. Rate closure plus these conservative bounds is the normal admission check. Use small grouped-event checks only for dependencies whose startup or repair overlap cannot be bounded directly. An unbounded simulation of every maintenance cycle is not required.

```text
checkSupport(plan):
    verify actual Items, habitat quality and human requirements
    reject EarthEconomy and unaccounted feed contributions
    check material closure and sufficient operating/repair rates
    include working repair capacity and bounded outage spares
    include feed buffers for startup and batch latency
    cache protected quantities, functions and process assignments at the location
```

The same check applies on Earth and at colonies. The protection is metadata on the same inventory. It creates no qualification timer or survival-management screen. Whole-number equipment is simulated as grouped quantities and jobs, including at quadrillion-unit scale.

Reject a discretionary export or edit that breaks support until replacement is ready. Use cached quantity floors for ordinary removals; revalidate only when a protected dependency/configuration changes. Planned support consumption and maintenance update their own allocations atomically. See [aggregate simulation and cached support](aggregate-simulation.md) for the concrete repair example, cache invalidation and grouping rules.

## Worked material loops

The current 1,000-person example also supports 10 kg of bioreactor seed biomatter. Together they consume 620.01 kg food/day. Food manufacture consumes their returned CO2 and remakes oxygen. Biological residues return nitrogen, phosphorus and sulfur through plasma recovery. Wastewater is decomposed and its hydrogen/oxygen are reused to make water; water returned from metabolism also participates.

One civil-services batch supplies 1,000 civons/day and produces 1,100 kg wet service trash/day. Recovery returns the actual constituent forms, which feed electronics, textiles, medical supplies, parts and other inputs. This is the closed loop for the demanding service basket, not an unmodeled Earth support contribution.

Calendar-life equipment becomes broken equipment. Recovery retains its elements and leaves residue; plasma processes the residue, and ordinary build recipes replace the equipment. Robots instead use their broken form and repair recipe, which needs another working construction provider and a repair factory. Replacement parts and repair waste are included in the same loop.

The [reference calculations](support-reference.md) close these rates at both Earth and Mars. Installed mass is approximately 15,691 tonnes at Earth and 16,294 tonnes at Mars for the provisional 1,000-person design, before starting feed buffers. The difference primarily reflects local solar output. These are conservative catalog examples, not optimized or validated real settlement designs. Startup feed buffers and downtime/reserve bounds still need to be compiled before these rate examples can authorize admission.

The calculation exposed and corrected a content inconsistency: mass-valued equipment now uses 1,000-kg construction batches at the provisional factory throughput, instead of occupying an entire factory-day to make one kilogram. Initial hardware recipes, energy requirements, complete elemental recovery and maintenance lifetimes still need engineering refinement. Perfect material recovery is a stated MVP abstraction. Real regenerative life-support research likewise treats food, water, oxygen and waste as interconnected processes, but does not validate our numerical recipes or industrial closure. [ESA MELiSSA concept](https://www.esa.int/articles/closed-loop-concept).

## Replacing EarthEconomy

A supported Earth population can grow as new independent installations are built. Each displaces only the corresponding actual legacy output. No one must leave Earth to qualify.

Retirement requires verified support for the entire conserved population, including its preference groups and hibernation obligations, plus the replacement system's own continuing operation. It also requires whole-system allocation checks so two installations do not claim the same robots or power. The 1,000-person reference is a test case, not an intermediate achievement or permission to multiply a certificate without constructing its inventory.

Once complete replacement is certified, EarthEconomy transforms into its composed scrap outputs and money disappears. That scrap can expand an already independent industry. It cannot be used in the proof to build the very replacement required to release it.

## Containment in closed support

The closed installation includes compatible gas containers, exact partial fills, compression/transfer needs and tank replacement. Natural atmosphere inventories do not substitute for captured local gas. Existing rate-balanced material equations must be resolved through these contained forms without losing shell mass or creating loose stock. Startup and spare requirements include containment needed while tanks are emptied, repaired or replaced. A closure proof cannot ignore this capital and operating capacity.
