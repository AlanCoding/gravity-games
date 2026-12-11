# The Answer — revised century

**Pause-rule update:** this recorded run predates robot release on pause. Its save remains importable; its command hashes describe the original rules. This century campaign has not been rerun with the new pause behavior. See [current runtime behavior](../../../runtime-model.md).

**Not completed after 100 simulated years.** This is a normal-start campaign: no injected materials, people, clock changes or ending credit.

## Player strategy

Grow the workshop to 1,000 robots and 128 factories, add launch pads, and deliver an orbital repair station. Build up to 1,000 AI satellites for the existing capped market, then make and launch Question satellites in exact ten-craft loads. Deliver real spare parts and replacement station equipment; repair whole satellites in orbit. Keep Earth launch/refurbishment and maintenance running. The 10^34-operation target is unchanged, and no remote manufacturing or free launches are assumed.

## Actual result

- Supported residents: **0**.
- Cash: **$58,077,697,070.987**.
- Recorded endings: **none**.
- Delivered **1000 AI** and **12570 Question** satellites; **1344 Question satellites working** at the end.
- Computation: **3992400860688000000000000000 / 10000000000000000000000000000000000 operations**, or **3.992401e-5%**.

## Milestones

| Day | Milestone | What actually happened |
| ---: | --- | --- |
| 21 | Normal start | Only the real starter stock and customer invoices; no fixture grants. |
| 72.18 | Industry expanded | 8 free factories, 200 free robots, 200000 kg site arrays. Individual jobs retain rated speed limits. |
| 120.187 | Industry expanded | 32 free factories, 400 free robots, 500000 kg site arrays. Individual jobs retain rated speed limits. |
| 218.837 | Industry expanded | 128 free factories, 1021 free robots, 2000000 kg site arrays. Individual jobs retain rated speed limits. |
| 439.078 | Orbital maintenance station | Ten real repair units, twenty robots and separate power/cooling delivered to LEO. No replacement satellites or repair materials are granted. |
| 1,191.745 | Operating fleet expanded | 500 AI and 0 Question satellites delivered; fixed 10^34 target unchanged. |
| 1,947.745 | Operating fleet expanded | 1000 AI and 0 Question satellites delivered; fixed 10^34 target unchanged. |
| 2,717.745 | Operating fleet expanded | 1000 AI and 500 Question satellites delivered; fixed 10^34 target unchanged. |
| 3,501.745 | Operating fleet expanded | 1000 AI and 1000 Question satellites delivered; fixed 10^34 target unchanged. |
| 4,271.745 | Operating fleet expanded | 1000 AI and 1500 Question satellites delivered; fixed 10^34 target unchanged. |
| 5,041.745 | Operating fleet expanded | 1000 AI and 2000 Question satellites delivered; fixed 10^34 target unchanged. |
| 5,909.745 | Operating fleet expanded | 1000 AI and 2500 Question satellites delivered; fixed 10^34 target unchanged. |
| 7,169.745 | Operating fleet expanded | 1000 AI and 3000 Question satellites delivered; fixed 10^34 target unchanged. |
| 8,659.845 | Operating fleet expanded | 1000 AI and 3500 Question satellites delivered; fixed 10^34 target unchanged. |
| 10,171.845 | Operating fleet expanded | 1000 AI and 4000 Question satellites delivered; fixed 10^34 target unchanged. |
| 12,129.436 | Operating fleet expanded | 1000 AI and 4500 Question satellites delivered; fixed 10^34 target unchanged. |
| 13,641.436 | Operating fleet expanded | 1000 AI and 5000 Question satellites delivered; fixed 10^34 target unchanged. |
| 14,957.541 | Operating fleet expanded | 1000 AI and 5500 Question satellites delivered; fixed 10^34 target unchanged. |
| 16,469.541 | Operating fleet expanded | 1000 AI and 6000 Question satellites delivered; fixed 10^34 target unchanged. |
| 17,981.541 | Operating fleet expanded | 1000 AI and 6500 Question satellites delivered; fixed 10^34 target unchanged. |
| 19,493.541 | Operating fleet expanded | 1000 AI and 7000 Question satellites delivered; fixed 10^34 target unchanged. |
| 21,019.541 | Operating fleet expanded | 1000 AI and 7500 Question satellites delivered; fixed 10^34 target unchanged. |
| 23,066.599 | Operating fleet expanded | 1000 AI and 8000 Question satellites delivered; fixed 10^34 target unchanged. |
| 24,578.599 | Operating fleet expanded | 1000 AI and 8500 Question satellites delivered; fixed 10^34 target unchanged. |
| 26,090.599 | Operating fleet expanded | 1000 AI and 9000 Question satellites delivered; fixed 10^34 target unchanged. |
| 27,616.599 | Operating fleet expanded | 1000 AI and 9500 Question satellites delivered; fixed 10^34 target unchanged. |
| 28,806.599 | Operating fleet expanded | 1000 AI and 10000 Question satellites delivered; fixed 10^34 target unchanged. |
| 30,147.398 | Operating fleet expanded | 1000 AI and 10500 Question satellites delivered; fixed 10^34 target unchanged. |
| 31,659.398 | Operating fleet expanded | 1000 AI and 11000 Question satellites delivered; fixed 10^34 target unchanged. |
| 33,185.398 | Operating fleet expanded | 1000 AI and 11500 Question satellites delivered; fixed 10^34 target unchanged. |
| 35,149.45 | Operating fleet expanded | 1000 AI and 12000 Question satellites delivered; fixed 10^34 target unchanged. |
| 36,297.45 | Operating fleet expanded | 1000 AI and 12500 Question satellites delivered; fixed 10^34 target unchanged. |

## Observed constraints

- The horizon ended before the objective was reached.

These are outcomes of this disclosed policy, not a proof that every possible strategy fails. A failed command does not receive partial success or free inputs. Capital can expire during a long construction/transport program; it remains as broken inventory. Construction slowdown cannot remove minimum refining power, missing seed factories, paid input requirements or transit windows.

## Inspect and reproduce

[Result](result.json) · [Commands](commands.json) · [Importable save](save.json)

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/growth-century.ts --only 42
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/growth-century/42/commands.json
```

**65230 recorded commands** replayed from a normal new game to the identical hash. Exact mass error: **0 µg**. Save/reload and an additional one-day continuation: **identical**. Final SHA-256: `04c1d15dd21f0f31a3184026f649e71755cd4091e657c61541a69f61c1d18d7b`. Browser interaction is tested separately; these transcripts test the simulation and strategy.
