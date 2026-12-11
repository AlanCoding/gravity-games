# Mass Payoff — Game Design and Development Specification

See [the design index](README.md) for mineral inventories, recipes, excursions and contract details.

## 1. Premise

**Mass Payoff** is a scientifically grounded incremental game about industrializing the solar system. Adventure Capitalist is the gameplay inspiration: simple interactions, automated production, exponential growth and increasingly absurd numbers.

The game begins on **January 1, 2027**. The player controls an established aerospace company with a small fleet of fully reusable StarBarges, terrestrial launch infrastructure, initial cash and zero orbital assets.

The player initially earns money through commercial launches, satellite internet and orbital AI computing. These finance extraterrestrial industrialization. Earth's economy has finite capacity, while extraterrestrial industry can expand exponentially. Money eventually becomes economically insignificant. Cash purchases are shortcuts to most recipes, especially for bootstrapping and a NASA lunar mission. The initial presentation may look like a money game; its underlying progression is player-owned equipment manufacturing more equipment and expanding until solar-system inventories are consumed.

The fundamental economic metric is **mass payoff**: the mass of a system divided by its mass delivery rate. The result is a time, such as days or years. State the system and delivery boundary when quoting this metric.

Physical quantities, engineering calculations and published research determine equipment requirements, production rates and transportation performance. Gameplay simplifies interaction with these systems while retaining their underlying numerical relationships.

## 2. Presentation

The primary interface is a compact, predominantly text-based incremental game. Main screens are Transport, Processors, Inventories/Locations, Blueprints and Endings. Transport is the opening screen: prepackaged or custom services appear as rows with progress bars, manual flight buttons and automatic mode. Processors appear on a separate screen and normally run continuously when inputs and capacity permit.

Time advances only while the game is active and visible. Provide pause and speedup buttons; there is no away-time or closed-browser progression. Save state in versioned cookies. A run restart must integrate with Gravity Games record ownership. Do not add a Mass Payoff erase-all-records action; any global record reset belongs to Gravity Games.

Develop graphical assets in successive passes:

- **MVP:** Original SVG illustrations for every Item and location, with shared silhouettes, palette variants and state overlays. Use the same vectors in rows and inspectors. No image-generation pass is required.
- **Catalog expansion:** Reuse and extend the SVG source registry as new equipment and locations are specified.
- **Cutscenes:** Classic video-game-style illustrated text sequences accompanying major transitions and endgame completions.

The simulated calendar begins January 1, 2027 and remains prominent. Endgame completion dates are the primary competitive metric and should be roughly physically achievable dates under the stated engineering assumptions. Speed controls change wall-clock waiting, not construction rates, transit times or physical years needed to reach an ending. Do not tune physical growth to a desired session length.

## 3. Endgames

Endgames represent distinct civilization-scale futures. Each is independently achievable and permanently records its first completion date. Players continue playing after completion and may pursue additional endings.

Each ending should demand a meaningfully different industrial allocation. Completion of one should avoid automatically satisfying another.

| Endgame | Completion condition |
|---|---|
| **Planet B** | 1 million humans living sustainably on Mars. |
| **The Venus Project** | 1 million humans living on the habitable, terraformed surface of Venus. |
| **Beltalowda** | 1 million humans living sustainably in the outer solar system, Jupiter and beyond. |
| **Money Retired** | Replace legacy Earth economic support with delivered autonomous production and services, retire money, and continue playing. Residents may remain on Earth. |
| **Rewilding** | Remove every human from Earth and end terrestrial industrial activity. |
| **Silent Running** | Maintain 1,000 Earth-equivalents of living biomass in orbital habitats. |
| **The Simulation Argument** | Sustain 100 times Earth's original human population as manufactured biological minds in simulated environments. |
| **Just in Case We Need Them** | Place the entire original human population into sustainable hibernation. |
| **Orphans of the Sky** | Dispatch self-sufficient, actively inhabited generation ships to 12 distinct stellar systems. |
| **Wake Me When We Get There** *(working title)* | Dispatch hibernating human colonists to substantially more than 12 stellar systems. |
| **We Are Legion** | Dispatch autonomous industrial seed ships to 10,000 stellar systems with broad celestial solid-angle coverage. |
| **42** | Compute the Answer to the Ultimate Question of Life, the Universe, and Everything. |

