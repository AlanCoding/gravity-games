# Money Retired — 100-year continuation

**No ending completed.** The game reached exactly **100 Julian years (36,525 days)** from the 2027 start.

## What the strategy did

Continue the earlier industrial/outpost attempt. Maintain and replace the Earth launch business, factories, robots, power, cooling and receiving tanks through ordinary paid purchases. Re-attempt the first support certificate every ten years and at the century endpoint. Since the catalog proves the startup waste cannot be obtained before a certificate, this policy does not spend another century accumulating an unusable support installation. No independent residents are admitted; the ordinary Earth population remains under EarthEconomy.

The prior example's commands were replayed from a fresh normal world before continuation; no inventory, funds, certificates or counters were injected, and no game-world formulas were changed. [Input](../input.json) · [Result](result.json) · [Replayable commands](commands.json) · [Importable save](save.json).

## At year 100

- Cash: **$59,040,366,050**.
- Independently supported residents: **0**.
- Question computation: **0 operations**; **0.000000e+0%** of the current target.
- Question satellites: **0 deployed**, **0 working**, **0 waiting broken**, **0 in committed repair jobs**.
- Policy interruptions: **0**.

## Checkpoints

Checkpoints occur at the next strategy boundary after each ten-year mark; only the final endpoint is exactly year 100.

| Year | Cash ($B) | Working computers | Broken computers | Useful operations |
| ---: | ---: | ---: | ---: | ---: |
| 0.649 | 5.868 | 0 | 0 | 0.000000e+0 |
| 10.012 | 11.37 | 0 | 0 | 0.000000e+0 |
| 20.033 | 16.477 | 0 | 0 | 0.000000e+0 |
| 30.054 | 22.036 | 0 | 0 | 0.000000e+0 |
| 40.074 | 27.143 | 0 | 0 | 0.000000e+0 |
| 50.012 | 32.902 | 0 | 0 | 0.000000e+0 |
| 60.033 | 37.809 | 0 | 0 | 0.000000e+0 |
| 70.054 | 43.568 | 0 | 0 | 0.000000e+0 |
| 80.074 | 48.675 | 0 | 0 | 0.000000e+0 |
| 90.012 | 54.234 | 0 | 0 | 0.000000e+0 |
| 100 | 59.04 | 0 | 0 | 0.000000e+0 |

## Validation and reproduction

**1306 commands** (including 27 original commands) replay to the same final SHA-256 from the normal starting world. Every command boundary has **zero micrograms of mass error**. Save/reload and an additional day of continuation agree exactly. The save passes the actual game ownership/population/certificate checks.

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/century.ts --only money-retired
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/century/money-retired/commands.json
```

Final save SHA-256: `cb15942469b499d6345bd475a9fad210bde043830a33dbc41dfff6d37a3e6492`.

[Overall results and recommended changes](../README.md). This is a bounded strategy experiment, not proof that all possible industrial strategies have been searched.
