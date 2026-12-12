# Beyond Mars: services, vehicles and objective workflows

## Implemented in this iteration

- Play has global **Map / Routes / Processes / Automations / Services / Goals** navigation. Location and Item views are reached from the map, inventory and location links. Processes lists actual work and eligible automatic processes. Target controls and reservations live under Automations, alongside the workflow.
- Automations exposes the Planet B preset, an import-led freight adjustment, a separate scientific-compute strategy, and a conjunction-condition template. Presets configure existing models; they grant no inventory or cash. The scientific strategy is a starting strategy, not an end-to-end proof of the Answer ending.
- `ServiceLink` transfers power between a qualified orbit/surface pair. The source loses power; the destination receives converted power. Transmitters and receivers are built, shipped and commissioned Items. Their connection materials are in their bills; no PowerDistributionNetwork Item was added.
- `intelligence` is a service in **tokens/s**. No AI models or tokenizers are tracked. A GPU cluster contains 1,000 kg of AI compute, rack material and communications electronics. An online cluster provides 1 million tokens/s and has a 201 kW electricity/cooling baseload. Stored clusters provide nothing. Commercial AI satellites provide the same capacity with their existing integral solar/thermal equipment.
- Local process claims reduce available intelligence. The remaining GPU-derived tokens are exported to the Earth economy and paid continuously. Humans supply 1 token/s each but their capacity is not itself sold. The exchange rate preserves $500,000/day per fully exporting commercial satellite. Token rates, human equivalence, communications and prices are authored MVP assumptions. Tokens are a flow, not stored cargo. There is no bandwidth/latency simulation yet.
- Only construction of Sol Invictus and power transmitters initially requires intelligence (100 tokens/s per rated batch). Existing Mars production and ship repairs do not suddenly acquire uncalibrated token requirements. Broader adoption remains gradual.
- Sol Invictus now operates through the normal excursion/route system. Its fixed onboard solar supply, oxygen propellant, rocket equation, finite burn duration and capture budget apply. It can only use qualified vacuum legs; no surface launch/landing.
- A Route can now select `JourneyPlan.mode = MassDriver`. The qualified operation is lunar equator → LLO, with a Cinderburn arrival stage. The same Target loading, finite completion and fleet limits apply. Package mass includes stage and insertion fuel, launch electricity/cooling is occupied during charging, and fragile cargo is rejected. Arrival capture is never free. The one-off operation uses the same quote.

## Route, Target and Workflow

Keep the Route model. The code currently names its persistent interface `Schedule`; changing that identifier is unnecessary for this feature set.

- **Target:** desired composition, Grow/Maintain/Once/Reduce/Reserve/Gate behavior, progress and completion condition.
- **Route:** origin, destination, transport mode/vehicle, departure rules and concurrent fleet limit, with one Target.
- **Workflow:** dependency links between Targets, including location-owned and route-owned Targets. Parallel roots and fan-out are supported.
- **Flight:** a committed transport execution with its own manifest and arrival time.

There is no additional saved multi-route journey/controller. A two-leg strategy is two Routes coordinated through Targets. A conjunction node is an existing Gate Target with a `Window` condition (period, offset, before, after, notBefore). Completion is a latched signal; it does not guarantee that every downstream departure remains inside the window. Ordinary route departure physics still applies after the signal.

## Physical assumptions and qualification boundaries

### Copper and solar numbers

The previous **3.5 years** was derived from this game's copper recipe and refinery bill, not an established claim about Martian industry. A refinery processes 10 tonnes/day of the authored low-grade ore and yields 1.8 kg copper/day. Its own bill embodies about 2,300 kg copper, including electronics: 2,300 / 1.8 ≈ 1,278 days. This omits other reproduction costs and is not the doubling time of a complete settlement. The ore-processing throughput and 5 MW load remain provisional and unchanged in this run.

Two different comparisons should not be conflated:

- **Solar specific power:** the game uses 200 W/kg = 200 kW/t at 1 AU, before location averaging. Mars uses 0.3 availability at 1.524 AU: **25.83 kW/t** of stored-design array mass, or about **25.08 kW/t** including the 3% commissioning material mass. Thus 25 kW/t is close to the game's average installed Mars solar output. Full supporting industry is additional.
- **Ore-processing energy:** the game copper recipe uses **12,000 kWh/t ore**. The Cerro Verde report's **20–25 kWh/t** describes ore concentration. 12,000 / 25 = 480, but concentration of commercial ore and complete recovery from dilute basalt are not equivalent processes; this ratio is not evidence that the game must be 480 times too pessimistic. [Cerro Verde technical report](https://www.sec.gov/Archives/edgar/data/831259/000083125922000009/a2021trscerroverde-exhibit.htm).

More imports are a reasonable strategy under these authored costs. The current run changes freight configuration, not mineral yield, refinery power or material bills.

