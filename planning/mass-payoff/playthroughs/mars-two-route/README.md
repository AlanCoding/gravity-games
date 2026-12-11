# Mars with two supply routes

25 years. **Planet B incomplete.** Normal-start commands; no free stock or cash. [Transport rules and accounting](../../two-route-refueling.md).

| Result | Value |
|---|---:|
| Usable Mars robots | 10 |
| Factories | 1 |
| Refineries | 1 |
| Chip fabs | 0 |
| Residents | 0 |
| Additional Starhaulers purchased | 9 |
| Frostfires purchased | 316 |
| Landed Frostfires remaining | 199 |
| Cash | $15.52 trillion |
| Orbital income | $752.42 billion/year |
| Submitted actions | 140 |
| Clock advances | 392 |
| Commands | 532 |

## Strategy

Earth buys/builds launch capacity and runs ordinary recurring AI-satellite production and delivery. The Mars service maintains a starter-material buffer in LEO and another on Mars. Separate LEO targets maintain transfer craft and contained hydrolox. The strategy installs Mars power/cooling, attempts local factory/refinery construction, then expands industry and prepares habitation if its workforce grows sufficiently. Fixed investment ordering and large construction requests remain controller limitations.

The direct Frostfire payload is only 2.568 t under the current fully propulsive landing model. A full flight needs approximately 200 t of hydrolox delivered to LEO. This has no orbital landing-fuel stop, but it is not evidence that fewer Earth launches suffice. Oversized factory/vessel target rows cannot deliver whole Items; local construction is required.

At year 11.01, resumed the exact saved checkpoint after 224 commands: Replace wait-until-full with weekly Earth and daily transfer departures using existing route controls; simulation rules unchanged.

At year 15.06, resumed the exact saved checkpoint after 283 commands: Maintain a purchased bulk oxygen buffer so Earth launches do not drain transfer-fuel stocks.

Checkpoints and command prefixes are preserved. No physical rules or inventory were changed between these phases; adaptations submit ordinary player commands. A fresh run of the final script uses the revised strategy from the start and may differ from the recorded adaptive campaign.

## Actions

These are submitted player intents, not literal browser clicks. Read-only construction previews are not actions. A small action count can reflect a stalled strategy.

| Action | Count |
|---|---:|
| supply | 18 |
| auto | 5 |
| commercial-schedule | 1 |
| produce | 11 |
| route | 5 |
| processor | 1 |
| mars-service | 4 |
| gas-policy | 3 |
| solution | 57 |
| cancel | 35 |

## What stopped expansion

**Game model:** the existing direct landing envelope spends 10.1 km/s entirely on propulsion. It limits Frostfire to 2.568 t and makes Starhauler infeasible even empty. The service consequently buys many one-way transfer craft and launches large fuel quantities from Earth. This is a conservative authored assumption, not a demonstrated physical requirement for atmospheric Mars landing. Refueling and tank accounting are functioning.

**Strategy:** the early robot target is ten. The larger 100-robot target remains below the bulk solar target in the cargo priorities. Solar also outranks cooling: the final site has 320,642 online solar units but only 3,000 online radiator units. The controller requires four refineries before configuring its ordinary ore-processing instructions, yet ends with one. It therefore does not establish a growing local mineral/chemistry chain. Later solver complaints about carbon describe missing processing paths and local feed, not an absence of carbon on Mars. The 35 cancellations come from its rule to cancel admitted construction with more than two years remaining; this churn is not required player effort.

Earlier avoidable strategy stalls were corrected through ordinary settings: full-load departures waiting for unavailable selected items, and Earth launches consuming transfer-fuel stock without a bulk oxygen purchase buffer. See the recorded adaptations above. Final route messages are transient pad/window/fleet waits, not another missing-fuel diagnosis. The campaign is not proof that an improved strategy cannot complete in 25 years.

## Growth and blockers

Stop: 25-year horizon.

No workforce doubling was reached.

| Year | Robots | Factories | Refineries | Fabs |
|---|---:|---:|---:|---:|
| 0 | 0 | 0 | 0 | 0 |
| 1.03 | 0 | 0 | 0 | 0 |
| 2.02 | 0 | 0 | 0 | 0 |
| 3.05 | 10 | 0 | 0 | 0 |
| 4.03 | 10 | 0 | 0 | 0 |
| 5.02 | 10 | 0 | 0 | 0 |
| 6.05 | 7 | 1 | 1 | 0 |
| 7.04 | 7 | 1 | 1 | 0 |
| 8.05 | 10 | 1 | 1 | 0 |
| 9.04 | 10 | 1 | 1 | 0 |
| 10.03 | 10 | 1 | 1 | 0 |
| 11.01 | 10 | 1 | 1 | 0 |
| 12.08 | 10 | 1 | 1 | 0 |
| 13.06 | 10 | 1 | 1 | 0 |
| 14.08 | 10 | 1 | 1 | 0 |
| 15.06 | 10 | 1 | 1 | 0 |
| 16.02 | 10 | 1 | 1 | 0 |
| 17.06 | 10 | 1 | 1 | 0 |
| 18.05 | 10 | 1 | 1 | 0 |
| 19.03 | 10 | 1 | 1 | 0 |
| 20.02 | 10 | 1 | 1 | 0 |
| 21 | 10 | 1 | 1 | 0 |
| 22.07 | 10 | 1 | 1 | 0 |
| 23.06 | 10 | 1 | 1 | 0 |
| 24.04 | 10 | 1 | 1 | 0 |
| 25 | 10 | 1 | 1 | 0 |

