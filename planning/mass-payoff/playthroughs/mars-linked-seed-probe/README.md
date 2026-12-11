# Five-year normal-start freight experiment

Same normal start and game rules as [the baseline](../mars-linked-normal/README.md). The controller disables the LEO–Mars freight route whenever physical payload capacity is below 80 tonnes, checking every 15 days. These toggles are ordinary recorded actions, not a new built-in policy.

The Mars starter form additionally raises the 1,000-robot seed priority from 100 to 116, ahead of bulk polymer/electronics buffers.

At year 5: **1000 working Mars robots**, versus 10 in the baseline. Nine successful configuration actions: four initial submissions and five route toggles. Runtime about 49.8 seconds; not an isolated benchmark. Save/reload and one-day continuation match; no independent full replay.

This exact save and its complete command prefix were continued to year 25 in [the seed-first campaign](../mars-linked-seeded-normal/README.md). No inventory was granted or edited.

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-departure-probe.ts --seed-first
```

`result.json`, `commands.json`, and `save.json` preserve the evidence.
