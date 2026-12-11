# Engineering values and assumptions

The material model combines sourced whole-body masses, stoichiometric mineral compositions and estimated process performance. Mineral proportions and equipment parameters remain provisional; exact mass accounting does not imply exact geological knowledge.

For readable material quantities, use [body inventories](body-inventories.md), [minerals and processors](minerals-and-processors.md), and [recipe reference](recipe-reference.md). For transport controls and payment conditions, use [excursions and contracts](excursions-and-contracts.md).

## Evidence policy and sources

`design-v0.1` means an original gameplay/engineering estimate, generally with a factor-of-three sensitivity envelope, not a statistical confidence interval. Some unknowns, especially geology, are much larger. Item BOMs, equipment performance, market prices, mineral distributions, interplanetary delta-v, and recipe times are **all provisional**, including those motivated by real literature. Composition balance is exact within the chosen abstraction; chemical/process feasibility is not implied by balance.

Source register (consulted December 3–4, 2026):

| ID | Source | Used for / limits |
|---|---|---|
| planetary-facts | [NASA planetary fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) | Rounded gravity and heliocentric distance anchors; inverse-square solar scaling. These do not validate accessible reserves or routes. |
| mars-facts | [NASA Mars facts](https://science.nasa.gov/mars/facts/) | Mars environmental context. Initial material quantities and processed nitrogen availability are estimates. |
| lunar-feed | [NASA lunar regolith composition presentation](https://ntrs.nasa.gov/api/citations/20240012057/downloads/MST_2024_KY_v1.pdf) | Oxygen-rich oxide feed motivation. Simplified highland mix is our own anorthite/silica/iron-oxide abstraction, not a measured regional assay. |
| bennu | [NASA Bennu sample analysis](https://www.nasa.gov/solar-system/surprising-phosphate-finding-in-nasas-osiris-rex-asteroid-sample/) | Carbon/nitrogen, hydrated minerals and phosphate motivate a volatile-bearing feed. Chosen recovery percentages, Cu content, and whole-body extrapolation are assumptions. |
| psyche | [NASA Psyche overview](https://science.nasa.gov/solar-system/asteroids/16-psyche/) | Metal-rich mixed body motivation; no pure-metal core assumption. |
| ceres | [NASA Ceres facts](https://science.nasa.gov/dwarf-planets/ceres/facts/) | Water-rich destination motivation; local 25% recoverable feed is an estimate. |
| scoop-v1.0.2 | Sibling `atmo-scoops/docs/V1_0_2.md`, clean at commit `7ba1b1fb8e600bc9fa0893f03f28ed7102da3816` | 2,435,910 kg dry mass, 415.40-day operating-orbit payoff, 104.68 MW bus. Net daily liquids derived as mass/payoff. Element split and itemized construction BOM are ours. Circular-orbit product delivery remains unsolved in the source. |

Engineering extrapolations remain distinct from measured values. The scoop result describes a conditional model, not a demonstrated spacecraft.

## Material and process semantics

Inventories use kilograms or integer equipment units with a defined unit mass. Every mineral has a name, formula and elemental composition. Forsterite/fayalite and enstatite/ferrosilite represent distinct endmembers rather than one generic olivine/pyroxene composition. Water ice, ammonia ice and atmospheric gases retain their own species identities. Native elements are valid natural mineral stocks.

Each recipe row describes one batch. Power and heat are rates while it runs; processing time determines energy consumption. Multiple batches scale demand, while installed equipment limits total throughput. Construction consumes ingredients but uses rather than consumes the builder. Intermediate species such as alumina, calcium/silicon residue and slag remain real inventories.

Each location has one inventory initialized with its share of the body's materials. Processing consumes those entries directly, and products return to the same inventory. There is no separate natural stock, extraction credit or shared body pool. The two lunar locations partition initial mass without duplicating it; the present equal split of solid minerals is provisional. Process products, waste, shipments and external transfers remain in the conservation ledger. Earth purchases are inputs sourced through the unique EarthEconomy Item. Atmospheric harvesting debits the finite Earth-atmosphere gas inventory; Earth's interior remains unmineable.

Items identify physical forms; elemental composition is metadata. Recipes distinguish exact-form inputs from pure-element selectors. A selector can combine multiple 100%-pure forms, but cannot consume the element fraction of a compound or equipment. Outputs specify forms. Pure aluminum slag is an MVP approximation, while mixed mineral slags retain their constituent elements. Graphite, diamond and amorphous carbon are separate entries even though all are 100% C.

Equipment in transit or damaged does not supply local capacity. Retiring equipment becomes damaged inventory of the same physical composition; aggregate repair replaces material and retains the displaced mass as residue. Recycling retains unrecovered matter instead of deleting it. The energy-intensive recovery recipes are simplified models, not claims of practical perfect separation.

## Power and computing

Solar output uses averaged local illumination. There is no darkness-scheduling subsystem. Recipe heat currently approximates electrical input; process-temperature and exothermic corrections remain engineering uncertainties.

Satellites are self-contained whole objects with fixed purpose. Their internal arrays, computing material and radiators are not simultaneously available as loose stock. AI hardware earns commercial revenue; dedicated answer hardware accumulates computation only for 42. A purpose change requires recovery and remanufacturing. Independent answer installations contribute from solar or nuclear-powered sites.

## Whole-body resources

Body masses and their source links are listed in [body inventories](body-inventories.md). Asteroid masses derived from JPL gravitational parameters use M = GM/G and are rounded to avoid fictitious observational precision. Integer accounting preserves small inventory changes even at planetary scales.

The modal proportions are approximate, particularly poorly sampled interiors, Phobos and the gas-giant interior. A body ledger nevertheless includes its full mass; uncertainty changes the estimated composition, not whether there is a hidden uncounted remainder. Surface conditions can constrain operating equipment, but no arbitrary deposit refill or depth-unlock system creates additional resources.

Lunar water is assigned to the pole; other starting material is provisionally split equally between the two explicit lunar locations. Each kilogram belongs to one location inventory. Refining these initial proportions must preserve the whole-body total. Large changes in body mass eventually affect gravity and transportation, even though mining is operationally simple.

## Transport values

Earth launch uses a staged operation with a booster, StarBarge and pad. The draft propellant loads total 1 million kg methane and 3.6 million kg LOX. Separate tanks store and supply these materials. Operations can explicitly acquire input shortfalls from actual local offers; gas contents and reusable tank shells remain accounted separately within filled Items; whole-vehicle refurbishment is a separate aggregate operation.

Orbital leg fuel depends on spacecraft dry mass, cargo and remaining propellant. Return legs, landing thrust, transfer stages and capture requirements are explicit. Solar-electric thrust depends on available power and imposes a time limit beyond impulsive delta-v estimates. Mars atmospheric braking requires compatible spacecraft. Surface haul is a simple movement operation that occupies its vehicle and carries a finite payload.

Each driver delivery destination requires its own launch speed and capture/insertion model. An ideal tangential launch from a spherical nonrotating Moon to a 100 km apolune gives about 1,703 m/s launch speed, 23.0 m/s circularization and 56.5 minutes flight, using [NASA lunar constants](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html). This omits finite ramps, rotation, terrain and targeting margins. L1/L4/L5 need three-body trajectories; [NASA's Earth–Moon libration-point overview](https://ntrs.nasa.gov/api/citations/20140003573/downloads/20140003573.pdf) defines those locations. LEO and Saturn orbit require explicit capture, not a flyby.

## Numerical reference cases

- A 10-tonne/day anorthite extraction stream yields alumina containing about 1.75 tonnes/day of recoverable aluminum at 90% recovery. The downstream alumina and residue processors need their own throughput and energy; they are not included for free. A 5 MW extraction plant requires about 55.6 tonnes of averaged-output solar arrays at the lunar equator and 25 tonnes of radiators, plus its 50-tonne plant mass.
- The draft 2.4 km/s driver at 1,000 m/s² is 2.88 km long. Launching 1,000 tonnes of packages per day takes about 47.6 MW average electrical input at 70% efficiency. Package throughput includes cargo, positioning craft and propellant; useful delivered mass payoff depends on destination and capture.
- A 50-tonne cargo on a 120-tonne StarBarge needs approximately 117 tonnes of propellant for a 1.9 km/s leg. This is a leg calculation, not a complete Earth–Moon service budget.
- The scoop model gives 5.86 tonnes/day of net liquids and 415.4 days operating-orbit mass payoff for 2,435.91 tonnes dry mass. Nitrogen is the strategic output, with oxygen coproduct; depot pickup adds transport requirements.
- At the assumed computation performance, 10^34 operations in one year needs about 3.17×10^14 kg of answer-computing hardware and 6.34×10^16 W before cooling/communications. The workload is fictional, while its hardware, construction and operating requirements set the physical completion date.
- NASA payouts are fixed offers based on estimated reference missions. Reference costs must include launch share, transfer/capture hardware, fuel, refurbishment and expendables. A reward of three times reference cost does not guarantee profit for the actual mission.

## Atmospheres and service waste

All eight planets have finite atmospheric inventories, documented with sources and uncertainty in [atmospheres.md](atmospheres.md). The existing Mars/Venus gas quantities belong to those accounts, not a second surface stock. Jupiter/Saturn/Uranus/Neptune envelope fractions are scenario estimates; their atmospheric and deep bulk budgets sum to published full-body masses. Mercury's exosphere is an illustrative small finite budget below the source's approximate upper bound. Scoop-layer proxies are not solved vertical composition profiles, and neither source availability nor gas density implies a valid capture mission. Aerostats are post-MVP.

Services retain their consumed material as a mass-weighted trash mixture in the delivery location. EarthEconomy supplies a separate calibrated legacy landfill stream through its explicit source exception. The annual generation anchor and estimated retained stock are distinct; see [Earth quantities](earth-baseline.md). Retired legacy production emits no additional trash or CO2. Plasma recovery returns elemental-ish physical forms with matching elemental mass, using a separate plant, power, cooling and time. The initial 100%-recovery separation model is an engineering assumption; any future recovery losses remain physical residue. See [trash-and-plasma.md](trash-and-plasma.md).
