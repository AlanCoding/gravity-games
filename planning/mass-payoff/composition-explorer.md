# Location composition and Item exploration

Every location offers a **Composition** button. Open two views of the same inventory: an Item pie chart and an Element pie chart. Both measure mass, so a whole satellite and a kilogram-valued gas can be compared without mixing unit counts with kilograms. The element view expands each Item's composition for display; it does not create element stock.

## Find the trace material

Click a slice or its **Hide** button to add that component to the page's ignore list. Recompute the pie using only visible mass. Show visible mass, full inventory mass and hidden mass together. Each ignored entry has Restore; Restore all clears the list. Ignoring every component produces an empty view with restore controls, never a divide-by-zero chart.

Keep separate ignore lists for each location and view. Hiding oxygen in Earth's element view does not remove oxygen from inventory, affect recipes, or hide an oxygen gas Item in the Item view. The state is presentation-only. A trace component too small for a visible wedge remains in the legend with its mass; after hiding the dominant components it becomes readable. Retain exact large balances until calculating final screen angles, so a small stock does not round away beside a planet.

Item names open their inspector. Element names show the local Items carrying that element. This makes the chart useful for excess material and trace-material investigation: a large oxygen fraction might be bound in minerals rather than available oxygen gas. Amounts, forms and recipes remain distinct.

## Explore before operating anything

Location selection, portraits, composition charts, illustrated Item rows and linked recipes should be interesting from the initial world. Empty orbits still have the composition control and a clear empty state. A global Item selector allows examining equipment that has not been bought or built yet.

Every Item has an avatar. Use the same asset binding in inventory rows, recipe links, cargo manifests and inspectors. Original local SVG illustrations are the adopted game assets. Shared sources use explicit palette slots and state overlays; no raster generation pass is required. Broken forms can share the working avatar with a status overlay. Location imagery is representative, not a construction grid or spatial simulation.

## Item inspector

Show the Item's local quantity, mass, physical form, composition, supplied functions, support requirements and wear/broken form. Link all recipes that produce it, consume it, accept it as a pure-form substitute, use it as equipment or functional capacity, or support it as a living Item. Each recipe displays inputs, outputs, duration, exact equipment, functions and operating outputs.

During play, add context from the same runtime state:

- Processors using or producing the Item, actual rates, limiting feed/capacity and reserved support quantities.
- Transport services selecting it, cargo priority, next eligible departure, loaded quantities and trips already underway.
- Relevant construction/repair work and the expected release of in-use equipment.
- Explanations for protected quantities: for example, 10 units supporting residents, one working spare, one unit being repaired.

The initial-world explorer can accurately show starting quantities and one-batch material deficits. It must not invent running processors, flight schedules, operating power or completion dates. Dynamic activity connects here when those runtime systems exist.

## Catalog scope

Beginner, MVP and Full library buttons filter the Item browser and concept shelf. Local inventory and composition remain complete. A process link can open an Item outside the filter without hiding the requirement. Concepts show their intended role and missing engineering fields; they are not purchasable or manufacturable inventory.