Final route status:

- Starhauler → leo: Waiting for selected cargo to fill capacity or satisfy every cap
- Starhauler → leo: Concurrent fleet limit reached
- Mars supply · leg 1: Launch pad busy for 0.5833333333333334 days
- Mars supply · leg 2: Next departure window in 228 days

Last observed construction limits (alternative recipe diagnostics are not proof of physical scarcity):

- Year 24.45, chip-fab: No local building solution for Construction robot; Cannot complete chip fab with local materials and working equipment
- Year 24.7, refinery: Working seed or material required: refinery; Cannot complete Graphite with local materials and working equipment; Cannot complete amorphous carbon with local materials and working equipment; No local source for pure C; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete electronics with local materials and working equipment; Cannot complete refinery with local materials and working equipment
- Year 24.7, factory: Cannot complete refinery with local materials and working equipment; Cannot complete Graphite with local materials and working equipment; Cannot complete amorphous carbon with local materials and working equipment; No local source for pure C; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete electronics with local materials and working equipment; Cannot complete factory with local materials and working equipment
- Year 24.78, robot: Cannot complete carbon oxidation unit with local materials and working equipment; Cannot complete Carbon dioxide with local materials and working equipment; Cannot complete radiator with local materials and working equipment; Cannot complete online radiator with local materials and working equipment; Cannot complete Graphite with local materials and working equipment; Cannot complete battery with local materials and working equipment; Cannot complete factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 24.78, chip-fab: Working seed or material required: chip fab; Cannot complete electronics with local materials and working equipment; Cannot complete chip fab with local materials and working equipment
- Year 24.86, build-gas-vessel: Cancelled stalled solution: 7.77549620376708 years remaining at admitted service capacity
- Year 24.86, refinery: Working seed or material required: refinery; Cannot complete Graphite with local materials and working equipment; Cannot complete amorphous carbon with local materials and working equipment; No local source for pure C; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete electronics with local materials and working equipment; Cannot complete refinery with local materials and working equipment
- Year 24.86, factory: Cannot complete refinery with local materials and working equipment; Cannot complete Graphite with local materials and working equipment; Cannot complete amorphous carbon with local materials and working equipment; No local source for pure C; Cannot complete polymer with local materials and working equipment; Cannot complete chip fab with local materials and working equipment; Cannot complete electronics with local materials and working equipment; Cannot complete factory with local materials and working equipment
- Year 24.95, robot: Cannot complete carbon oxidation unit with local materials and working equipment; Cannot complete Carbon dioxide with local materials and working equipment; Cannot complete radiator with local materials and working equipment; Cannot complete online radiator with local materials and working equipment; Cannot complete Graphite with local materials and working equipment; Cannot complete battery with local materials and working equipment; Cannot complete factory with local materials and working equipment; Cannot complete Construction robot with local materials and working equipment
- Year 24.95, chip-fab: Working seed or material required: chip fab; Cannot complete electronics with local materials and working equipment; Cannot complete chip fab with local materials and working equipment

| Location | Steel kg | Electronics kg | Polymer kg | LOX kg | LH2 kg |
|---|---:|---:|---:|---:|---:|
| earth | 609,979.29 | 359,993.1 | 89,996.55 | 9,085,728 | 915,900 |
| leo | 600,000 | 350,000 | 80,000 | 2,849,168 | 915,300 |
| mars | 781,256.75 | 12,961.78 | 14,999.97 | 0 | 0 |

## Validation

Save/reload: identical. One-day continuation: identical. Relative whole-world mass error: 0. Independent full replay: not run. Whole-world mass includes enormous natural deposits; focused conservation tests provide a more sensitive transport check.

[Result](result.json), [save](save.json), [commands](commands.json), [progress and blocker history](progress.json).

Run: `npx vite-node tools/mass_payoff_playthroughs/mars-two-route.ts`. Report: `npx vite-node tools/mass_payoff_playthroughs/two-route-report.ts`.
