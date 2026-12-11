# 1. A robot, starting with Moon rock

Local anorthite supplies the aluminum; stocked batteries, motor drives and structural materials finish the job.

![A robot, starting with Moon rock](01-lunar-robot.svg)

**The builder follows the mineral chain automatically and keeps every surplus and coproduct.**

## Read the tree

The output is on the left; ingredients flow from right to left. Solid branches are consumed material. A dashed branch builds an assisting asset and reuses it. Available inventory ends a branch. “Natural at this location” is an occurrence annotation: natural material is consumed by the same recipes as delivered material; it is not a separate Item class. The labels show quantities for this whole example, including repeated components.

```text
Construction robot — 1 unit · 500 kg; 1 batch · 1 day; 18 kWh battery · 8 h per charge; 2 kW site supply while building
├─ Aluminum — 180 kg; 4 batches · 0.4 days; 36 kg extra retained
│  └─ Alumina — 408 kg; 2 batches · 0.2 days; ≈ 252.432 kg extra retained
│     └─ Anorthite — 2,000 kg; Natural at this location
└─ Available inventory — Steel: 100 kg; Electronics: 25 kg; Polymer: 15 kg; Batteries: 120 kg; Power electronics: 60 kg
```

## What happens

- Two extraction batches consume 2,000 kg of natural anorthite. Four electrolysis batches produce 216 kg of aluminum; the robot uses 180 kg.
- The 192 kg of oxygen goes into 14 full gas vessels and one remainder vessel holding 8.6 kg. All 15 shells were already on site; their 1,500 kg is retained.
- Leftovers: 36 kg aluminum, 252.431654676 kg alumina, 1,139.568345324 kg anorthite residue and 200 kg anorthite slag. Nothing is discarded.
- Batteries, power electronics, steel, control electronics and polymer are supplied intermediates in this example. This is not a fully self-sufficient colony.

## Executed queue

| Order | Process | Sequential batches | Duration |
|---:|---|---:|---:|
| 1 | `extract-alumina` | 2 | 0.2 days |
| 2 | `electrolyze-alumina` | 4 | 0.4 days |
| 3 | `build-robot` | 1 | 1 day |

**Total: 1.6 days.** This is the current sequential group model: one batch’s host/function capacity, multiplied duration, and outputs released at group completion. These times assume no competing jobs, power interruption or equipment failure.

## Materials taken from stock

| Item | Exact quantity |
|---|---:|
| Anorthite | 2000 kg |
| Electronics | 25 kg |
| Steel | 100 kg |
| Polymer | 15 kg |
| Batteries | 120 kg |
| Power electronics | 60 kg |

Empty receiving shells, where needed, are listed in the ledger below. Assisting equipment stays separate.

## Assisting equipment

- 1 refinery.
- 1 factory.
- 5 working construction robots at peak.
- Peak electricity: 5 MW; peak heat rejection: 5 MW.
- Electricity and heat include 2 kW per assigned construction robot. Idle and paused robots draw zero. These are per-step maxima, not quantities to add once per branch. They describe site machinery, not swappable spacecraft inputs.

## Exact local construction ledger

| Item | Change |
|---|---:|
| Anorthite | -2000 kg |
| Construction robot | +1 unit |
| Gas vessel shells | -15 units |
| Electronics | -25 kg |
| Steel | -100 kg |
| Polymer | -15 kg |
| Batteries | -120 kg |
| Power electronics | -60 kg |
| Alumina | +252.431654676 kg |
| Anorthite residue | +1139.568345324 kg |
| Anorthite slag | +200 kg |
| Aluminum | +36 kg |
| Gas vessel containing 13.1 kg oxygen-gas | +14 units |
| Gas vessel containing 8.6 kg oxygen-gas | +1 unit |

The construction ledger closes to **0 micrograms of mass error**. Empty shells becoming filled types are transfers, not lost shell mass. The whole world was also checked after subtracting recorded external inflows; background EarthEconomy flows are omitted from this construction table. Save loading was validated after completion.

## Reproduction

Site: `moon-equator`. Begin with `initialWorld()`, then add the following explicit fixture supplies at that site. They are illustrative provisioning, not free stock granted by the game. Existing Earth infrastructure remains available in the Earth examples.

| Item | Exact quantity |
|---|---:|
| Factory | 1 unit |
| Refinery | 1 unit |
| Construction robot | 10 units |
| Solar arrays | 250000 kg |
| Radiators | 100000 kg |
| Gas vessel shells | 100 units |
| Electronics | 25 kg |
| Steel | 100 kg |
| Polymer | 15 kg |
| Batteries | 120 kg |
| Power electronics | 60 kg |

The generator asks the real automatic builder for one additional `robot`, queues the solution and executes it for the stated duration.

Snapshot: December 6, 2026. Formulas and component budgets are provisional game content. [All four examples](README.md) · [Offline gallery](index.html).