Numerical thresholds are provisional and subject to physical modeling and balancing.

The Simulation Argument completion sequence should reference the country-song premise: *There's a theory. What do you say we make it true?*

The hidden ending (internal ID `42`) culminates in the Answer to the Ultimate Question of Life, the Universe, and Everything being displayed after an extraordinarily expensive computation. Its dedicated answer satellites are distinct from commercial AI satellites and neural hardware. Completed computation serves only this ending; it is not a research currency. Build many expensive whole computer satellites using ordinary recipes and capacity. “Inter-dimensional computer” is a tentative name. Reveal the number only on completion; initial lists, labels and artwork must not disclose it.

The one-million redneck hold-outs require palace-quality accommodation. Their preserved preference group makes the last relocations materially demanding; extra minimal housing cannot substitute.

Hibernating humans remaining on Earth count toward Earth's remaining population.

**Release goals are civilization endings, not intermediate progress achievements.** The first release may implement a subset of endings. Planet B is a likely early ending; 42 is another supported design goal, not a reason to constrain the game to Earth–Moon. Engineering work can have internal implementation steps, but they are not player goals or unlocks.

## 4. Universal inventory model

Physical contents exist in location-specific inventory, including unprocessed minerals, people and EarthEconomy. A special Item can restrict which operations may consume or move it.

Inventory definitions have two independent characteristics:

- **Composition:** Element, compound, mineral, mixture, manufactured material, biological material or manufactured object.
- **Quantity:** Continuous mass in kilograms or discrete integer units with a defined unit mass.

Examples:

| Mass-valued inventory | Discrete inventory |
|---|---|
| Aluminum slag, oxygen gas, nitrogen gas | StarBarges |
| Anorthite and regolith | Construction robots |
| Solar arrays | Excavators and smelters |
| Radiators | Factories |
| Computronium | Nuclear reactors |
| Arcology infrastructure | Mass drivers |
| Living biomass | Humans and hibernating humans |
| Damaged solar arrays | Black holes |

Every item has a mass, composition and maximum permissible transport acceleration. Discrete equipment has a minimum viable construction size.

Use aggregate quantities throughout. A trillion identical robots constitute one inventory quantity.

Physical inventory can exist in available, reserved, processing, damaged and in-transit states. Each location has one inventory. Every modeled extraterrestrial body's full mass initializes ordinary material-form entries at its location(s), alongside later equipment and products. Processors consume these entries directly; there is no natural-reserve/excavated-stock split or extraction transfer. Body proportions may be estimates, but their starting quantities account for the entire mass without duplication. Each body can be fully depleted. Earth is excluded from whole-body initialization; purchases are explicit external mass inputs, while atmospheric harvesting debits a separate finite, non-travel gas-accounting location.

Material forms are distinct from elements. Aluminum metal and simplified pure aluminum slag are separate items with the same 100% Al composition; graphite, diamond and amorphous carbon are separate 100% C forms. A recipe may accept any pure form of an element, including a mixture of eligible forms, or require a specific form. Compounds and mixed slag cannot satisfy pure-element requirements without processing. Outputs always identify a concrete form.

Elements and manufactured materials share the same inventory model. Recipes perform transformations including:

- Mineral mixtures → separated minerals.
- Minerals → elements and compounds.
- Elements → manufactured materials.
- Materials → machinery.
- Damaged machinery → repaired machinery.
- Arbitrary manufactured inventory → recovered elements.

A powered **plasma arc decomposition and separation** process consumes composition-defined trash, slag and residue and produces named elemental forms, such as aluminum slag and amorphous carbon. Time, electricity and cooling are required; all elemental mass remains in recovered forms or explicitly retained residue. Humans are excluded. See [trash and plasma recovery](trash-and-plasma.md).

## 5. Capabilities and local power

Operational inventory supplies additive physical capabilities.

