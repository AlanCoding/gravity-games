# Developer engineering research backlog

Status: a first short research and estimation pass now supplies an executable catalog; see [database notes](database.md) for sources, calculations, and coverage. The investigations below remain deeper validation tasks, not completed engineering studies. Values in the specification remain provisional. Start with existing local engineering work, then verify against primary papers, mission documentation, and scientific datasets; record exact versions and access dates. Blog summaries can guide discovery but should not substitute for the underlying calculation.

This is development work to source game parameters, not a player-facing research system. Player capabilities come from inventory; selected designs use specific physical prototype tests. Computation for 42 is dedicated to that ending.

## Deliverable contract

Each task produces a domain note under `planning/mass-payoff/research/` and a reviewed parameter table for eventual code ingestion. Every row needs: parameter ID, value, SI unit, applicable environment/technology, source URL or repository path and revision, equation/derivation, uncertainty bounds, and status. Separate measured values, engineering extrapolations, fictional constraints, and balancing assumptions. Include one worked example and a low/base/high sensitivity case. Record unresolved contradictions as TODOs; never invent a source for a convenient number.

| ID / priority | Investigation and required outputs | Acceptance / downstream use |
|---|---|---|
| R1 / first | StarBarge: reusable stage and booster masses, payload and propellant, Isp/thrust, ascent losses, tank limits, lunar landing/return feasibility, pad mass/throughput, turnaround, refurbishment and recurring cost breakdown. Derive cost/kg from physical inputs, operations and utilization. | One Earth delivery and one feasible cislunar mission fully account for mass, fuel, time, and expense; unblock M2/M3. Treat vehicle as fictional design informed by real engineering, not an unqualified claim about a current launcher. |
| R2 / first | Earth purchases and markets: material/component prices, annual supply capacities, commercial satellite Item supply and delivery revenue, resident information/service functions, civon basket, legacy-flow replacement and lifetime/replacement demand. | Finite procurement and replenishment can fund a reference bootstrap; clearly distinguish ten initial customer satellites and the 1 Gbit/s information benchmark as design assumptions; unblock M2/M6. |
| R3 / first | Lunar mineralogy/refining: full-body masses and named-mineral partitions, with equatorial/polar distinctions where useful, anorthite composition, separation and extraction processes, reagents, plant minimum mass, recovery, waste, power and thermal budgets. | Elementally balanced process chain with credible equipment throughput and reagent replenishment; location material inventory cannot be spent twice; unblock M4/M5. |
| R4 / first | Industrial replication: solar-array composition/specific power/irradiance/lifetime, robots, factories, storage, repair units, radiator mass/temperature, advanced imported components, minimum plant size; plasma recycling and separation losses. | Dependency graph identifies missing closure inputs; one complete replication cycle includes energy, heat, wear and imports; unblock M4/M5. Universal recycling must not imply costless perfect separation. |
| R5 / first | Route graph: directed delta-v, orbital-plane assumptions, transfer times, landing/ascent/entry requirements, reusable fuel planning, depot storage/cryogenic power, payload tolerances and packaging. | Valid reference outbound/return missions and invalid-route fixtures; document why a vacuum equation cannot replace launch staging or landing models; unblock M3. |
| R6 / next | Mass driver and Cinderburn: launch velocity, acceleration and length, conductor/structure/storage masses, efficiency/duty cycle, payload unit, Al/LOX chemistry and Isp, feed system, dry mass, correction/insertion burns and disposal. | Worked surface-to-orbit delivery closes mass/energy and includes spacecraft+propellant in accelerated package; compare delivered mass payoff against chemical launch; unblock M5. |
| R7 / next | Scoop-diver: inspect existing design revision, dry mass and ancillary infrastructure, gas collection/composition, LOX/LN2 recovery, drag compensation, power/cooling, depot transfer and maintenance. | Reproduce the 415.4-day v1.0.2 operating-orbit reference and separately solve delivery to a circular depot; no double counting harvested gas also consumed as propellant; unblock M6. |
| R8 / start early | AI versus scientific hardware: composition, ops/s/kg, operations definition/precision, J/op, cooling and temperature, lifetime, fabrication dependencies, communications needs, scale limits. Propose 42 workload alternatives. | Full energy/work/mass budget at endgame scale; prove representation remains finite and discrete counts valid; show Earth markets cannot alone trivialize 42 under proposed balance; unblock model numeric choices and M7. Workload is explicitly a design choice, not a measured scientific constant. |
| R9 / Planet B and later endings | Prioritize Mars habitation and human transport for Planet B, then biomass/hibernation: population baseline, elemental basis, life support, shielding, viable ecosystem seed, Earth biomass measurement basis, preservation and transport. | Conservation/support model and explicit speculative assumptions for other endings. |
| R10 / after MVP | Planetary/outer-system resources, terraforming inventories, interstellar destinations and solid-angle coverage, propulsion, fusion/black holes, environmental restrictions. | Distinct feasible allocation paths for later endings; separate fictional limits such as black-hole acceleration from derived physics. |

