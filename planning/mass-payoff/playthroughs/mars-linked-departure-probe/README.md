# Five-year normal-start freight experiment

Same normal start and game rules as [the baseline](../mars-linked-normal/README.md). The controller disables the LEO–Mars freight route whenever physical payload capacity is below 80 tonnes, checking every 15 days. These toggles are ordinary recorded actions, not a new built-in policy.

The starter form priorities are unchanged.

At year 5: **35 working Mars robots**, versus 10 in the baseline. Nine successful configuration actions: four initial submissions and five route toggles. Runtime about 33.5 seconds; not an isolated benchmark. Save/reload and one-day continuation match; no independent full replay.

This isolates departure selection; it alone does not restore the earlier growth rate.

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-departure-probe.ts
```

`result.json`, `commands.json`, and `save.json` preserve the evidence.
