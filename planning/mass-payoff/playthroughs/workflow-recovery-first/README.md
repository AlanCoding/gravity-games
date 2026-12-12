# Recovery-first workflow — 50-year investigation

**Planet B was not reached.** Final Mars inventory contains **14,917 working robots, 3,442 broken robots, 1,489 factories, 186 refineries and 37 fabs**, with zero residents. The sampled workforce peak was 18,860 at year 22.012. The 100,000-robot human-preparation gate never opened.

This is not a restored exponential-growth strategy. It has more final working robots than the preceding failed run (6,783), but a much lower peak workforce and fewer factories. Repair precedence alone does not solve allocation within Grow.

![Growth and services](growth.png)

## Configuration actions, expanded

There were **two successful preset/configuration submissions**, plus 609 clock advances. This is not two hand-authored settings or two workflow nodes.

1. At normal start, configure the workflow: **37 Targets, including 13 routes**, plus **29 standing purchase/filling policies**. This includes a parallel Mars Reduce Target for damaged equipment. The initial fab ladder reserves complete input bills.
2. At year **27.022587**, change the unfinished 32- and 64-fab stages to save electronics first, then reserve the remaining construction inputs. This adds two nodes, giving **39 Targets**. It releases their premature claims on feedstock, without granting inventory or canceling running processes.

The [complete expanded configuration](CONFIGURATION.md) gives every node, composition, condition, dependency and standing supply policy. A new setup from the final preset has 42 nodes because it stages all five fab orders from the beginning; that exact preset has not been replayed from normal start. The measured run retains its completed earlier stages.

```mermaid
flowchart TD
  Start[Configure workflow] --> Earth[Earth Grow and ship Reduce]
  Start --> Revenue[Orbital revenue route]
  Start --> Seed[First seed Earth to LEO to Mars]
  Start --> Grow[Mars Grow remains active]
  Start --> Recovery[Mars Reduce damaged equipment]
  Seed --> SeedGate[1000 Mars robots]
  SeedGate --> Freight[Continuing freight and ship return routes]
  Grow -. inventory observation .-> FabGate[10000 robots]
  FabGate --> Fab[Save inputs and build 4 then 8 then 16 fabs]
  Fab --> SaveE[Save electronics for 32 fabs]
  SaveE --> SaveBill[Save remaining construction bill]
  SaveBill --> Build32[Build 32 then repeat for 64]
  Grow -. inventory observation .-> PeopleGate[100000 robots]
  PeopleGate --> Support[Maintain permanent Mars support]
  PeopleGate --> Orbital[Prepare orbital support]
  Support --> Ready[Installed-support gate]
  Ready --> Provisions[Stage orbital hardware and provisions]
  Provisions --> Window[Stock ready then conjunction gate]
  Window --> Passengers[Passengers Earth to LEO to Mars]
```

The arrows out of Grow above are inventory observations, not completion handoffs. **Grow was never replaced by human preparation or fab construction.** It remained enabled, but could not spend reserved materials. Its own optional stop condition is two million robots.

## Measurements

| Sample year | Robots | Factories | Refineries | Fabs |
|---:|---:|---:|---:|---:|
| 10.021 | 608 | 15 | 0 | 0 |
| 15.031 | 1,017 | 84 | 5 | 0 |
| 20.041 | 10,241 | 1,152 | 100 | 4 |
| 25.051 | 18,496 | 1,489 | 186 | 37 |
| 30.062 | 11,711 | 1,489 | 186 | 37 |
| 35.072 | 18,360 | 1,489 | 186 | 37 |
| 40.000 | 18,360 | 1,489 | 186 | 37 |
| 45.010 | 14,751 | 1,489 | 186 | 37 |
| 50.000 | 14,917 | 1,489 | 186 | 37 |

Robot doubling was **1.50 years** over years 15–20, then **5.87 years** over 20–25. There is no positive sustained doubling after that. Recorded accepted runtime was **1,181 seconds / 19.68 minutes**, excluding a small interrupted interval after the last checkpoint. No human transport or habitation was exercised.

## Actual blockers

- The explicit 32-fab order is too large for the available material flow. It withholds inputs from smaller growth jobs while saving an entire 32-unit bill. It remains unbuilt at year 50.
- Staging electronics first freed copper/aluminum for electronics production and completed that stage at year 33.279. It did not fix the general allocation problem: the following full-bill reservation again constrains other production.
- The final full-bill reservation wants **6.4 million kg aluminum** and **8.16 million kg electronics**; inventory has **4.739 million** and **8.097 million kg**, respectively. Electronics can fall below a completed threshold when higher-precedence repair consumes it. This is allowed consumption, not lost mass.
- Routine preventive maintenance ranks early, but still cannot use inputs claimed by another Target. In the late run, online solar inventory collapsed: about **61.75 million kg-equivalent broken online solar arrays**, versus **0.371 million online**. Power then limits production and recovery. Giving Reduce precedence does not by itself protect preventive upkeep.
- The human threshold was never reached. Passenger readiness, million-person transport and permanent support remain unproven by this run.

The user's proposed [whole-output reservations inside Grow](../../quantized-grow-reservations.md) addresses the underlying quantization problem and should replace the custom fab ladder. It is a proposal, not implemented here. Fair allocation must include competing outputs **within one Grow Target**, and keep ongoing upkeep supplied.

## UI evidence

These are actual browser screenshots from the temporary local game preview. The campaign snapshot was imported around year 43; a few preview days elapsed before pausing. These UI interactions did not modify the simulation harness save or action trace. The temporary server was stopped afterward.

![Campaign workflow](campaign-workflow-ui.jpg)

![Actual reservation and input shortfall](fab-reservation-ui.jpg)

The editor remains preliminary: the large graph scrolls horizontally, and detailed settings use JSON. It exposes the strategy but is not a polished workflow authoring UI.

## Validation and reproduction

- **497 tests / 68 files passed**, production build passed (existing bundle-size advisory).
- Final save/reload and one-day continuation: identical. Relative global mass error: zero.
- Independent full replay: not run. The normal-start command trace records both configuration submissions; saved checkpoints include the pre-edit year-27 state.
- Final SHA-256: `023ffe040e78ca3faf0988f081fe7a6cf756af2ce54e681071651f0764fae780`.
- Raw saves, commands and telemetry are ignored local artifacts. Reports, selected screenshots, plots and reproduction tools are suitable for Git.
- No further commit or push after the authorized cleanup squash.

The fresh runner is `tools/mass_payoff_playthroughs/workflow-planet-b.ts`. The recorded checkpoint edit uses `--resume --stage-fab-inputs`. `workflow-report.ts` exports the expanded configuration from a saved campaign; `plot-workflow.py` renders its observations.
