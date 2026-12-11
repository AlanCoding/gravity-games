# Earth repair priority comparison

See [implementation and results](../../reduce-and-performance.md).

The source is `../mars-growing-freight/save.json`. `control-*` and `reduce-*` contain the respective 180-day command trace, daily samples, final save and validation. Reduce adds one configuration action to the source strategy. Automatic batches and clock advances are not counted as user actions.

Reproduce from the repository root:

```sh
npx vite-node tools/mass_payoff_playthroughs/reduce-performance.ts /tmp/reduce-comparison 180
npx vite-node tools/mass_payoff_playthroughs/benchmark-advance.ts planning/mass-payoff/playthroughs/mars-growing-freight/save.json /tmp/benchmark.json 30
```

`benchmark-before.json` and `benchmark-after.json` preserve isolated timings and the identical final-state hash. `call-counts.json` preserves separate precise-coverage observations; do not use coverage timing as a runtime benchmark.