| Inventory | Capability |
|---|---|
| Solar arrays | Electrical power |
| Reactors | Electrical power |
| Radiators | Heat rejection |
| Construction robots | Assembly throughput |
| Smelters | Material processing throughput |
| Factories | Specialized manufacturing throughput |
| Computronium | Computational throughput |
| Communications equipment | Communications capacity |
| Arcology infrastructure | Human support capacity |
| Ecosystem infrastructure | Biomass carrying capacity |

Each location has a shared power bus and shared capacity budgets.

Solar arrays produce averaged power according to their mass, efficiency, local solar irradiance and illumination duty factor. Average day/night effects; do not simulate darkness-driven stoppages or add night-scheduling controls. Reactors provide discrete increments of power and consume relevant fuel. All sources contribute to the same electrical power budget.

Active processes compete for local power, input inventory and machinery capacity. The automation scheduler allocates these according to priority and available resources.

Equipment can provide the same capability through different physical technologies. Solar, fission and fusion power can satisfy a generic electrical requirement.

Power distribution is abstracted at the location level. Inter-location power transmission requires dedicated transmitting and receiving infrastructure.

## 6. Recipes and industrial processes

Recipes are the primary content abstraction. Define:

- Input inventory quantities.
- Output inventory quantities.
- Required operational equipment.
- Required power and other capabilities.
- Processing duration and throughput.
- Minimum batch size.
- Location and environmental requirements.
- Waste and byproducts.
- Equipment wear, where applicable.

Construction robots provide general assembly capacity. Specialized factories manufacture specific equipment and materials. Factories can require robots as construction inputs or operational equipment, depending on their engineering model.

A smelter has a minimum viable unit size. Constructing multiple smelters increases aggregate throughput proportionally, subject to input materials and power availability.

A solar array is mass-valued because its useful capacity scales approximately with quantity. Reactors and complete processing plants are discrete.

All blueprints are visible from the beginning. Capabilities come from physical inventory, not a skill tree or research-point balance. Progression ordinarily emerges from material availability, minimum viable equipment size, manufacturing dependencies, power requirements and environmental constraints. Selected speculative designs may also require knowledge earned through physical prototype tests.

Include speculative technologies through explicit construction and operating requirements. A physical development program can progress through designs A/B/C/D: expensive, poorly performing but potentially functional prototypes must be built and tested before the final design can be built. D may be less expensive in mass than A/B/C. Tests create specific knowledge prerequisites, not material ingredients or transferable research points. Predecessor hardware remains conserved inventory. Plan a minimal deterministic version for MVP and richer testing later; see [prototype programs](prototype-programs.md). StarBarge development is already complete at game start.

## 7. Automation

Automation is available immediately and quickly becomes the default mode of operation.

Processing orders should support:

- Run continuously at installed throughput while local feed and capacity are available.
- Assign a processing priority.
- Pause and resume.
- Display the limiting input or capability.

Use a simple priority-based scheduler initially. Higher-priority processes receive their required inventory and operating capacity first. Remaining resources are allocated to subsequent processes.

Equal-priority processes share resources; higher priorities receive resources first. Work may progress fractionally, but discrete machinery is delivered only in whole minimum batches. Installed physical processors run continuously by default, with pause and priority controls.

Automated production creates exponential industrial growth when the player directs outputs toward additional power generation, construction robots, factories, harvesters and transportation equipment.

Automation executes player-defined industrial decisions. The player continues to determine production priorities, locations, transportation networks and investment.

Processors consume local inventory and stop when feed or capability is insufficient. Automatic transport consumes the source location’s available inventory. Do not introduce maintain-stock targets, procurement policies or spending-limit controls.

Aggregate recurring production and transportation into daily batches. Preserve discrete construction requirements and inventory availability.

### Functional dependencies and in-use equipment

Recipes may require specific consumed items, pure-element inputs, in-use equipment and functional capacity. Any eligible local item can supply a function such as power delivery or construction, in the function’s fixed units. In-use equipment remains inventory but is unavailable for other assignments while in use. Construction robots accumulate active-use wear and become mass-identical broken robots; robot repair requires a repair factory, working construction capacity and mass-balanced replacement materials. See [recipe-functions.md](recipe-functions.md) for pseudocode and allocation rules.