### Solar-electric tug

Sol Invictus has 45 t dry mass, 200 t rated payload, 100 t oxygen capacity, 2,500 s Isp, 3 MW peak solar and 100 N rated thrust. Its radiator bill increased from 5 t to 10 t: rated jet power is 1.226 MW, leaving 1.774 MW to reject, which exceeded the old 1 MW radiators.

The gameplay envelope derates power/thrust by the poorer endpoint sunlight, charges 1.5 times the corresponding chemical-route delta-v for spiralling, and adds burn time to the coast time. These margins are not an orbit integration or a guarantee of a feasible trajectory. Return fuel is carried when requested. Oxygen-ion performance at this scale is speculative. For comparison, NASA's NEXT xenon thruster demonstrated 237 mN at 6.9 kW and 4,190 s Isp; that supports the general power/thrust scale, not this ship's oxygen propulsion or trajectory. [NASA NEXT performance paper](https://ntrs.nasa.gov/archive/nasa/casi.ntrs.nasa.gov/20080012739.pdf).

### Power links

A transmitter handles 10 MW electrical input; a receiver handles 8 MW incident beam power. Each conversion stage is provisionally 80% efficient: 10 MW withdrawn → 6.4 MW delivered, 2 MW source heat and 1.6 MW receiver heat. Hardware, available source power and both cooling budgets limit transfer. Multiple links share capacity in list order. Existing local process claims and the resident operating budget precede export, including the gap between living batches. Strict human-support installation targets still require their authored local arrays and radiators; beamed power does not waive that independence requirement. Received power is not re-exported, preventing circular amplification.

The initial links are LEO → Earth, Mars orbit → Mars, and LLO → either lunar surface location. These represent aggregate site-scale coverage. Beam apertures, visibility, geographic receiver distribution and atmospheric propagation need qualification before broader locations are enabled. The 64% figure is an authored conversion assumption, not demonstrated end-to-end orbital efficiency. [ESA's wireless power demonstration](https://www.esa.int/media/wireless-power-from-space).

## Next objective work: concrete options

1. **The Answer / Convergent Instrumentality:** the new workflow grows Earth shipping/production, prioritizes worn-ship repair, and deploys a 2:1 mixture of commercial and scientific satellites. Revenue remains distinct from scientific operations. At the current 10^34-operation threshold and 10^15 operations/s per scientific satellite, a constant fleet would require about **3.17 billion satellites for 100 years**, ignoring wear. This clearly needs a deliberate megastructure/large-compute content pass or a revised fictional workload; the preset alone does not make the objective balanced.
2. **Lunar industry and mass-driver export:** use a lunar production Target for Cinderburn stages and mined products, a Once seed Route, and a Grow mass-driver Route to LLO. The next useful preset should add return/recovery of spent stages and a solar-electric onward Route. Larger-scale capture infrastructure and surface destinations require additional profiles.
3. **Orbital power business:** power delivery works physically, but Earth does not yet buy delivered MW. Add an explicit authored electricity tariff/export contract rather than paying twice for ordinary site power. A workflow could grow arrays, radiators and transmitters in orbit while building receiver capacity on Earth.
4. **Other habitation endings:** retain Items, location-qualified habitat bills and ordinary support processes. Venus, outer-system and interstellar objectives lack sufficient transport/environment/habitat content; don't add completion buttons or pretend they are currently playable. Prioritize one authored objective path at a time.

## Allocation correction discovered during the continuation

At year 77.02, human preparation was blocking electronics with “Missing Cu” despite more than four million kg available. Maintain checked the entire location reserve against a single process’s fair-share allowance. The corrected check counts the stock outside that allowance toward the site reserve. A regression test fails on the old code and passes on the fix; the saved Mars state immediately admits a 38,000 kg electronics batch after the correction. The existing run resumes at that checkpoint; this is a recorded model revision, not an independent fresh 100-year replay. Mineral recipes and growth ratios are unchanged.

## Deferred cleanup

Supply/filling policies still sit outside the workflow graph; their target gating is visible in the configuration. Legacy Instructions and LocationItem defaults coexist with location Targets. Consolidating those editors and eliminating obsolete controller paths remains worthwhile, but this iteration does not silently remove working strategies. Automatic whole-output reservations remain visible data and remain outside the workflow.

No old-save migration, commits, pushes or server starts are part of this work.

## Final 100-year findings

See the [completed campaign report](playthroughs/workflow-import-led-100y/README.md). The next support fix should author stored habitat/service-robot outputs alongside their online versions, deliver a real biological seed through a Route Target, and allow the existing whole-unit reservation mechanism to fund eligible Maintain demand. These preserve direct location inventory targets; they do not require hidden recursive upstream requests. None of these follow-up fixes has been applied in this iteration.
