# Two-route Mars supply and station refueling

The Mars service configures ordinary Earth → LEO and LEO → Mars surface schedules. Each maintains its own destination inventory target; the upstream buffer does not count inventory already on Mars. LEO additionally receives dry Frostfires and contained hydrolox for departure. Purchasing and filling remain standing supply policies. The helper defaults to full-load departures; the playthrough changes these through ordinary route settings to weekly Earth departures and daily transfer departures. A full-load rule can wait indefinitely for a missing selected item even when most of the payload is ready. The fixed prefill only populates configuration; it grants no inventory. The campaign also maintains an Earth oxygen purchase buffer of 9,085,728 kg: 32 transfer loads plus one staged Earth launch. Market delivery uses existing compatible storage; this is a normal paid supply policy, not a new fuel mechanic.

## Inventory and tanks

A route row naming a fluid measures kilograms of that material inside compatible filled tank Items. Destination stock and inbound exact cargo both count, including remainder tanks. Different phases remain different Items: oxygen gas is not liquid oxygen.

The loader chooses actual whole tank Items from the origin. A target may be exceeded by one vessel because a tank cannot be split in flight. Payload mass includes both shell and contents. Exact excursions still specify exact tank Items. Recurring-route selectors also offer the material inside locally present tanks.

Departure quotes already used the same contained-material inventory calculation. Departure removes the exact cargo first, then withdraws propellant from the remaining local tanks into the spacecraft's fixed integral tanks. Empty shells remain at the origin; the pool retains at most one remainder per design/material. The fuel ledger moves with the flight and is accounted for after consumption. Cargo tanks do not expand the spacecraft's propellant capacity.

A schedule protects its still-needed, transportable fluid cargo from being burned by its own departures. This does not give its desired future stock ownership against every unrelated higher-priority consumer. LEO is treated as an ordinary inventory Location with abstract station storage; there is no added docking or installation requirement for refueling.

## Current physical envelopes

| Route and craft | Cargo allowance |
|---|---:|
| Earth → LEO, Starhauler | 100,000 kg |
| LEO → Mars orbit, Frostfire | 49,091.327 kg |
| LEO → Mars surface, Frostfire | 2,568.083 kg |
| LEO → Mars surface, Starhauler | Infeasible even empty |

The direct surface route charges 10.1 km/s: 6 km/s transfer/capture plus 4.1 km/s descent. There is no atmospheric braking credit. Frostfire has 20 t dry mass, 200 t propellant capacity and 450 s specific impulse. A capacity-load direct flight uses about 200 t hydrolox. These are existing conservative game envelopes, not a finding that realistic atmospheric Mars landings require these numbers. This patch does not add an aerobraking model or change spacecraft designs.

Dry ships and fuel must be delivered to LEO before transfer. Frostfire flights are one-way: landed ships accumulate on Mars, and the service purchases replacements on Earth. Therefore two routes alone do not establish fewer ships or fewer Earth launches. Large factories and storage vessels cannot be delivered whole on the direct Frostfire route; the strategy attempts local construction.

## Evidence

[Normal-start two-route campaign](playthroughs/mars-two-route/README.md) records the actual outcome, commands, actions and limitations. Tests cover contained destination stock, inbound contents, exact manifests, refueling and retained shells/remainders, mass conservation, and compilation of the two ordinary service routes. Previous three-leg reports are historical and are not rewritten.