## 8. Locations and natural resources

The solar system is represented as a directed delta-v graph of locations. Each location contains:

- One inventory of material forms and equipment, including all starting minerals.
- Environmental properties.
- Available industrial capabilities.
- Local restrictions.
- Transportation connections.

Initial Earth–Moon locations:

- Earth surface.
- Commercial low Earth orbit.
- Industrial Earth orbit.
- High Earth orbit.
- Low lunar orbit.
- Earth–Moon L1, L4 and L5 storage locations.
- Lunar equator.
- Lunar south pole.

Expand to additional orbital planes, near-Earth asteroids, Venus, Mars, Phobos, Deimos, Mercury, Ceres, the main asteroid belt, outer planetary systems, Titan, the Kuiper belt, the Oort cloud and heliocentric industrial locations.

All destinations may be visible from the beginning. Practical accessibility follows from available transportation technology.

Different orbital planes eventually require distinct inventories and appropriate plane-change costs. Use a manageable representative set of orbital locations for the MVP.

Whole-body mineral inventories should reflect actual mineralogy and estimated quantities, including for small bodies such as Eros. Track geographically meaningful resource differences while keeping lunar surface logistics manageable. The equatorial region supports mass-driver operations; polar deposits provide water and hydrogen feedstock.

Research realistic elemental, mineral and volatile inventories for asteroids and planetary bodies. Represent pure substances as named material forms with elemental composition.

## 9. Spacecraft

Spacecraft are discrete inventory with predefined recipes for the MVP.

Each spacecraft blueprint defines:

- Dry mass and material composition.
- Payload capacity.
- Propellant capacity and accepted propellant types.
- Specific impulse.
- Thrust and available propulsion power.
- Maximum acceleration tolerance.
- Atmospheric ascent and entry capabilities.
- Vacuum ascent and powered landing capabilities.
- Aerocapture capabilities.
- External-launch compatibility.
- Refurbishment requirements.
- Reusable or expendable operation.

### Initial and future spacecraft catalog

| Name | Architecture |
|---|---|
| **StarBarge** | Fully reusable, general-purpose methalox heavy-lift spacecraft with Earth-launch booster. |
| **Cinderburn** | Expendable aluminum-powder/LOX rocket designed for mass-driver-launched payload positioning. |
| **Frostfire** | LH₂/LOX spacecraft leveraging lunar polar water resources. |
| **Sol Invictus** | Solar-electric orbital cargo tug. |
| **Vesper Talon** | Specialized lightweight vacuum lander. |
| **Ashveil** | Aerocapture-equipped orbital delivery vehicle. |
| **Tenebris** | Nuclear-electric deep-space cargo tug. |
| **Acheron** | Small chemical orbital positioning and cargo spacecraft. |

StarBarge, Cinderburn and Frostfire are established working names. Remaining names are provisional; favor distinctive gothic, classical and Latin-inspired naming.

StarBarge is initially the versatile spacecraft for Earth launch, orbital transfers and lunar missions. Account for its booster primarily through Earth-launch equipment and resource consumption.

Specialized spacecraft improve economic performance through lower dry mass, better propulsion efficiency and removal of unnecessary atmospheric or landing systems.

Future spacecraft configuration may allow functional construction requirements: a tug requires a specified power capability, which can be supplied by solar arrays, fission or fusion. The selected hardware determines the completed spacecraft's mass and performance.

Introduce new propulsion architectures as new planetary resources become available, including methane from Titan and hydrogen from lunar polar water.

## 10. Transportation services

An excursion moves one craft to a chosen destination without creating a persistent service. It shares dispatch and validation with services; a temporary control definition may disappear after launch while the physical mission persists.

Transportation is configured through a service list using prepackaged routes or custom stop/loading/refueling instructions. A delta-v chart and leg details support the service editor. Creating or deleting a service changes no physical inventory: it is a control definition. Deleting it prevents new dispatches but leaves committed missions, craft and cargo intact. Inventory in flight belongs to independent mission manifests.

A service contains:

