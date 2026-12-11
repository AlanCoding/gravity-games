# The Question — 100-year continuation

**No ending completed.** The game reached exactly **100 Julian years (36,525 days)** from the 2027 start.

## What the strategy did

Continue the original 1,000-satellite game from year 12. Manufacture and deploy ten more satellites per load throughout the remaining century. Establish a real LEO workshop with ten repair units and twenty robots, retain dedicated power/cooling stock, and ship spare scientific computers, arrays, radiators and aluminum. Repair broken satellites in concurrent groups lasting at most 30 days. Replace Earth infrastructure shortly before its calendar deadlines, preserve receiving fuel-tank capacity, and resume paused jobs through the ordinary player command. All purchases and flights are paid. The policy keeps the original customer delivery and Starhauler refurbishment automation.

The prior example's commands were replayed from a fresh normal world before continuation; no inventory, funds, certificates or counters were injected, and no game-world formulas were changed. [Input](../input.json) · [Result](result.json) · [Replayable commands](commands.json) · [Importable save](save.json).

## At year 100

- Cash: **$33,662,771,700**.
- Independently supported residents: **0**.
- Question computation: **26818602631200000000000000000 operations**; **2.681860e-4%** of the current target.
- Question satellites: **18140 deployed**, **18060 working**, **0 waiting broken**, **80 in committed repair jobs**.
- Policy interruptions: **0**.

## Checkpoints

Checkpoints occur at the next strategy boundary after each ten-year mark; only the final endpoint is exactly year 100.

| Year | Cash ($B) | Working computers | Broken computers | Useful operations |
| ---: | ---: | ---: | ---: | ---: |
| 12 | 11.08 | 680 | 320 | 2.791553e+26 |
| 20.036 | 12.847 | 2580 | 0 | 7.256418e+26 |
| 30.021 | 15.868 | 4570 | 10 | 1.846215e+27 |
| 40.047 | 18.138 | 6540 | 20 | 3.593148e+27 |
| 50.035 | 21.341 | 8460 | 40 | 5.950303e+27 |
| 60.019 | 23.412 | 10400 | 70 | 8.914981e+27 |
| 70.021 | 26.568 | 12330 | 60 | 1.249367e+28 |
| 80.019 | 28.81 | 14190 | 90 | 1.667424e+28 |
| 90.038 | 31.734 | 16130 | 70 | 2.146389e+28 |
| 100 | 33.663 | 18060 | 0 | 2.681860e+28 |

## Validation and reproduction

**68053 commands** (including 3145 original commands) replay to the same final SHA-256 from the normal starting world. Every command boundary has **zero micrograms of mass error**. Save/reload and an additional day of continuation agree exactly. The save passes the actual game ownership/population/certificate checks.

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/century.ts --only 42
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/century/42/commands.json
```

Final save SHA-256: `4793df29dfcdd027bd5d77ba7fe297497b24f814715afdd46793d70a2197181c`.

[Overall results and recommended changes](../README.md). This is a bounded strategy experiment, not proof that all possible industrial strategies have been searched.
