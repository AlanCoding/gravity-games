# Lunar exports, Island Three, heliocentric computation and Mercury

## Electronics: resources versus throughput

A location does not make an identical fab faster. The present fab recipe produces
1,000 kg/day, provided inputs, services and capacity are available. Location affects
how many fabs can be built and supplied. Copper, carbon, phosphorus, precision
machinery and power can constrain that expansion.

The electronics bill previously consumed 5% phosphorus. That was an unjustified
bulk-material burden for a dopant. It is now 40% silicon, 24.99% aluminum, 20%
copper, 15% carbon and 0.01% phosphorus. The 100-ppm phosphorus bill is an authored
aggregate allowance, not a measured modern-electronics bill. Semiconductor purity,
process chemicals, yield and device generations remain deliberately abstracted.
The fab's throughput has not been increased.

[NASA's lunar solar-array material study](https://ntrs.nasa.gov/api/citations/20060004126/downloads/20060004126.pdf)
identifies silicon, aluminum and glass as useful local feedstocks and explicitly
considers exporting lunar arrays for satellites and solar-electric vehicles.
That supports the game's lunar PV/radiator route; it does not demonstrate an
advanced-chip supply chain using only lunar resources.

[Ordinary-chondrite copper research](https://www.sciencedirect.com/science/article/pii/S0032063320303056)
reports 70–100 ppm copper in H-chondrite parent material, distributed among phases.
The new **chondritic copper feed** uses 100 ppm with 90% recovery and explicit
retained tailings. Body inventories use this mixed feed rather than free pure Cu.
Applying one proxy feed to several asteroid classes is an MVP approximation, not
an ore survey or a claim that all their material is H-chondrite rock.

At the game's common 10 tonnes/day feed throughput:

| Feed | Authored copper grade | Recovered Cu/refinery/day | Refineries supplying one 1-t/day electronics fab |
| --- | ---: | ---: | ---: |
| Lunar trace copper | 5 ppm | 0.045 kg | 4,445 |
| Chondritic feed | 100 ppm | 0.9 kg | 223 |
| Martian copper-bearing basalt | 200 ppm | 1.8 kg | 112 |

These are game-recipe comparisons. In particular, the Martian grade is not a
confirmed mineable deposit. Concentration, selective processing and delivery cost
matter more than total planetary abundance. Asteroids offer a plausible copper
supply branch; imported copper remains a sensible lunar bootstrap strategy.

## New transport content

- **CargoCanister**: 100 kg aluminum container. Lunar sling packages are capped at
  3 tonnes total; rail packages at 10 tonnes. Payload acceleration limits apply.
- **OrbitalCatcher / OnlineOrbitalCatcher**: 700-t receiver before commissioning.
  Capturing a package reserves receiver capacity, consumes orbital oxygen for
  momentum repayment, and consumes electricity/cooling at both ends. No free
  repeated capture. Canisters arrive as ordinary inventory.
- Catcher calculation uses the existing ideal 100-km LLO trajectory plus a
  100 m/s insertion margin, 3 km/s exhaust and 60% conversion efficiency.
  This combines provisional assumptions with the repository's catcher studies;
  it is not a reproduction of the separate 30-km catch / 120-km retreat scenario.
- **LunarIonTug**: fixed 3 MW / 100 N / 2,500 s Isp configuration, lunar-made arrays
  and radiators, aluminum tank and shield, existing precision drive/airframe.
  300-t oxygen capacity. Nominal payload 200 t; the Mercury-orbit leg admits only
  about 40.4 t at the authored delta-v. Oxygen ion propulsion remains speculative.
- Added LLO↔heliocentric compute and LLO↔Mercury orbit legs. The tug cannot land.
  Mercury uses a separate chemical lander. Finite thrust contributes travel time;
  power is capped at the spacecraft rating even near the Sun.

The Mercury envelope is intentionally conservative and is not a propagated
low-thrust trajectory or gravity-assist optimizer. Thermal qualification, landing
site illumination and radiator performance near Mercury need better treatment.

## Mercury resource correction awaiting approval

[NASA's MESSENGER surface results](https://science.nasa.gov/photojournal/major-element-composition-of-mercury-surface-materials/)
distinguish the measured silicate surface from Mercury's metal-rich bulk interior.
The existing game inventory exposes the bulk metal core at the surface. Before
claiming a credible Mercury mining outcome, separate inaccessible core material
from mineable crust, conserving the body's full mass. This logical refactor was
asked for approval under AGENTS.md; it is not silently included in this change.

## Strategies and proof boundary

`configureExpansionWorkflow` configures ordinary Targets, Routes and paid supply
policies. Three UI template buttons expose these configurations. They branch from
the lunar industry strategy, rather than granting stock or running hidden jobs.

1. **Island Three**: build a receiver and orbital industry; export lunar bulk;
   continue orbital growth; at 100 million orbital robots unlock two hulls and
   then commission two habitats. The gate is a provisional growth safeguard.
   Nitrogen/oxygen supply remains an unresolved enormous import requirement.
2. **Heliocentric 42**: assemble lunar-array ion tugs in LLO, produce scientific
   satellites and export them to a heliocentric operating location. Imported
   precision components seed construction; these are not all-lunar spacecraft.
3. **Mercury**: send a construction/propellant/lander seed to Mercury orbit, then
   use a separate Frostfire service to the surface. Surface growth is configured,
   but no Mercury resource-return/export chain has yet been demonstrated.

Prepared engineering tests validate actual catcher arrival, ion cargo arrival,
Mercury-orbit fuel feasibility, element balance, and producing two hulls in one
batch. The hull test explicitly supplies a late-industry fixture and completes
that batch; it is NOT a normal-start playthrough, upkeep simulation, inhabited
habitat or victory. No end-game success should be inferred from those tests.

## Location services and utilization

Location pages now have **Services & utilization**: current production/consumption,
recent mean rates, power imports/exports and equipment busy fractions. Sampling is
once per simulated day, accumulated into 13 thirty-day buckets. It stores scalar
sums per location/item type, never one record per robot or batch.

The rolling window contains approximately 360–389 days. Utilization is busy-unit
samples / owned-unit samples, so changing fleet sizes are weighted correctly.
Idle actors remain in the denominator; passive solar panels aren't misleadingly
presented as idle machinery. Short processes between samples can be missed. This
is labelled sampled utilization, not exact integrated work or annual energy.

On the year-23 lunar checkpoint, 365 census calls took about 0.54 ms/day and the
history occupied 27 KB. This measures the history function alone, not the game
loop. Runtime scales with locations and distinct inventory/batch types, not units.

## Follow-up boundaries

- Complete orbital seed transport before increasing the Island Three ambition.
- Manufacture/recover canisters locally; an aluminum-recovery recipe is still useful.
- Qualify Mercury crust, thermal environment and a material return service.
- Add explicit nitrogen delivery/filling chain for the two enormous atmospheres.
- Tune growth targets from actual bottlenecks; avoid reserving a whole habitat
  before the industrial base can afford it.
- Do not use earlier saves' pure asteroid Cu as evidence for the new ore model.
- No inhabitant migration or complete self-supporting Island Three demonstrated.
