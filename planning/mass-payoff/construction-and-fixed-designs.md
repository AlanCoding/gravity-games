# Automatic construction and fixed designs

Accepted design update, December 6, 2026. This supersedes older descriptions of configurable spacecraft function requirements and mutable tank fill state. It is implemented by `runtime/construction.ts`, the fixed component catalog, and the production graph.

## Count concrete Items

A spacecraft is one dry, fixed Item type. Its construction formula names actual components, including an empty LOX tank, the other propulsion tank/hopper, engines, structure and guidance. Components have their own formulas and can be stocked, built, transported, disassembled and recovered. A complete spacecraft does not separately provide its internal components to the location.

Starhauler, booster, Cinderburn, Frostfire and Sol Invictus now have explicit component formulas. Their original total dry masses and elemental compositions are preserved. The allocation among components is provisional engineering content, not a detailed spacecraft design. For example, Frostfire is still 20 t dry, and its assembly consumes one 2 t LOX shell, one 4 t hydrogen shell, an engine module, an airframe and five flight computers. Its propellant capacity is fixed at 200 t total, subject to the individual species limits. The shell capacities round up by less than a kilogram where necessary; the total profile limit still applies.

Sol Invictus always includes 15 t of solar arrays and 5 t of radiators; its 3 MW design is not a request for arbitrary local MW. The route system does not permit changing a craft's power source, tank capacity or propulsion. Future custom designs should create new complete Item types with complete formulas and profiles. Low-thrust trajectories remain unavailable.

Spacecraft inventory is always dry. Journey commitment withdraws the exact separate propellant quantities from local storage, leaving the storage shells behind. The flight owns the loaded propulsion material; returning or arriving spacecraft are dry Items again. Carried fuel for delivery is contained cargo and counts its own shell. Assembly-site tools, builders, electricity and heat rejection remain physical operating constraints; they do not replace the spacecraft's specified components. Resident support is unchanged by this spacecraft-design decision.

## Construction robots

The 500 kg construction robot now consumes named **120 kg batteries** and **60 kg power electronics/motor drives**, plus 180 kg aluminum, 100 kg steel, 25 kg controls and 15 kg polymer. Its 18 kWh nominal battery provides an assumed eight-hour usable working duration. Each assigned working robot adds 2 kW of average site power and equal heat rejection; idle and paused robots add zero. See [the complete robot formula, assumptions and save compatibility](construction-robots.md).

## Remainders are types

Empty and full vessels are ordinary discrete Item types. Consuming some contents consumes the old filled Item and returns either an empty shell or a newly derived immutable remainder Item type. A 60%-full methane vessel has its own identity, exact contents, composition and total mass, and its inventory quantity is one whole Item. Further consumption replaces that type; it never changes a field on a tank instance.

Type keys encode shell design, species/phase and exact retained mass. At each Location, each compatible design/species pool has at most one partial Item, quantity one. Definitions are generated lazily, frozen and removed when no inventory, work, manifest, order or accounting record references them. Incompatible old saves are rejected; no migration is planned.

Full/empty stock aggregates by count. Every physical credit/refund normalizes compatible remainders into full tanks, empty shells and one remainder. Free redistribution within that pool is an explicit user-approved game rule, preserving contents and shells. No per-tank loop, cross-species blending or cross-design transfer is hidden in normalization.

## Find and execute a local building solution

The automatic builder searches the site's available inventory and eligible material recipes. It uses existing intermediates first, tries alternate recipes and pure-element forms, retains coproducts, and can backtrack an earlier choice when a later ingredient would otherwise be unavailable. It builds missing assisting machines, construction providers, site power/cooling and output vessels when a valid seed and material path exist. It cannot bootstrap tools from a circular dependency with no working seed.

Every candidate accepted into the solution passes the same production compiler used for actual work, against a cloned inventory with branch allocations. Previewing changes no physical inventory or money. Working machinery is not silently recycled to obtain ingredients; destructive recycling/disassembly can be chosen explicitly as the target process. The reservoir's physical pressure qualification remains required.

