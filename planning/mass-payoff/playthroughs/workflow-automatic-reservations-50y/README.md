# Grow with automatic whole-output reservations

Normal-start, final-model run to **50 years**. **Planet B was not reached.** Final Mars: **12,196 working robot-pool items, 9 fabs, 824 factories, 117 refineries, 0 broken robots, and zero residents**.

Accepted campaign runtime: **33.80 minutes**. One preset submission, then clock advancement only. That preset expands to **26 Targets (13 route-owned), 14 routes in total, and 29 purchasing/filling policies**. These are not merely one authored decision; see [the expanded configuration](CONFIGURATION.md). No mid-run inventory grants, strategy edits or simulation-code changes. Earlier diagnostic probes were discarded before this fresh run.

## What changed

- An eligible whole output that fails admission for inputs creates an inspectable `AutomaticReservation`, linked to its Grow Target and recipe. It saves one batch’s direct input bill. It is absent from the workflow graph.
- Living, preventive upkeep and Reduce work can spend unstarted claims. Active batches keep their consumed materials and occupied actors. Ordinary direct jobs and automatic savings share remaining inputs.
- Held inputs remain physical inventory but do not satisfy ordinary production buffers. The campaign caught and fixed the bug where reserved electronics stopped electronics replenishment. Once orders still retain their finite requested output counts.
- The fab-specific Reserve/Once ladder, UI action and harness commands are removed. There are no replacement fab callbacks or upstream dependency requests.

See [the model and its limits](../../quantized-grow-reservations.md).

## Did a real fab fund itself?

Yes. At year 19.06 there were five fabs and an automatic fab reservation holding **233,166 kg of electronics**. At year 20.04 there were seven fabs and that reservation was gone. No manual fab order or special workflow branch was used.

This does not imply every future fab can finish. The late-run reservation and blockers are recorded below.

## Growth measurements

| Sample year | Robot pool | Factories | Refineries | Fabs | Robot doubling since prior listed sample |
|---:|---:|---:|---:|---:|---:|
| 5.01 | 0 | 0 | 0 | 0 | — |
| 10.02 | 632 | 19 | 2 | 0 | — |
| 15.03 | 1,023 | 79 | 10 | 0 | 7.21 y |
| 20.04 | 8,206 | 671 | 81 | 7 | 1.67 y |
| 25.05 | 9,576 | 764 | 99 | 9 | 22.49 y |
| 30.06 | 9,775 | 785 | 103 | 9 | 168.85 y |
| 35.07 | 10,308 | 798 | 107 | 9 | 65.41 y |
| 40.00 | 10,844 | 805 | 110 | 9 | 67.39 y |
| 45.01 | 11,448 | 812 | 113 | 9 | 64.07 y |
| 50.00 | 12,196 | 824 | 117 | 9 | 54.64 y |

![Mars growth, fabs and available power](growth.png)

## Repairs and actual remaining blockers

All 50 recorded annual reservation observations had **zero broken Mars robots**. Focused integration tests also feed repeated damaged robots and electronics deliveries while a fab saves, and verify that repairs finish and the fab starts. Annual samples alone do not prove there were never short-lived repair queues.

At the final checkpoint Earth has **0 worn Starhaulers** and **10 Starhaulers in refurbishment**. LEO has **292 broken robots** and no robot-repair factory; that is missing local repair infrastructure, not a reservation withholding its inputs.

1. **Copper throughput is the late bottleneck.** At year 50, copper recovery occupies 113.66 of 117 refinery lanes and yields only about **205 kg copper/day**, using **568 MW**. The active electronics batch is about **497 kg/day**. The next fab has **236,410 of 255,000 kg electronics** held; all its other direct inputs are funded. The catalog processes one tonne in 2.4 hours at 5 MW and recovers 0.18 kg copper: **12 MWh/t rock, or 66.7 MWh/kg copper**. This is an authored assumption, not a verified physical minimum. At year 25 this also exhausted available power (copper recovery used about 419 MW); by the final sample there is **630 MW spare**, so claiming that final power alone blocks growth would be wrong. Review the ore recipe's yield/throughput/energy and the authored refinery-to-fab ratios. Material sharing does not yet fairly allocate service or machinery capacity.
2. **Freight does not reliably relieve the shortage.** LEO holds **2.08 million kg copper** and the Mars freight Target explicitly includes copper in its ratio. At year 30 its outbound leg waited for LOX and the return leg for methane. At year 50 outbound freight waits for its **80-tonne minimum payload capacity**, and the other growth routes report no available local Starhauler. These are distinct sampled blockers, not a claim that every leg is permanently out of propellant.
3. **Human preparation never activates.** The workflow waits for 100,000 Mars robots; this run never reaches it. Growth stays enabled. There are no Mars residents, no game-over, and no Planet B completion.

### Final Mars automatic reservations

| Recipe | Held electronics (kg) | Required electronics (kg) | Other unmet direct inputs |
|---|---:|---:|---|
| build-chip-fab | 236,409.8 | 255,000.0 | None |
| build-electrolyze-co2-unit | 2,328.6 | 3,100.0 | None |
| build-liquefy-oxygen-unit | 1,840.4 | 3,100.0 | None |
| build-refinery | 1,831.9 | 10,250.0 | None |
| build-chemical-plant | 1,728.7 | 3,100.0 | None |
| build-make-methane-unit | 1,076.3 | 3,100.0 | None |
| build-robot-repair-factory | 373.1 | 1,550.0 | None |
| build-electrolyze-water-unit | 101.0 | 3,100.0 | None |
| build-factory | 63.8 | 1,550.0 | None |
| build-make-steel-unit | 63.8 | 3,100.0 | None |

### Final growth-service blockers

| Route | Blocker |
|---|---|
| Growth · orbital revenue | No available Starhauler here |
| Growth · LEO freight and propellant | No available Starhauler here |
| Growth · ship delivery | No available Starhauler here |
| Growth · Mars freight | Waiting for selected minimum payload capacity |
| Growth · Mars return | No available Starhauler here |

## Comparison and validation

The [previous ladder run](../workflow-recovery-first/README.md) finished year 50 with 14,917 working robots, 37 fabs and 3,442 broken robots. This new run removes the ladder and changes allocation; it is **not** a controlled code-only comparison. It fixes material saving and maintenance precedence, but does not establish improved overall industrial growth.

**510 tests / 69 files passed; production build and TypeScript passed.** No browser server was started. No commit or push was made. No old-save migration was added.

Campaign validation:

```json
{
  "actions": {
    "attempted": 1,
    "successful": 1,
    "failed": 0,
    "byKind": {
      "planet-b-workflow": 1
    },
    "simulationAdvances": 609,
    "basis": "One submitted intent = one action, regardless of quantity. Repeated script commands count separately. Automatic batches and clock advances cost zero further actions. Navigation and field edits excluded: lower bound on actual UI effort for this strategy, not a minimum required by the game rules."
  },
  "commands": 610,
  "initialSha256": "79a214cbf11ccd9fe9818e48c1af0e80e3a82407b93e989ef0398ffcf3301479",
  "finalSha256": "ceff95d7d050f76c43a146f078f62f8e8803f94611a784a4e9aef4612ee72fdd",
  "massRelativeError": 0,
  "replay": "not run; see command trace and campaign report for lineage",
  "saveReload": "identical",
  "oneDayContinuation": "identical",
  "saveBytes": 565656
}
```

Full independent replay was not run. Saves, command traces, annual observations and CPU profiles remain local and ignored by Git. Curated documentation and figures are the reviewable artifacts. See [runtime measurements and TypeScript assessment](PERFORMANCE.md).
