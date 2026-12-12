# Lunar glassworks playthrough

Normal-start lineage, resumed at documented checkpoints while tuning the configuration. No inventory grants, clock edits or objective overrides. This is not a fresh replay of the final preset.

[Content, references and orbital-habitat model](../../lunar-industry-and-orbital-habitats.md) · [planetary area limits](../../site-area.md)

## Controls

One initial preset submission expands into **15 Targets (seven owned by Routes), 19 paid supply policies and one beamed-power link**. The Moon also has explicit oxygen/hydrogen vent settings. Ten subsequent configuration submissions repair the strategy: one route-priority change, five minimum-cargo edits, one lunar oxygen-ratio edit, one Earth hardware Target mode change, and two route-composition edits to send orbital commissioning materials. Eleven submitted intents are not eleven individual parameter decisions.

```mermaid
flowchart LR
  ES[Earth: Grow shipping industry] --> F[Earth → LEO: Maintain 24 ships]
  ES --> U[Earth → LEO: Maintain freight and fuel stocks]
  EH[Earth: Once manufacture seed hardware] --> U
  ER[Earth: Reduce worn ships to zero] --> F
  ES --> AI[Earth → LEO: Maintain 100 AI satellites]
  U --> S[LEO → Moon: Maintain seed inventory]
  U --> C[LEO → Moon: Grow critical-material shipments]
  U --> K[LEO → LLO: Maintain orbital power kit]
  S --> M[Moon: Grow lunar glassworks]
  C --> M
  R[Moon: Reduce broken equipment] --> M
  M --> SL[Moon → LLO: Grow solar exports by sling]
  K --> O[LLO: Maintain online solar station]
  SL --> O
  O --> B[Beam up to 10 MW toward Moon]
  B --> M
```

These arrows show material/service relationships, not completion dependencies. These workflow roots run in parallel. There is no hidden controller synthesizing upstream requests.

- **Earth production:** existing shipping Grow composition; Reduce worn ships; Once build the non-market seed hardware. Paid purchases replenish Earth raw materials, fuel, tanks and initial ships/pads/repair capacity.
- **Freight:** upstream destination stocks include 20 million kg LOX and 6 million kg methane. Separate finite fleet Maintain now runs ahead of that large fuel target. Upstream minimum cargo is 50 t, lunar seed 10 t, critical feed 50 t, orbital kit/finance 1 t.
- **Moon production:** per 100 robots, eight factories, six refineries, four vacuum PV fabricators, 1.6 million kg installed lunar arrays and 260,000 kg radiators. Buffers and intermediate items are explicit entries in the same composition. Electronics/polymer/copper/carbon/phosphorus arrive through the critical feed Route.
- **Oxygen:** the final composition requests 1,000 kg gas per 100 robots, alongside 200 gas vessels. The former 10,000 kg ratio exceeded its own shell capacity as the imported seed became a smaller fraction of the base. Excess gas vents through the existing conserved disposal model.
- **Sling:** 0.02 launchers per 100 robots of composition, plus separate stored/installed launcher entries and component stocks. Whole-unit reservations become eligible only at the corresponding Grow scale. Export consumes Cinderburn stages and insertion propellant.
- **Power:** Earth seed hardware is Once, because Maintain would protect the only completed transmitter/receiver from export. The orbital station's available power limits the link; 10 MW is a requested maximum, not free generation.

## Diagnoses that changed code

1. Maintain cargo allocation could starve a large methane vessel because it never fit its fractional manifest share. A lagging indivisible item can now take one whole vessel before proportional filling, with destination and inbound quantities counted.
2. `allowEmpty` let a spacecraft ferry keep departing after its fleet Maintain target was satisfied. It now waits when its explicit spacecraft target has no shortfall.

Both have regression tests. A third fix copies maintenance-credit records when splitting an equipment wear cohort: shared nested records previously made live and reloaded completion differ, and could skip cancelling one group’s maintenance extension. The new regression covers both owners. The other corrections above are ordinary strategy configuration changes.

## Scope of the result

See the measured results below. Independent end-to-end tests prove sling dispatch/arrival with paid capture fuel, solar cargo delivery, save/reload launcher preservation, and beamed power actually enabling lunar refining. Those tests use prepared equipment. The campaign subsequently constructed its first sling and delivered/installed locally manufactured panels, independently demonstrating that chain.

Island Three hull, fit-out, habitat services and artwork exist. There is no completed inhabited cylinder or demonstrated fleet-completion year. Its current bill is **15.2332 trillion kg per pair**, including a provisional structural screening calculation. Extrapolating a short robot-growth interval while ignoring electronics imports, bulk launch capacity, nitrogen and orbital construction would produce a misleading date.

Even at the absolute 3 t gross package ceiling, one sling transports under 14,300 tonnes/year; useful cargo is smaller after the stage/fuel allowance. The automatic solar manifest is about 1.87 t, under 9,000 tonnes/year per continuously supplied launcher. A fleet therefore needs industrial replication of launchers and a separate atmosphere-supply strategy, not merely one functional launch site. The first orbital habitat is a much better next inhabited integration test.

![Island Three catalog art](island-three.png)


## Measured results

| Year | Working robots | Factories | Refineries | Installed lunar arrays, tonnes |
|---:|---:|---:|---:|---:|
| 4.93 | 93 | 6 | 5 | 1,114 |
| 10.10 | 316 | 25 | 18 | 4,427 |
| 15.00 | 1,229 | 98 | 73 | 17,103 |
| 20.00 | 2,683 | 315 | 194 | 88,695 |
| 23.00 | 2,517 | 367 | 199 | 118,188 |

Robot doubling was **1.30 years** over years 4.93–6.90 and **1.24 years** over 12.07–14.05 after restoring freight. Years 15–16.97 gave **1.58 years**. There is **no positive doubling rate** over 16.97–23: working robot stock declines. Do not extrapolate the earlier intervals as sustained exponential growth.

Final online slings: **1**. LLO has **89.0 tonnes installed lunar arrays** and **1,590.1 tonnes stored**. The power link receives **2.473 MW** at the Moon. Shipping/installation/commissioning mass is paid; the original imported 10 t orbital array remains part of the source power.

The final limitations are electronics import throughput, the distribution of electronics between commissioning/repair/new construction, and expendable Cinderburn production. Aluminum and polymer are not the final scarcity. The Moon has no complete semiconductor replication chain in this preset, so its measured growth is import-assisted, not independent self-replication. The sling’s normal-start operation is proven; an inhabited Island Three fleet is not.

![Lunar growth and services](growth.png)

## Validation and runtime

**543 tests across 73 files passed; production build passed** (existing bundle-size warning). `git diff --check` passed.

Final recorded action count: **11 successful submissions**, 107 trace commands including 96 simulation advances. **Zero relative mass-accounting error; save/reload and one-day continuation identical.** The year-20/22 live-continuation checks exposed shared maintenance metadata; the wear-cohort split fix and cancellation regression precede this accepted checkpoint. A fresh final-preset replay and browser playtest were not performed.

The final year-22→23 continuation took **65.95 seconds** on this machine, including per-quarter snapshots and verification. This is not the total time spent researching/debugging or the total 23-year wall time; interrupted segments did not record final elapsed counters. The year-11.83→15 segment independently recorded 150.81 seconds.

Run: `npx vite-node tools/mass_payoff_playthroughs/lunar-workflow.ts <output-directory> 23` for a fresh final preset. An optional fourth argument resumes a checkpoint directory and records applicable configuration corrections. Raw JSON telemetry/saves are local and ignored. No commit, push or server was used.
