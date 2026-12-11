# Planet B — 100-year continuation

**No ending completed.** The game reached exactly **100 Julian years (36,525 days)** from the 2027 start.

## What the strategy did

Continue the earlier industrial/outpost attempt. Maintain and replace the Earth launch business, factories, robots, power, cooling and receiving tanks through ordinary paid purchases. Re-attempt the first support certificate every ten years and at the century endpoint. Since the catalog proves the startup waste cannot be obtained before a certificate, this policy does not spend another century accumulating an unusable support installation. Further Mars investment is suspended at that known gate: the earlier seed is left in place and its factory eventually wears out. This is a maintained Earth business with an idle Mars outpost, not a continuously growing Mars settlement.

The prior example's commands were replayed from a fresh normal world before continuation; no inventory, funds, certificates or counters were injected, and no game-world formulas were changed. [Input](../input.json) · [Result](result.json) · [Replayable commands](commands.json) · [Importable save](save.json).

## At year 100

- Cash: **$58,520,728,548.75**.
- Independently supported residents: **0**.
- Question computation: **0 operations**; **0.000000e+0%** of the current target.
- Question satellites: **0 deployed**, **0 working**, **0 waiting broken**, **0 in committed repair jobs**.
- Policy interruptions: **0**.

## Checkpoints

Checkpoints occur at the next strategy boundary after each ten-year mark; only the final endpoint is exactly year 100.

| Year | Cash ($B) | Working computers | Broken computers | Useful operations |
| ---: | ---: | ---: | ---: | ---: |
| 2.851 | 6.128 | 0 | 0 | 0.000000e+0 |
| 10.079 | 10.182 | 0 | 0 | 0.000000e+0 |
| 20.017 | 15.353 | 0 | 0 | 0.000000e+0 |
| 30.038 | 20.9 | 0 | 0 | 0.000000e+0 |
| 40.058 | 26.071 | 0 | 0 | 0.000000e+0 |
| 50.079 | 31.818 | 0 | 0 | 0.000000e+0 |
| 60.017 | 36.789 | 0 | 0 | 0.000000e+0 |
| 70.038 | 42.536 | 0 | 0 | 0.000000e+0 |
| 80.058 | 47.653 | 0 | 0 | 0.000000e+0 |
| 90.079 | 53.252 | 0 | 0 | 0.000000e+0 |
| 100 | 58.521 | 0 | 0 | 0.000000e+0 |

## Validation and reproduction

**1494 commands** (including 242 original commands) replay to the same final SHA-256 from the normal starting world. Every command boundary has **zero micrograms of mass error**. Save/reload and an additional day of continuation agree exactly. The save passes the actual game ownership/population/certificate checks.

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/century.ts --only planet-b
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/century/planet-b/commands.json
```

Final save SHA-256: `4e13e0f346f9135cfcba6ddc4373e13761cbd7940658d26b6bee4647a91fe459`.

[Overall results and recommended changes](../README.md). This is a bounded strategy experiment, not proof that all possible industrial strategies have been searched.
