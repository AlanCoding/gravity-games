# Explicit Earth production and growing Mars freight

Implemented for an established Mars base. `configureGrowingFreight` is an authored configuration using existing Location Targets, route Targets, purchases, filling policies and physical recipes. It creates no inventory and generates no upstream requests. In Play, choose **Routes → Create route → Earth–Mars growth setup**. The disclosure describes the Earth/route replacement before applying it. The current Mars production Target is retained.

## Configuration

- Earth receives an explicit `Grow` composition for robots, factories, power, cooling, launch pads, repair capacity, Starhaulers, boosters and their tanks/engines/airframes/computers. Raw inputs and buffers are enumerated. Existing Starhauler, booster and AI-satellite purchase policies are disabled; raw materials remain purchasable. No runtime dependency traversal.
- The orbital revenue route **Maintains 10,000 deployed AI satellites**, with eight concurrent carriers. Unlimited high-priority satellite exports starved freight in the first trial, so they were rejected.
- Earth–LEO uses one `Grow` composition: 100 t of critical cargo, 470 t LOX and 131 t methane. Combining them avoids independent unlimited fuel/cargo routes starving each other. This is apportioned across physical flights, not a single 701-tonne manifest. Gas travels in exact whole vessels.
- Critical cargo is electronics : polymer : copper : aluminum = **4 : 2 : 2 : 6** by mass. Aluminum was raised after the initial trial showed recurring depletion.
- The short-hop Earth–LEO shuttle has a 32-carrier cap; spare ships use a separate one-way ship-delivery `Grow` route. This is a declared capacity cap, not a fleet-scaling callback. It is not demonstrated sufficient for an arbitrarily large future city.
- LEO–Mars `Grow` repeats the critical-cargo composition. It requires at least **80 t actually loaded**, as well as 80 t available payload capacity. Exact tank/payload rules are unchanged.
- Mars–LEO empty return uses local propellant and a high safety fleet cap, matching the Mars outbound cap rather than remaining at 32.
- The prior special Mars freight-scaling helper is disabled for this configuration. The independent routes do not yet implement a pooled 60/40 effort scheduler.

The new `Schedule.minimumPayloadKg` is distinct from `minimumPayloadCapacityKg`. Previously, `full` could mean no more selected stock was available, even when the ship was almost empty. The explicit minimum prevents that. Route Target arrival accounting also credits a delivered carrier, but not a carrier returning to origin.

## Measurement

[Paired checkpoint results and charts](playthroughs/mars-growing-freight/README.md). No 25-year run, passengers or Planet B completion claim. `Reduce` remains a proposed subsequent cleanup, not part of this change.