**Build automatically** queues finite, ordered processor instructions. Each step records its exact resolved inputs and depends on the preceding step. Repeated batches in a step run sequentially with one batch's host/function capacity, aggregate material commitment and combined duration; outputs become available at the end of that group. Manual processor groups can still run in parallel when their extra equipment is present. Saves retain and validate input equations and dependency order.

The graph shows the chosen tree, including reused equipment and containment, two levels at a time with branch exploration. The inspector separates current free stock from the amount supplied by a branch. Incomplete outlines prefer paths rooted in local minerals and show absent seed machinery as requirements. It can show remote stock and prepare a supply-schedule draft. Automatic construction is local: transport, purchases and recurring production remain explicit operations. Competing work, wear or loss of power can make an accepted queue wait; the preview is not a reservation of every future intermediate.

Search is bounded at 5,000 candidate visits and depth 32. It is not a proof of infeasibility for every theoretical recipe combination or an optimizer of cost/time. If no complete path is found, the graph labels its material outline as incomplete and disables automatic construction. Narrowing the target to an intermediate can reduce the search. Those limits and the finite authored recipe library are concrete MVP limitations.

## Map and occurrence labels

Active flights have clickable ship markers on the delta-v chart and an accessible flight roster. The inspector shows actual committed cargo, current leg destination, elapsed journey fraction, time remaining, and delivery receipts. Markers follow the simulation clock, wait during driver charging, reverse on a return leg, and stop when paused/hidden. Positions represent elapsed progress on a schematic route, not a propagated orbital trajectory.

The **Natural here** badge reads the location's `naturalItems` list. It is an occurrence annotation on a location, never a basic Item property or per-kilogram provenance. Anorthite can be natural at a lunar site and delivered inventory in LEO; both feed exactly the same extraction recipe and construction solver. Mined, delivered and manufactured quantities of the same Item merge in one inventory. Nothing branches on natural occurrence when choosing recipes, spending inputs or transporting cargo. The location lists are authored from geological/atmospheric source inventories; Earth landfill is not a natural occurrence.

“Available inventory” in the shareable build trees means the ingredients already present in that example. It replaces the ambiguous “prepared stock” label. Consumption and reuse describe an Item's role in one operation: natural anorthite is consumed by extraction, a factory is reused during assembly, and a factory can itself be consumed by an explicit recycling recipe.

## Vacuum is a location condition

Every location has an explicit `vacuum` boolean. Lunar and Mercury surfaces, small bodies and orbital sites are marked vacuum; Earth, Mars and Venus surfaces and planetary atmosphere/interior accounts are not. This is a coarse game operating category, not a detailed pressure or contamination model.

An equipment type can declare `operatingEnvironment: 'vacuum'`. The same eligibility check runs for every location in production previews, actual jobs, resumes, function allocation and construction search. The restriction concerns operating the machine, not building, storing, transporting, recycling or consuming it as an ingredient. No location-name exceptions implement this rule.

**Chamberless photovoltaic fabricator** is a discrete, vacuum-only Item. Its provisional fixed formula consumes 4,000 kg steel, 2,000 kg aluminum, 1,500 kg electronics and 500 kg polymer: **8,000 kg total**, assembled by ten working robots over eight days. It can be constructed on Earth and delivered to a vacuum site. Its operation `build-solar-array-vacuum` omits an enclosed fabrication chamber and makes the ordinary solar-array Item. Panels themselves have no vacuum restriction.

The alternate operation uses the same 1,000 kg batch as existing factory fabrication: 300 kg silicon, 500 kg aluminum, 100 kg electronics and 100 kg polymer, one day, ten working robots, approximately 83.333 kW process electricity plus 20 kW for the ten working robots, with equal heat rejection. It reuses one chamberless fabricator. Existing `build-solar-array` still uses one ordinary factory and remains available at non-vacuum sites. The builder can select either legal local solution or build the missing tool. Fabricator mass, throughput, energy and the condensed photovoltaic fabrication chain are provisional game content; the 8 t machine is not a qualified lithography design or a measured chamber-mass saving.

Regression scenarios execute both vacuum-site fabrication and Earth construction of the machine with zero mass error, reject its operation on Earth/Mars, and prove that changing a natural-occurrence annotation changes no construction result. Existing saves require no migration: environments and occurrence annotations are static catalog metadata.
