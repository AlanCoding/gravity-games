# Inventory composition — 25-year Mars campaign

December 8, 2026. Starts from the normal world with five submitted configurations. Two later policy refreshes each submit Mars construction and settlement configuration again, for **nine successful actions** total. These are recorded in `commands.json`; no inventory grants or per-batch manual commands were used. Clock advances and navigation are excluded from the action count.

The ratio tuning was performed during the campaign. The first refresh adds minimum polymer/carbon machinery; the second increases carbon production and atmospheric capture to match polymer feed demand. Consequently this is a normal-start campaign with recorded interventions, not a replay of the final preset unchanged for all 25 years. Reapplying a composition restarts its scale at the initial tier; existing Items remain.

Run a new campaign using the final preset with:

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-refueling.ts 25 planning/mass-payoff/playthroughs/my-ratio-run
```

Resume a saved campaign with the output path followed by `--resume`. Append `--refresh-mars` to submit the two policy-refresh actions. Do not overwrite this historical evidence when comparing another strategy.

## Result at year 25

| Measure | Result |
|---|---:|
| Configuration actions | 9 |
| Completed locally fueled Mars–LEO returns | 98 |
| Working Mars robots | 1,073 |
| Factories / refineries / chip fabs | 86 / 10 / 1 |
| Stored oxygen gas | 86,948.76 kg |
| Oxygen including committed output | 87,095.03 kg |
| Gas-vessel shells, including filled shells | 31,250 |
| Stored methane / liquid oxygen | 3,145.28 t / 14,286.63 t |
| Stored phosphorus | 1,113.52 kg |
| Mars residents | 0 |
| Planet B | Incomplete |

The first return departs at year 4.271 and reaches LEO at 4.984. Nine returns have completed by the eight-year checkpoint, versus two in the previous refueling test. Inventory totals include ordinary imports; the shell count is not a claim that every shell was manufactured locally. Local tank construction remains an ordinary steel-consuming factory process.

## Remaining limits

The settlement queue waits mainly on polymer, copper and electronics: examples at the final snapshot include 50 t polymer and 22.71 t electronics for a civil-services complex, 10 t polymer for habitats, and 12.80 t copper for habitat installation. These are overlapping target requirements, not quantities to sum into one shopping list. Hydrogen has only 48.45 kg free and about 62.23 kg including committed output. The new carbon ratios help the polymer feed chain but have not established rapid exponential growth.

This run has fewer factories and robots than the older unbalanced 25-year campaign. The composition no longer treats imported robots alone as justification to build a full large-city equipment tier. The result establishes oxygen inventory and reusable refueling, not better growth across every metric or 25-year completion.

Save/reload and one-day continuation match. The reported relative mass discrepancy is zero at this final checkpoint (floating-point arithmetic, not an integer-conservation claim). Full command replay was not run; catalog/policy tuning occurred between recorded segments. `result.json.wallMs` measures only the last resumed segment. `capacity-audit.json` distinguishes free inventory from committed output; regenerate it with `tools/mass_payoff_playthroughs/inventory-audit.ts` and this directory as its argument.

All 382 tests across 57 files and the production build pass. The build retains its bundle-size advisory. No server, commit, push or browser QA.