- Spacecraft class.
- Requested spacecraft quantity, allocated from available inventory at dispatch.
- Manual flight or automatic dispatch mode.
- Ordered location stops.
- Loading and unloading instructions.
- Refueling instructions.
- One-way or repeating operation.
- Payload availability and dispatch rules.

Validate the route before activation and calculate its propellant requirements, transit duration and physical constraints.

Spacecraft must support the relevant ascent, landing, orbital-transfer and atmospheric operations. Distinguish planetary surface transportation from orbital transportation.

The rocket equation governs propellant consumption:

\[
m_p=m_f\left(e^{\Delta v/(g_0I_{sp})}-1\right)
\]

Final mass includes spacecraft dry mass, payload, carried reserve propellant and other remaining inventory.

Reusable services account for the complete return journey, including refueling at intermediate stops. Expendable spacecraft become delivered, damaged or recyclable inventory at their destination.

The player should eventually be able to request movement of material to a destination and have that material utilize compatible existing transportation services. The routing and cargo-assignment mechanism remains TBD.

For initial implementation, use daily dispatch batches and calculated transit times. Interplanetary transit may include representative launch-window waiting times.

### Acceleration

Every payload has a maximum permissible acceleration. Every transportation system has an operating acceleration.

Evaluate compatibility across the entire transported package, including spacecraft, cargo and propellant.

Bulk material acceleration limits depend on payload cohesion and loading assumptions. A launcher has a defined payload unit mass. Initial recipes can incorporate implicit packaging assumptions.

The acceleration distance for a straight electromagnetic launcher is:

\[
L=\frac{v^2}{2a}
\]

Black holes have an intentionally fictional maximum transport acceleration of **0.0001 g**, making relocation extraordinarily inconvenient.

### Fixed transportation infrastructure

Mass drivers, sling launchers, catcher tethers and future tether networks provide transportation throughput from fixed locations.

A lunar mass driver launches payload, positioning spacecraft and propellant together. Target stores include LLO, Earth–Moon L1, L4/L5 and LEO, with no arbitrary cap on accumulated bulk mass. Delivery requires destination-specific trajectory matching through payload propulsion, catchers or a validated capture system. Cinderburn can supply correction and insertion burns. Catchers must account for momentum, energy and stationkeeping; a trajectory crossing the destination is not a completed delivery.

Earth-bound deliveries may use atmospheric energy dissipation and aerocapture. Account for thermal protection, positioning burns and orbital targeting.

### Refurbishment

Spacecraft accumulate damage according to their design and operations. Damaged spacecraft require a repair process before returning to service.

StarBarge refurbishment is one whole-vehicle service/recipe, not separate heat-tile or component maintenance tasks. Earth can provide the initial cash-purchased shortcut. Local repair equipment and supplies eventually permit the same aggregate operation in space. Whether the first phase requires Earth return is still a modeling proposal, not a permanent restriction.

StarBarges may eventually operate indefinitely on extraterrestrial routes through recurring refueling and refurbishment.

Mars should provide favorable opportunities for independent StarBarge construction and servicing.

## 11. Earth economy

Earth provides cash-purchase shortcuts for materials, equipment, spacecraft and whole-vehicle refurbishment. Purchases must deliver the same physical outputs as the corresponding recipe; cash does not directly substitute for physical inventory at an arbitrary remote location.

Model terrestrial economic capabilities explicitly so that extraterrestrial industry can eventually replicate them. Earth purchasing and production have finite capacity.

Start with a small operational StarBarge fleet, launch pads and limited cash. Determine starting cash through modeling and playtesting.

Initial candidate: **$5 billion**.

### NASA exploration and lunar-base contracts

NASA offers one-time paid missions for specified payload deliveries or operational lunar-base capabilities. These are commercial contracts, not achievements. Fixed rewards aim at roughly three times a competent reference investment, without reimbursing actual spending; poor execution can lose money. A completed contract never pays again.

