# 4. Sol Invictus carries its own power

An empty tank, drive and airframe join stocked arrays and radiators in one fixed 40-tonne design.

![Sol Invictus carries its own power](04-sol-invictus.svg)

**Installed spacecraft power is part of the construction formula. Local MW cannot replace those components.**

## Read the tree

The output is on the left; ingredients flow from right to left. Solid branches are consumed material. A dashed branch builds an assisting asset and reuses it. Available inventory ends a branch. “Natural at this location” is an occurrence annotation: natural material is consumed by the same recipes as delivered material; it is not a separate Item class. The labels show quantities for this whole example, including repeated components.

```text
Sol Invictus — 1 unit · 40,000 kg; 1 batch · 10 days
├─ Sol Invictus LOX tank — 1 unit · 5,000 kg; 1 batch · 1 day; Empty shell · fuel is separate
│  └─ Aluminum — 5,000 kg
├─ Electric drive — 1 unit · 10,000 kg; 1 batch · 1 day
│  └─ Available inventory — Electronics: 5,000 kg; Aluminum: 5,000 kg
├─ Sol Invictus airframe — 1 unit · 5,000 kg; 1 batch · 1 day
│  └─ Aluminum — 5,000 kg
└─ Fixed onboard kit — Solar arrays: 15,000 kg; Radiators: 5,000 kg
```

## What happens

- This solution uses 15,000 kg of existing solar arrays and 5,000 kg of existing radiators. They are consumed into the craft and no longer provide functions to the site.
- The other branches use 15,000 kg aluminum and 5,000 kg electronics. Total dry mass is 40,000 kg.
- The catalog specifies a fixed 3 MW onboard design and a 100,000 kg LOX capacity. This construction example does not qualify a low-thrust flight route; those remain unavailable.
- Array and radiator manufacturing branches are absent because sufficient intermediate Items already exist. The same automatic builder can expand those branches when they are missing and their materials and working tools are available.

## Executed queue

| Order | Process | Sequential batches | Duration |
|---:|---|---:|---:|
| 1 | `build-sol-invictus-lox-tank` | 1 | 1 day |
| 2 | `build-sol-invictus-electric-drive` | 1 | 1 day |
| 3 | `build-sol-invictus-airframe` | 1 | 1 day |
| 4 | `build-sol-invictus` | 1 | 10 days |

**Total: 13 days.** This is the current sequential group model: one batch’s host/function capacity, multiplied duration, and outputs released at group completion. These times assume no competing jobs, power interruption or equipment failure.

## Materials taken from stock

| Item | Exact quantity |
|---|---:|
| Solar arrays | 15000 kg |
| Radiators | 5000 kg |
| Aluminum | 15000 kg |
| Electronics | 5000 kg |

Empty receiving shells, where needed, are listed in the ledger below. Assisting equipment stays separate.

## Assisting equipment

- 1 factory.
- 100 working construction robots at peak.
- Peak electricity: 1.033333 MW; peak heat rejection: 1.033333 MW.
- Electricity and heat include 2 kW per assigned construction robot. Idle and paused robots draw zero. These are per-step maxima, not quantities to add once per branch. They describe site machinery, not swappable spacecraft inputs.

## Exact local construction ledger

| Item | Change |
|---|---:|
| Solar arrays | -15000 kg |
| Radiators | -5000 kg |
| Aluminum | -15000 kg |
| Electronics | -5000 kg |
| Sol Invictus | +1 unit |

The construction ledger closes to **0 micrograms of mass error**. Empty shells becoming filled types are transfers, not lost shell mass. The whole world was also checked after subtracting recorded external inflows; background EarthEconomy flows are omitted from this construction table. Save loading was validated after completion.

## Reproduction

Site: `earth`. Begin with `initialWorld()`, then add the following explicit fixture supplies at that site. They are illustrative provisioning, not free stock granted by the game. Existing Earth infrastructure remains available in the Earth examples.

| Item | Exact quantity |
|---|---:|
| Aluminum | 15000 kg |
| Electronics | 5000 kg |

The generator asks the real automatic builder for one additional `sol-invictus`, queues the solution and executes it for the stated duration.

Snapshot: December 6, 2026. Formulas and component budgets are provisional game content. [All four examples](README.md) · [Offline gallery](index.html).
