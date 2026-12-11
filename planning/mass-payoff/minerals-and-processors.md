# Minerals and processors

## Start here: Eros is an inventory

Eros is one location. It starts with a gobsmacking quantity of forsterite, fayalite, enstatite, native iron and other material forms, and no human equipment. These minerals are already entries in Eros's ordinary inventory. Delivered spacecraft, installed processors, manufactured parts and slag join that same inventory.

There is no separate natural reserve, excavated stock, mining transfer or ownership layer. A processor at Eros consumes forsterite directly from Eros's inventory and credits its products to Eros. A transport can likewise load material from that inventory. Rates still depend on equipment and power; material availability is simply the quantity at the location. If an entry reaches zero, recipes requiring it stop. Imports or processing may add that form again.

Eros starts with **6.687×10^15 kg** of material, using the [NASA Planetary Data System mass estimate](https://arcnav.psi.edu/urn%3Anasa%3Apds%3Acontext%3Atarget%3Aasteroid.433_eros). Its mineral proportions are estimates. All of that mass is accounted for in its starting inventory and can eventually be consumed or transported.

The Moon retains the two already defined locations, equator and pole. Each has its own single inventory. Their starting masses sum to the Moon's mass; stock is neither shared nor duplicated. The provisional table splits solids equally between them and puts water ice at the pole. This is coarse inventory allocation, not a spatial mining simulation.

## Material form is identity; elements describe composition

Inventory holds **material forms**, not abstract elements. A form has an ID, a name, an elemental composition and any relevant properties. Several forms can have identical compositions while remaining separate inventory entries.

| Material form | Elemental composition | Example behavior |
|---|---|---|
| Aluminum metal | 100% Al | Can satisfy an “any pure Al” input |
| Aluminum slag | 100% Al in this simplified model | Another pure Al form; counts separately |
| Graphite | 100% C | Can satisfy an “any pure C” input |
| Diamond | 100% C | Same elemental eligibility; distinct inventory |
| Amorphous carbon | 100% C | Same elemental eligibility; distinct inventory |
| Anorthite | Ca, Al, Si, O | Cannot directly satisfy a pure Al input |
| Anorthite slag | Unrecovered Ca, Al, Si, O mixture | Must be processed before its aluminum can satisfy that input |

A recipe requiring **250 kg Al, any pure form** can consume 100 kg aluminum metal plus 150 kg aluminum slag. It cannot take the aluminum fraction out of anorthite for free. The requirement is a selector over eligible forms, not an inventory entry called “Al.” Outputs always specify concrete forms.

Most elemental manufacturing requirements accept any pure form for the MVP. A recipe can also require a particular form, such as graphite; diamond then does not substitute. Fuel tanks retain specific propellant forms such as liquid oxygen. Matching composition does not automatically convert gas to liquid or turn one carbon form into another. The table's pure aluminum slag is a deliberately simplified recovered product, distinct from mixed mineral slag.

## First processor: forsterite at Eros

A processing batch consumes **1,000 kg forsterite (Mg2SiO4)** directly from Eros's inventory and produces approximately:

| Inventory change at Eros | Mass |
|---|---:|
| Forsterite consumed | −1,000 kg |
| Magnesium metal produced | +308.571 kg |
| Silicon solid produced | +180 kg |
| Oxygen gas produced | +411.429 kg |
| Forsterite slag produced | +100 kg |

The products total 1,000 kg. The slag retains the unrecovered mineral composition. It remains available at Eros until another recipe consumes it or a transport takes it elsewhere. These are scalar inventory changes; no rocks, excavation sites or internal spatial positions are simulated.

## Next processor chain: lunar aluminum

At the lunar equator, a batch consumes **1,000 kg anorthite** directly from the location's inventory. It produces **330.216 kg alumina**, **569.784 kg calcium/silicon/oxygen residue**, and **100 kg anorthite slag**. These total 1,000 kg. This is a provisional 90%-recovery model.

A second recipe consumes **102 kg alumina** and produces **54 kg aluminum metal** and **48 kg oxygen gas**. Another consumes **176 kg residue** and produces **40 kg calcium metal**, **56 kg silicon solid** and **80 kg oxygen gas**. Each input, intermediate and product is an ordinary entry at the same lunar location.

The first recipe runs in a refinery at a nominal 5 MW for 2.4 hours per tonne. Downstream recipes need their own time and power. Rates and process chemistry are provisional. Processor rows share actual installed machinery, power and feed: two rows cannot spend the same material twice.

## Equipment and the processor screen

Recipes distinguish consumed materials from in-use equipment and functional capacity. Power can come from any eligible supplier, and construction can use any item supplying the required construction rate. In-use builders remain inventory and accumulate active-use wear. Broken robots are distinct items repaired by a recipe requiring a repair factory and working builders. See [recipes, functions and in-use equipment](recipe-functions.md) for the definitions and pseudocode.

Select a location, machine allocation and recipe. Show eligible input forms and their quantities, the actual forms consumed, products/day and the limiting input or capacity. Where several pure forms qualify, combine available quantities without merging their inventory identities. Manufacturing makes equipment that can make more equipment; a trillion identical units remain one count.

Lunar aluminum and oxygen cannot replace carbon-bearing feed. Expansion follows those material requirements and transport costs. Earth remains the exception to whole-body initialization; purchases cross an explicit external mass boundary. Scoops debit the separate finite Earth-atmosphere accounting location; it is not a travel destination.

Continue with the [recipe reference](recipe-reference.md) to review concrete batches, then [body inventories](body-inventories.md) for the starting quantities. For flight controls, read [excursions and contracts](excursions-and-contracts.md).