Initial NASA delivery payloads are supplied at Earth immediately, one package per delivery contract. Excursions select exact payloads and quantities; schedules use cargo priorities. Contract payloads can rideshare, with identities and mass retained through intermediate storage and transfer. A 1-tonne Saturn payload earns its reward only after capture into the required Saturn orbit, not at LEO or flyby. The player supplies Earth launch, transfer propulsion, fuel and capture hardware. Cash recipe shortcuts help obtain that hardware early. Delivered NASA payloads transfer to customer custody; lunar infrastructure grants can leave operating assets player-owned. See [contract details](excursions-and-contracts.md).

### Commercial markets

Earth contains three principal commercial markets.

| Market | Mechanism |
|---|---|
| Third-party satellite launches | Finite replenishing customer pool. |
| Satellite internet | Revenue for delivered replacement information capacity serving residents. |
| AI computing | Revenue for useful delivered information/services serving resident demand; dedicated Answer computation remains separate. |

Earth starts with approximately ten commercial customer-satellite Items. EarthEconomy slowly replenishes that actual inventory up to its cap. A transport service selects payload Items and priorities: commercial satellites can take precedence over player-manufactured internet satellites sharing the same flight. Delivery pays once; simply loading or manufacturing an Item cannot earn a customer payment. Services support launch-when-full and periodic dispatch, subject to physical readiness.

The intentionally thin commercial launch market illustrates the limited demand for third-party launch services.

Residents are the demand source. They consume food, oxygen and water, require supported habitat, and demand information and civil services. Information is measured in bit/s; one civon is a fixed person-day basket of civil services. Revenue comes from actual delivered replacement of legacy demand, not an independent saturation score. Initial prices remain engineering/balance estimates. Money is a global count with no location or mass.

Earth is one surface location with no mineable minerals, existing landfill trash, people and one unique EarthEconomy Item. That Item has elemental composition, supplies legacy support and bootstrap goods, and uniquely draws from the unmodeled terrestrial environment. Replacing a flow stops its legacy output. EarthEconomy produces calibrated waste and emits CO2 into the atmosphere account. On complete independent replacement it transforms into composition-preserving scrap and the global money counter disappears. Unused resident support does not become manufacturing feedstock. Player-operated services likewise retain all consumed material as composition-defined trash at Earth or their colony location. Trash may be transported or plasma-processed into usable material forms. See [people-and-earth.md](people-and-earth.md) for the detailed rules.

### Earth launch-site supply

Launch operations consume local methane and liquid oxygen first. Their configuration can enable purchase of a missing input from an actual Earth offer. Quote and atomically acquire the shortfall only for a physically feasible departure; no recurring payment or free tank refill. Additional launch rate comes from craft, pads, refurbishment throughput and actual supply. Player-held gases require compatible tank Items; natural atmosphere accounts do not. Empty, full and partial tank variants retain shell and contents mass together. See [containers and input acquisition](containers-and-inputs.md).

An optional **Buy missing input if available** setting belongs to the operation consuming that Item. It does not invent vendors elsewhere or spend while idle. Cash remains a shortcut to physical goods and operations, not an independent economy-management system.

### Launch economics

Earth launch costs include:

- Methane and liquid oxygen, stored, loaded and consumed as separate quantities.
- Refurbishment.
- Vehicle wear and replacement.
- Launch-pad construction and throughput.
- Relevant operating expenses.

Track loaded pad mass, booster and spacecraft dry mass, payload mass and propellant consumption.

Keep physical propellant use, turnaround, refurbishment and replacement explicit. Purchased inputs debit cash at the actual offer price and credit real material from the EarthEconomy boundary. Locally produced inputs consume their physical production chain instead. Do not charge a second abstract propellant fee for the same goods.

Player-owned industrial capabilities eventually replace reliance on Earth supply and refurbishment.

### Equipment replacement

Equipment degradation is defined case by case.

Commercial satellites are fixed-recipe, self-contained discrete units. Operational inventory counts satellites, not their internal components. Construction consumes those components; scrapping or plasma decomposition recovers material through explicit recipes. Satellites have finite operational lifetimes and accumulate as dead satellite inventory. Computing hardware and solar arrays can similarly accumulate damaged or retired inventory.

Provide repair, replacement, recycling and orbital landfill transportation recipes.