## Local research entry points

The scoop v1.0.2 snapshot is already incorporated as recorded in [database.md](database.md). The other entries are candidate references to investigate. Read each repository's instructions before doing work there; this task changes gravity-games only.

- `atmo-scoops/` sibling repository, paired with `AlanCoding.github.io/concepts/atmospheric-scoop-divers/index.html`: validate the catalog snapshot and trace delivered nitrogen performance through the source model and pickup mission.
- `Lunar-Catcher-Launcher/README.md`, `sling_launcher/README.md`, and `llo_catcher/README.md`: candidate input to R5/R6. A sling or catcher is not automatically equivalent to an electromagnetic launcher; record architecture differences before reusing results.
- `Lunar-Catcher-Launcher/sling_launcher/publication/payoff.json`: inspect payoff definitions and assumptions before comparison with Mass Payoff.
- `gravity-games/planning/beanstalk-conductor/sustainability/`: possible reference for transport accounting, not a substitute for this game's physical models.

## Next research order

1. Validate StarBarge launch/return/refurbishment and market inputs against the first commercial scenario (R1/R2).
2. Refine the full-body mineral composition models: conserve total mass while replacing approximate layer/mineral fractions with defensible estimates (R3). Close lunar manufacturing chemistry and trace-material dependencies (R4).
3. Solve destination-specific delivery to LLO, Earth–Moon L1, L4/L5 and LEO, including catchers or payload propulsion (R5/R6). The ideal LLO calculation is a reference, not a qualified route. Stored mass is uncapped; capture throughput and stationkeeping are physical constraints.
4. Validate scoop nitrogen output and depot pickup separately from operating-orbit payoff (R7).
5. Test computing hardware, cooling, communications and workload scale (R8) alongside the numeric representation work. The workload is distributed across eligible fixed-purpose satellites; no separate science system is needed.
6. Use low/base/high sensitivity cases to prioritize remaining uncertainty. Keep assumptions visible and replace numerical guesses without inventing gameplay gates.

Timing validation must report calendar dates from 2027 and justify construction, replication and transit durations; do not fit rates to a play-session target. Use averaged solar duty factors. For Earth launch, calibrate actual propellant input offers and containment rather than a recurring launch payment and parameterize aggregate whole-vehicle refurbishment. Scientific work is distributed across locations; investigate local power/cooling and solar/nuclear options, not a mandatory central computer.

For a fusion prototype program, estimate separate A/B/C/D construction masses, fuel/power/thermal budgets, useful outputs and qualification operations. Early designs can be functional and inefficient; the mature design may use less mass. Mark speculative assumptions explicitly rather than presenting proposed fusion performance as demonstrated engineering.

Verify primary-source total masses for every added body, then make explicit estimated mineral partitions that sum to those masses. Research contract reference missions including rideshare launch allocations, intermediate propulsion and capture costs; fixed payment must not depend on actual wasteful spending. Saturn arrival orbit and capture remain engineering work.

Population research starts from the [human specification](people-and-earth.md): preserve human identities, balance food/N2/CO2 metabolism, engineer hibernation separately from reanimation, and model habitat support shared with biomatter. Atmospheric scoop research must preserve the finite Earth gas ledger and account for density changes rather than assume fixed throughput until exhaustion.

All-planet atmosphere refinement: separate finite envelope mass estimates from scoop-altitude species, density and hardware constraints. Improve giant-planet inventory fractions and Mercury's exosphere before treating them as quantitative mission inputs. Aerostat stations and transfers are post-MVP. Refine plasma separation/recovery and wet service-trash handling while preserving complete elemental accounting.

## Earth inventory and stable support

Use [Earth quantities](earth-baseline.md) as the initial baseline and provenance register. Next tasks:

- Reconstruct retained global landfill from historical municipal disposal, gas/leachate losses and recovery. Separate cumulative stock from annual generation, and municipal refuse from construction/industrial waste. Produce a range and elemental mixture; replace the current rough 40-equivalent-year assumption.
- Refine EarthEconomy dry in-use capital and its composition-preserving retirement outputs. Exclude people, existing landfill and separately initialized equipment.
- Tie gross CO2 emissions and waste to the production actually displaced. Add signed atmosphere/biosphere exchanges for a realistic net concentration trend; do not equate gross emissions with net accumulation or all waste with the wet service recipe.
- Refine the [Earth/Mars rate examples](support-reference.md), then prove startup and periodic maintenance using actual batches, buffers and wear cohorts. Include panels, robots, food, gases, water, services, repair and all residues. Show starting machinery, required rates and replacement capacity. Identify any make-up feeds and autonomous transport dependencies explicitly. This investigates stable operation, not survival penalties or a qualification timer.
