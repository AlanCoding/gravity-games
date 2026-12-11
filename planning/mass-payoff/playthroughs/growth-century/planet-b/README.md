# Planet B — revised century

**Pause-rule update:** this recorded run predates robot release on pause. Its save remains importable; its command hashes describe the original rules. This century campaign has not been rerun with the new pause behavior. See [current runtime behavior](../../../runtime-model.md).

**Not completed after 100 simulated years.** This is a normal-start campaign: no injected materials, people, clock changes or ending credit.

## Player strategy

Expand Earth industry, deliver the original Mars seed, then transport the refinery bill in two exact manifests. Subsequent missions deliver two raw panel/factory/robot/radiator kits each. Renew a small construction power supply while accumulating the other panel components as stable inventory; assemble the 213 t power installation together, so early panels do not expire before the last shipment. Defer refinery assembly until operating power is present, then build fresh gas vessels from imported steel. Process real local fayalite, then attempt another local robot construction tree and the first true-believer support block. This is an imported bootstrap policy, not a completed autonomous Martian supply chain. After the local tree fails, the policy records that frontier and maintains Earth operations through the remaining century; it does not silently grant Mars a replacement chain.

## Actual result

- Supported residents: **0**.
- Cash: **$47,950,322,591.728**.
- Recorded endings: **none**.

## Milestones

| Day | Milestone | What actually happened |
| ---: | --- | --- |
| 21 | Normal start | Only the real starter stock and customer invoices; no fixture grants. |
| 73.595 | Industry expanded | 8 free factories, 200 free robots, 200000 kg site arrays. Individual jobs retain rated speed limits. |
| 124.468 | Industry expanded | 32 free factories, 400 free robots, 500000 kg site arrays. Individual jobs retain rated speed limits. |
| 228.561 | Industry expanded | 128 free factories, 1020 free robots, 2000000 kg site arrays. Individual jobs retain rated speed limits. |
| 530.667 | Mars fleet staged in LEO | 4 purchased dry Frostfires, 1 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 1,040 | Mars orbit reached | 4 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 1,041.3 | Mars factory operating | Delivered the original seed and built a robot at Mars through its real local construction solution. |
| 1,342.4 | Mars fleet staged in LEO | 4 purchased dry Frostfires, 1 exact 28000 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 1,820 | Mars orbit reached | 4 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 2,121.4 | Mars fleet staged in LEO | 4 purchased dry Frostfires, 1 exact 25000 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 2,600 | Mars orbit reached | 4 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 2,600.3 | Refinery materials delivered | Two exact manifests delivered the full 50 t bill despite the 49.091 t whole-craft payload ceiling. Assembly waits for the power installation, avoiding calendar expiry before first use. |
| 3,209.412 | Mars fleet staged in LEO | 8 purchased dry Frostfires, 2 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 4,160 | Mars orbit reached | 8 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 4,795.412 | Mars fleet staged in LEO | 8 purchased dry Frostfires, 2 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 5,720 | Mars orbit reached | 8 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 6,355.412 | Mars fleet staged in LEO | 8 purchased dry Frostfires, 2 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 7,280 | Mars orbit reached | 8 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 8,142.409 | Mars fleet staged in LEO | 8 purchased dry Frostfires, 2 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 8,840 | Mars orbit reached | 8 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 9,577.412 | Mars fleet staged in LEO | 8 purchased dry Frostfires, 2 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 10,400 | Mars orbit reached | 8 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 11,792.412 | Mars fleet staged in LEO | 8 purchased dry Frostfires, 2 exact 30500 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 12,740 | Mars orbit reached | 8 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 12,979.3 | Mars power installation assembled | 213 tonnes of arrays assembled from accumulated component shipments; service life begins on completion, not on arrival of the first raw kit. |
| 13,280.4 | Mars fleet staged in LEO | 4 purchased dry Frostfires, 1 exact 28000 kg cargo loads, descent tanks and departure propellant reached LEO on paid Earth launches. |
| 13,540.4 | Mars orbit reached | 4 real transfer/capture journeys completed; descent tanks came as cargo on preceding freighters. No assumed Mars supplier. |
| 13,618.527 | Mars mineral processed | Actual local fayalite became iron, silicon, contained oxygen and slag. Refining power remained at its authored minimum; only construction was slowed. |

## Observed constraints

- A booster and available launch pad are required
- solution: No executable local building solution. No local building solution for steel · No local building solution for robot repair factory · Cannot complete Construction robot with local materials and working equipment

These are outcomes of this disclosed policy, not a proof that every possible strategy fails. A failed command does not receive partial success or free inputs. Capital can expire during a long construction/transport program; it remains as broken inventory. Construction slowdown cannot remove minimum refining power, missing seed factories, paid input requirements or transit windows.

## Inspect and reproduce

[Result](result.json) · [Commands](commands.json) · [Importable save](save.json)

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/growth-century.ts --only planet-b
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/growth-century/planet-b/commands.json
```

**6968 recorded commands** replayed from a normal new game to the identical hash. Exact mass error: **0 µg**. Save/reload and an additional one-day continuation: **identical**. Final SHA-256: `6c484b5856545281766a0023f5b058a3921b6433d686e328780053a8fb60b1f7`. Browser interaction is tested separately; these transcripts test the simulation and strategy.