Bankruptcy and exhaustion of terrestrial funds are legitimate outcomes. Extraterrestrial assets and productive capacity remain available to the player.

## 12. Primary industrial pathways

### Lunar industry

The initial extraterrestrial manufacturing pathway centers on aluminum production.

Anorthite already in lunar inventory → alumina and retained residue/slag → aluminum metal, oxygen gas and other recovered forms → solar arrays, structures, spacecraft and electromagnetic launch infrastructure.

Research actual lunar aluminum extraction processes, reagent consumption, equipment mass, energy requirements, recovery rates and industrial throughput.

The lunar mass driver should create a major reduction in extraterrestrial transportation costs. Research conductor mass, structural requirements, acceleration, launch velocity, energy storage, duty cycle and operating efficiency.

Manufacture satellites and Cinderburn propulsion packages using increasing quantities of lunar materials. Earth-origin advanced components remain useful during industrial bootstrap.

### Atmospheric harvesting

Include the atmospheric scoop-diver architecture as midgame nitrogen infrastructure.

Every planet has a finite non-travel atmospheric gas account, with representative scoop-layer composition. Mercury has an exosphere; giant-planet envelope mass allocations remain estimates. Aerostat missions are post-MVP. Atmosphere plus remaining body inventory must equal total planetary mass.

The Earth scoop debits a finite named-gas inventory at the non-travel Earth-atmosphere accounting location and credits captured products at the scoop operating orbit. Earth surface mining remains unavailable. The atmosphere has no automatic refill; depleted gas cannot be harvested. Captured products then require delivery to a depot. Nitrogen is the strategic distinguishing output; oxygen is a useful coproduct. Both remain explicit physical inventories.

Use the existing scoop research. The current catalog references v1.0.2: 2,435.91 tonnes dry mass and 415.40-day operating-orbit payoff. Circular-depot delivery is a separate unresolved transportation cost. Resolve collection, separation, processing, drag compensation and delivery from the engineering model.

### Propellant depots

Propellant depots are constructed equipment providing processing, storage and refueling capabilities at their location.

Track the physical quantities of available propellant. Initial storage models assume effective long-term cryogenic management.

Support methalox, hydrolox, oxygen-based electric propulsion and future locally sourced propellants.

### Industrial replication

Local production of solar arrays, construction robots, factories, repair units, propulsion equipment and harvesters expands industrial capacity.

Increasing industrial closure reduces the need for imported terrestrial components until Earth purchases and launches become optional.

## 13. Humans, habitats and biomass

People and generalized biomatter are Items with physical composition and recurring support requirements. People are discrete and conserved. Their support recipes consume supplies and require information, services and habitat; they do not consume the person. Food production requires nitrogen gas, CO2 gas, water, nutrients, energy and growing infrastructure.

Habitats supply shared supported volume for people and biomatter. One million true believers accept minimal accommodation, one million rednecks require palace quality, and the ordinary population requires standard accommodation. Quality is a threshold; volume is additive capacity. Each group persists through transport and hibernation.

Hibernation consumes one awake person and produces the corresponding hibernating person in a hibernation chamber. Preservation keeps a chamber allocated and requires power/cooling. Reanimation requires a separate chamber and time, and restores the same conserved preference group. The reanimation chamber may arrive on another ship. Humans are conserved and colonies are stable on idle. The support requirement uses a theoretically closed support cycle, including wear replacement and trash recovery, before sending people. No survival penalty system is planned.

Biomatter is mass-valued living inventory with habitat and metabolic support requirements. Growth has explicit conserved inputs and living seed requirements. Manufactured minds for The Simulation Argument remain a separate category and cannot be substituted for conserved original humans.

The detailed pseudocode, first-pass recipes, habitat allocation and human-state specification are in [people-and-earth.md](people-and-earth.md).

## 14. Computation

Computing satellites are whole, purpose-specific inventory objects with fixed recipes. Their internal computing hardware may be modeled as mass-valued construction material, but installed hardware is not separately counted or freely reassigned.

