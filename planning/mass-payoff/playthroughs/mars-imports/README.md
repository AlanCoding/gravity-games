# Mars paid-import continuation

December 8, 2026. Starts from the preserved `mars-ratios` year-25 save and trace. One ordinary Mars-service reconfiguration applies the larger starter buffers and Earth cargo purchasing. There are **10 submitted configuration actions across the entire history**, nine inherited and one new. No manual purchases, launches, free inventory or per-process controller actions.

Run from the repository root:

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-imports.ts
```

The default endpoint is year 26.5. Observe LEO–Mars manifests during their flight and confirm completion at their finish times. `imports.json` contains the observed cargo, departure and arrival records. This is a continuation with revised rules, not a fresh-start replay of the final catalog.

| New observed Mars deliveries | Mass |
|---|---:|
| Polymer | 999,352.10 kg |
| Native copper | 250,000.00 kg |
| Electronics | 773,652.51 kg |

At year 26.5, remaining Mars stock is **704,889.03 kg polymer**, **229,950.79 kg copper**, and **452,441.17 kg electronics**. Factory count grows from 86 to 108, working robots from 1,073 to 1,239. The continuation also completes 37 locally fueled return flights. There are still no Mars residents or Planet B completion; this test establishes replenishment through actual routes, not completion of every settlement requirement.

The run took 73.4 seconds on this host. Save/reload and one-day continuation are identical; reported relative mass discrepancy is zero. Full replay of the entire historical command trace was not run. `result.json`, `commands.json`, `progress.json`, `save.json`, `imports.json` and `returns.json` preserve the evidence.

All 386 tests / 58 files and production build pass. No browser QA, commit, push or server.
