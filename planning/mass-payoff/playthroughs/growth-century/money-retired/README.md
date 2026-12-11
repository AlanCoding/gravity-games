# Money Retired — revised century

**Pause-rule update:** these recorded runs predate the fix that releases robot crews from paused projects. Their saves remain importable; loading the Earth save now frees all 9,485 held robots. The command hashes describe the original rules, and these century campaigns have not been rerun with the new pause behavior. See [current runtime behavior](../../../runtime-model.md).

**Not completed after 100 simulated years.** This is a normal-start campaign: no injected materials, people, clock changes or ending credit.

## Player strategy

Grow the Earth workshop through 200, 400, 1,000 and then 4,000 robots, with up to 512 workshop factories. Keep twenty builders available for other work and a $150M operating reserve, automate refurbishment and robot repairs, and maintain aging site infrastructure. First establish one true-believer block, then attempt ordinary support in doubling groups, waiting for $1.5B per new block before each wave. That funding heuristic is not a guaranteed total-cost quote. Manufacture support capital and intermediates from actual paid feeds. Recycling waits for its own outputs. Retain the workshop outside protected support instead of consuming the means of further expansion.

## Actual result

- Supported residents: **7000**.
- Cash: **$11,620,146,465.749**.
- Recorded endings: **none**.

## Milestones

| Day | Milestone | What actually happened |
| ---: | --- | --- |
| 21 | Normal start | Only the real starter stock and customer invoices; no fixture grants. |
| 73.595 | Industry expanded | 8 free factories, 200 free robots, 200000 kg site arrays. Individual jobs retain rated speed limits. |
| 124.468 | Industry expanded | 32 free factories, 400 free robots, 500000 kg site arrays. Individual jobs retain rated speed limits. |
| 228.561 | Industry expanded | 128 free factories, 1020 free robots, 2000000 kg site arrays. Individual jobs retain rated speed limits. |
| 677.71 | Independent residents admitted | 1000 person-true-believer; 58734210.54524 kg/block acquired through real operations. No startup wastewater, biological residue or service trash purchased or granted. |
| 781.868 | Industry expanded | 512 free factories, 4003 free robots, 4000442 kg site arrays. Individual jobs retain rated speed limits. |
| 1,156.14 | Independent residents admitted | 2000 person; 69448093.54524 kg/block acquired through real operations. No startup wastewater, biological residue or service trash purchased or granted. |
| 3,636.878 | Independent residents admitted | 4000 person; 69448093.54524 kg/block acquired through real operations. No startup wastewater, biological residue or service trash purchased or granted. |

## Observed constraints

At the horizon, **9485 working robots are reserved by paused projects**, with **0 free robots** and **0 free factories**. Pausing retains equipment allocations as well as committed materials. The policy fails to recover an unassigned construction seed; available cash alone does not resume those jobs. This is an allocation/controller limitation, not missing mass or proof that another purchase/recovery strategy is impossible.

- purchase: Insufficient cash
- Cannot produce launch-pad: Needs a working construction robot and power for its charging
- Cannot produce repair-unit: Needs a working construction robot and power for its charging
- Cannot produce factory: Needs a working construction robot and power for its charging

These are outcomes of this disclosed policy, not a proof that every possible strategy fails. A failed command does not receive partial success or free inputs. Capital can expire during a long construction/transport program; it remains as broken inventory. Construction slowdown cannot remove minimum refining power, missing seed factories, paid input requirements or transit windows.

## Inspect and reproduce

[Result](result.json) · [Commands](commands.json) · [Importable save](save.json)

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/growth-century.ts --only money-retired
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/growth-century/money-retired/commands.json
```

**4107 recorded commands** replayed from a normal new game to the identical hash. Exact mass error: **0 µg**. Save/reload and an additional one-day continuation: **identical**. Final SHA-256: `279cb5be969cfcfbed12c7e2502e2e7068f7d3658b1ec0bb0cee2e5276cc08f3`. Browser interaction is tested separately; these transcripts test the simulation and strategy.