| Inventory purpose | Result |
|---|---|
| Commercial AI satellites | Earth-serving computation, such as meme generation, serves finite resident demand and earns money while monetary exchange remains active. |
| Answer satellites | Compute the Answer to the Ultimate Question of Life, the Universe, and Everything for 42. |
| Neural hardware | Supports manufactured biological minds for The Simulation Argument. |

Each architecture has distinct construction and operating parameters. Conversion requires material recovery and remanufacturing, not a purpose switch. The Simulation Argument also requires biological minds and neural interfaces.

Answer satellites contribute to one cumulative calculation from any eligible location, including a solar swarm or nuclear-powered outer-system installation. Apply local physical operating limits before summing their output. The counter is ending-specific computation, never generic scientific progress, prototype qualification or an unlock currency.

Determine the workload scale from explicit hardware, energy and thermodynamic assumptions. The fictional question defines the ending, while physical construction and operation determine its achievable date.

## 15. Retiring money

Money Retired is an independent ending. All conserved residents must have their support met by delivered autonomous industry, including the inputs, repairs, replacement capacity, communications and transport behind that supply. Earth residents may stay on Earth while space industry exports what their local service infrastructure needs. Legacy economic flows and cash shortcuts must no longer be dependencies. Hibernation cannot shrink the target; wake-up support remains reserved.

After qualification, record the ending and retire cash pricing/shortcuts. Physical recipes and service requirements continue. No global-government takeover is required. Environmental and route restrictions remain physical operating constraints.

## 16. Engineering database

Physical research is an ongoing part of game development.

Organize engineering calculations, material properties, planetary inventories, recipes, transportation parameters and supporting documentation into separate research domains.

Populate numerical values from published engineering studies, scientific datasets, physical equations and existing research from the developer's blog.

Priority research areas:

| Domain | Required parameters |
|---|---|
| StarBarge | Stage masses, propellant, payload, launch expense, turnaround and refurbishment. |
| Earth economy | Resident needs, service baskets, legacy support, delivered information, physical dependency closure and bootstrap prices. |
| Lunar mineralogy | Mineral compositions, geographical distribution and total reserves. |
| Aluminum extraction | Plant mass, reagents, power, throughput and recovery fractions. |
| Solar arrays | Composition, manufacturing energy, specific power and operational lifetime. |
| Construction machinery | Robot and factory mass, production throughput and maintenance. |
| Mass drivers | Conductor requirements, structure, payload acceleration, energy and throughput. |
| Cinderburn | Aluminum/oxygen combustion, achievable Isp, feed system and dry mass. |
| Orbital transport | Delta-v, propulsion, refueling, landing and representative transit durations. |
| Atmospheric scoop | Existing design calculations, collection capacity, drag compensation and mass payoff. |
| Computing | Hardware composition, operations per second, power and cooling. |
| Biological systems | Elemental requirements, growth, support mass and preservation. |
| Planetary engineering | Atmospheric inventories, resource reserves and environmental modification. |
| Interstellar travel | Stellar destinations, solid angles, propulsion, transit and payload requirements. |
| Exotic technology | Fusion, artificial black holes and other physically motivated advanced equipment. |

Unresolved numerical parameters receive explicit TODOs. Research, calculations and focused developer questions progressively resolve them.

## 17. Scope

Implement the accounting foundation and commercial transport loop, then extend physical processing and transport to support the selected civilization endings, including Mars settlement and distributed computation.

The database includes NEAs, Mars and selected belt bodies. Do not restrict release scope to Earth–Moon or create destination achievements. Planet B requires actual human transport and sustainable habitat support; the release may implement a subset of the remaining endings. No progress-achievement system is required for MVP.

## 18. Design priorities

Mass Payoff should retain the immediate satisfaction of a clicker game while exposing the economic consequences of real physical constraints.

The ordinary player interaction is an investment, recipe or transportation service. Behind that interaction sits a consistent accounting system for mass, energy, equipment, location, transportation and time.

Exponential growth emerges from productive infrastructure manufacturing additional productive infrastructure. Industrial progress changes the scale of the player's economy until terrestrial launches, commercial revenue and eventually entire planetary bodies become comparatively small.

The ultimate score is the simulated date on which the player realizes each of civilization's possible futures.