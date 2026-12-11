# 3. Frostfire, one component at a time

Five named component types become one dry 20-tonne spacecraft. Every propulsion tank is empty.

![Frostfire, one component at a time](03-frostfire.svg)

**Provide any finished component you already own; the builder only expands the missing branches.**

## Read the tree

The output is on the left; ingredients flow from right to left. Solid branches are consumed material. A dashed branch builds an assisting asset and reuses it. Available inventory ends a branch. “Natural at this location” is an occurrence annotation: natural material is consumed by the same recipes as delivered material; it is not a separate Item class. The labels show quantities for this whole example, including repeated components.

```text
Frostfire — 1 unit · 20,000 kg; 1 batch · 1 day
├─ Frostfire LOX tank — 1 unit · 2,000 kg; 1 batch · 1 day; Empty shell · fuel is separate
│  └─ Aluminum — 2,000 kg
├─ Frostfire hydrogen tank — 1 unit · 4,000 kg; 1 batch · 1 day; Empty shell · fuel is separate
│  └─ Aluminum — 4,000 kg
├─ Frostfire engine — 1 unit · 5,500 kg; 1 batch · 1 day
│  └─ Available inventory — Steel: 2,000 kg; Electronics: 1,000 kg; Polymer: 500 kg; Aluminum: 2,000 kg
├─ Flight computers — 5 units · 1,750 kg; 5 batches · 5 days
│  └─ Available inventory — Electronics: 1,000 kg; Polymer: 250 kg; Aluminum: 500 kg
└─ Frostfire airframe — 1 unit · 6,750 kg; 1 batch · 1 day
   └─ Available inventory — Steel: 1,000 kg; Electronics: 1,000 kg; Polymer: 1,250 kg; Aluminum: 3,500 kg
```

## What happens

- The flight-computer branch makes five whole computers, totaling 1,750 kg. Its material quantities below are the total for all five, not per computer.
- Total supplied material: 12,000 kg aluminum, 3,000 kg steel, 3,000 kg electronics and 2,000 kg polymer. These become exactly one 20,000 kg dry craft.
- The named LOX shell weighs 2,000 kg and the hydrogen shell 4,000 kg. Their capacities are 171,429 kg LOX and 28,572 kg hydrogen, subject to the craft’s 200,000 kg total propellant limit.
- Capacity is not fuel inventory. A journey acquires its exact fuel separately; no fuel is built into the spacecraft Item.
- This fixture adds 100 robots to the initial Earth setup, giving 200 working robots for final assembly. Component mass allocations and assembly times are game engineering assumptions.

## Executed queue

| Order | Process | Sequential batches | Duration |
|---:|---|---:|---:|
| 1 | `build-frostfire-lox-tank` | 1 | 1 day |
| 2 | `build-frostfire-hydrogen-tank` | 1 | 1 day |
| 3 | `build-frostfire-engine` | 1 | 1 day |
| 4 | `build-flight-computer` | 5 | 5 days |
| 5 | `build-frostfire-airframe` | 1 | 1 day |
| 6 | `build-frostfire` | 1 | 1 day |

**Total: 10 days.** This is the current sequential group model: one batch’s host/function capacity, multiplied duration, and outputs released at group completion. These times assume no competing jobs, power interruption or equipment failure.

## Materials taken from stock

| Item | Exact quantity |
|---|---:|
| Steel | 3000 kg |
| Aluminum | 12000 kg |
| Electronics | 3000 kg |
| Polymer | 2000 kg |

Empty receiving shells, where needed, are listed in the ledger below. Assisting equipment stays separate.

## Assisting equipment

- 1 factory.
- 200 working construction robots at peak.
- Peak electricity: 2.066667 MW; peak heat rejection: 2.066667 MW.
- Electricity and heat include 2 kW per assigned construction robot. Idle and paused robots draw zero. These are per-step maxima, not quantities to add once per branch. They describe site machinery, not swappable spacecraft inputs.

## Exact local construction ledger

| Item | Change |
|---|---:|
| Steel | -3000 kg |
| Aluminum | -12000 kg |
| Electronics | -3000 kg |
| Polymer | -2000 kg |
| Frostfire | +1 unit |

The construction ledger closes to **0 micrograms of mass error**. Empty shells becoming filled types are transfers, not lost shell mass. The whole world was also checked after subtracting recorded external inflows; background EarthEconomy flows are omitted from this construction table. Save loading was validated after completion.

## Reproduction

Site: `earth`. Begin with `initialWorld()`, then add the following explicit fixture supplies at that site. They are illustrative provisioning, not free stock granted by the game. Existing Earth infrastructure remains available in the Earth examples.

| Item | Exact quantity |
|---|---:|
| Construction robot | 100 units |
| Steel | 3000 kg |
| Aluminum | 12000 kg |
| Electronics | 3000 kg |
| Polymer | 2000 kg |

The generator asks the real automatic builder for one additional `frostfire`, queues the solution and executes it for the stated duration.

Snapshot: December 6, 2026. Formulas and component budgets are provisional game content. [All four examples](README.md) · [Offline gallery](index.html).
