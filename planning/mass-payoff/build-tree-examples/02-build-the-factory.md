# 2. No factory? Build that first.

A working robot seed constructs the missing factory, then the new factory assembles another robot.

![No factory? Build that first.](02-build-the-factory.svg)

**Assisting assets can be built inside the solution. They remain on site after the target is finished.**

## Read the tree

The output is on the left; ingredients flow from right to left. Solid branches are consumed material. A dashed branch builds an assisting asset and reuses it. Available inventory ends a branch. “Natural at this location” is an occurrence annotation: natural material is consumed by the same recipes as delivered material; it is not a separate Item class. The labels show quantities for this whole example, including repeated components.

```text
Construction robot — 1 unit · 500 kg; 1 batch · 1 day; 18 kWh battery · 8 h per charge; 2 kW site supply while building
├─ Factory — 1 unit · 10,000 kg; 1 batch · 10 days; Remains on site after assembly [build and reuse]
│  └─ Available inventory — Steel: 5,000 kg; Electronics: 1,500 kg; Polymer: 1,000 kg; Aluminum: 2,500 kg
└─ Available inventory — Steel: 100 kg; Electronics: 25 kg; Polymer: 15 kg; Batteries: 120 kg; Power electronics: 60 kg; Aluminum: 180 kg
```

## What happens

- Start with 20 working robots and no factory. The factory build needs 10 robots at peak; final robot assembly needs five.
- The final inventory has one 10,000 kg factory and 21 robots. One additional robot was built; the 20 starting robots were not consumed.
- The two branches use distinct material allocations: 10,000 kg for the factory and 500 kg for the robot. A factory is a reusable tool, not an ingredient inside the robot.
- A site with no working seed cannot bootstrap this circular factory/robot dependency.

## Executed queue

| Order | Process | Sequential batches | Duration |
|---:|---|---:|---:|
| 1 | `build-factory` | 1 | 10 days |
| 2 | `build-robot` | 1 | 1 day |

**Total: 11 days.** This is the current sequential group model: one batch’s host/function capacity, multiplied duration, and outputs released at group completion. These times assume no competing jobs, power interruption or equipment failure.

## Materials taken from stock

| Item | Exact quantity |
|---|---:|
| Steel | 5100 kg |
| Aluminum | 2680 kg |
| Electronics | 1525 kg |
| Polymer | 1015 kg |
| Batteries | 120 kg |
| Power electronics | 60 kg |

Empty receiving shells, where needed, are listed in the ledger below. Assisting equipment stays separate.

## Assisting equipment

- 1 factory — built by this tree.
- 10 working construction robots at peak.
- Peak electricity: 0.103333 MW; peak heat rejection: 0.103333 MW.
- Electricity and heat include 2 kW per assigned construction robot. Idle and paused robots draw zero. These are per-step maxima, not quantities to add once per branch. They describe site machinery, not swappable spacecraft inputs.

## Exact local construction ledger

| Item | Change |
|---|---:|
| Construction robot | +1 unit |
| Steel | -5100 kg |
| Aluminum | -2680 kg |
| Electronics | -1525 kg |
| Polymer | -1015 kg |
| Batteries | -120 kg |
| Power electronics | -60 kg |
| Factory | +1 unit |

The construction ledger closes to **0 micrograms of mass error**. Empty shells becoming filled types are transfers, not lost shell mass. The whole world was also checked after subtracting recorded external inflows; background EarthEconomy flows are omitted from this construction table. Save loading was validated after completion.

## Reproduction

Site: `moon-equator`. Begin with `initialWorld()`, then add the following explicit fixture supplies at that site. They are illustrative provisioning, not free stock granted by the game. Existing Earth infrastructure remains available in the Earth examples.

| Item | Exact quantity |
|---|---:|
| Construction robot | 20 units |
| Solar arrays | 250000 kg |
| Radiators | 100000 kg |
| Steel | 5100 kg |
| Aluminum | 2680 kg |
| Electronics | 1525 kg |
| Polymer | 1015 kg |
| Batteries | 120 kg |
| Power electronics | 60 kg |

The generator asks the real automatic builder for one additional `robot`, queues the solution and executes it for the stated duration.

Snapshot: December 6, 2026. Formulas and component budgets are provisional game content. [All four examples](README.md) · [Offline gallery](index.html).
