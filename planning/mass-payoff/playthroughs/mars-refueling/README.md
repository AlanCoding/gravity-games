# Early Mars return service — normal start

December 8, 2026. Run `npx vite-node tools/mass_payoff_playthroughs/mars-refueling.ts 8` from the repository root.

Five successful submitted configurations: daily production cadence, Earth orbital industry, Mars supply service, Mars construction composition, and the settlement goal. Then only clock advances. Automatic production/launches are not manual actions; navigation and individual field edits are excluded from this action count.

The service includes Earth–LEO, LEO–Mars surface, and an empty Mars–LEO ferry. The return waits for locally produced methane and liquid oxygen. The starter import list pays for and transports the necessary chemistry machinery, power, cooling and tanks before the large robot seed. No fuel is purchased by the Mars return schedule.

| Return | Mars departure year | LEO arrival year | Methane | Liquid oxygen |
|---|---:|---:|---:|---:|
| First | 4.2710 | 4.9837 | 110.236 t | 396.851 t |
| Second | 6.4066 | 7.1192 | 110.236 t | 396.851 t |

Arrival time is the completed flight's scheduled finish, confirmed absent from active flights at the subsequent observation. The same spacecraft becomes LEO inventory again. Final year 8: 1,000 robots, 80 factories, 12 refineries, one chip fab and 2 t phosphorus on Mars; no residents or Planet B. Phosphorus totals can include normal purchased imports; the separate recipe regression proves local phosphate refining runs.

The full run took about 132 seconds on this host. `result.json` currently records the shorter final reload/verification pass, not full simulation runtime. Save/reload and one-day continuation are identical. Relative mass discrepancy is approximately 2.07e-16. Independent full command replay was not run. `commands.json`, `returns.json`, `progress.json` and `save.json` contain the evidence.

This proves early return capability, not an efficient closed fleet or completion in 25 years. Return throughput is still limited by local chemical production, storage and windows. The fixed thrust and atmospheric capture assumptions are documented in [the implementation notes](../../mars-return-refueling.md).

Validation suite: 376 tests across 56 files pass; production build passes with its bundle-size advisory. No manual browser QA, commit, push or server.
