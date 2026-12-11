# The Question — manufacture and deploy a computing fleet

**Result: horizon-reached. The configured fleet/observation budget ended with real computation progress, far below the current target. This is not proof that all possible strategies fail.**

This is an executed strategy attempt from the normal $5B start, not an injected endgame fixture. No ending was awarded unless it appears in the runtime's ending ledger.

## What the player had to do

1. Fund the opening with actual customer deliveries and set up standing refurbishment. Expand factories and robots through real construction.
2. For each load, manufacture scientific computers, additional solar arrays and radiators, then assemble whole Question satellites. Buying basic recipe inputs is enabled; no complete satellites are bought.
3. A greedy algorithm picks the largest parallel batch that the production compiler accepts, up to the configured cap. It waits for completion before the next group.
4. Launch up to ten satellites per reusable Starhauler, using exact normal fuel and service quotes. Maintain the customer schedule in parallel.
5. Continue until the configured deployment count or time horizon, then observe the fleet through the horizon. Calendar failures remain enabled. This first policy leaves expired satellites in orbit and does not repair them.

## Executed result

- Simulated time: **4,383 days**.
- Cash remaining: **$11,080,169,450**.
- Customer payloads actually delivered: **125**.
- Independently supported residents: **0**.
- Runtime ending timestamps: **none**.
- Question satellites: **1000 delivered, 680 working, 320 broken**.
- Useful computation: **279155325600000000000000000 / 10000000000000000000000000000000000 operations** (2.7916e-6%).
- At the final working fleet's rate, ignoring replacement and future growth, the remaining workload would take **466,001,278.374 years**. This is a rate comparison, not an executed completion forecast.

## Milestones

| Day | Date | Milestone | What happened |
| ---: | --- | --- | --- |
| 0 | 2027-01-01 | Normal start | Unmodified initialWorld(): $5B, starter fleet and industry, actual customer and NASA cargo. |
| 21 | 2027-01-22 | First invoices paid | A full-load schedule delivered the ten real customer satellites; returning ships enter the standing refurbishment process. |
| 137.042 | 2027-05-18 | Automatic industrial expansion | 8 factories and 100 robots built. The robot tree manufactured its power electronics; batteries were purchased as explicit intermediates. |
| 155.142 | 2027-06-05 | 10 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 318.042 | 2027-11-15 | 100 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 499.8 | 2028-05-14 | 200 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 681.8 | 2028-11-12 | 300 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 864.8 | 2029-05-14 | 400 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 1,047.8 | 2029-11-13 | 500 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 1,229.8 | 2030-05-14 | 600 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 1,412.8 | 2030-11-13 | 700 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 1,594.8 | 2031-05-14 | 800 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 1,777.8 | 2031-11-13 | 900 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 1,960.8 | 2032-05-14 | 1000 Question satellites delivered | Whole fixed-purpose satellites built from purchased feedstock and manufactured intermediates, then launched on the ordinary reusable fleet. |
| 4,383 | 2039-01-01 | Observation horizon | The clock ran normally, including satellite expiry and commercial/refurbishment automation. Broken satellites remain physical orbital stock; this policy does not replace or repair them. |


## Reproduce or inspect

From the repository root:

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --only 42
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/42/commands.json
```

[Strategy input](../inputs/42.json) · [Full result](result.json) · [Replayable commands](commands.json) · [Importable game save](save.json)

Validation: **3145 recorded commands**, replayed from a new normal world to the identical SHA-256; all command boundaries conserve exact mass with **zero micrograms of error**; rejected commands leave state unchanged; save/reload and an additional one-day continuation agree exactly. There is no browser-interaction claim.

Final save SHA-256: `27735f2ead590e4d1bafdec5a96ff424651ed2391d383836d6573e68105ceebb`.
