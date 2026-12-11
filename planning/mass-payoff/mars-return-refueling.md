# Mars phosphorus and locally fueled returns

Implemented December 8, 2026. Uses existing Items, ProcessBatches, ordered LocationItem production and route schedules.

## Production

The Mars Robot construction policy maintains red phosphorus before bulk industry, moves phosphate refining ahead of competing refinery recipes, and requests the existing mineral/feed chain. Automatic admissions now let an otherwise ready higher-priority recipe drain a busy lower-priority pipeline. Missing feed does not stop unrelated recipes from running. There is no new phosphorus Item or special resource grant.

The starter freight prefill includes purchased carbon capture, water electrolysis, methane synthesis and oxygen liquefaction machinery, power/cooling and compatible empty tanks ahead of the large robot seed. Dedicated chemistry units are also purchasable at $40M each, consistent with the current provisional chemical-plant price. Local construction recipes remain available. These prices are gameplay content, not researched industrial quotations.

The Mars composition grows the fuel machinery and storage. Electrolysis follows hydrogen demand; surplus oxygen uses the existing vent policy. Methane and liquid oxygen targets are sized together against actual owned cryogenic shells, including filled shells. Storage expansion follows production capacity over a transfer window, rather than the whole accumulated fleet. Outputs remain contained Items and departure consumes their contents, leaving empty shells and the single remainder per compatible pool.

## Routes

The Mars service form configures the existing Earth–LEO and LEO–Mars supply schedules plus an explicit empty Mars–LEO ferry. The ferry waits for Mars inventory and the departure window; it cannot purchase fuel. It returns the same spacecraft to LEO, where ordinary supply departures can use it again. “Allow empty spacecraft departures” is an editable route setting. “Carry return fuel from origin” remains a different journey option.

Starhauler's fixed six-engine cluster is represented as 14.4 MN (six times 2.4 MN); dry mass and tank capacities are unchanged. Its Mars-surface-to-LEO envelope uses 6,000 m/s with atmospheric Earth capture. This is an explicit provisional game envelope, not a validated launch/aerocapture trajectory. The generic fully propulsive route remains 10,300 m/s. The model still uses simplified recurring windows.

## First resident startup

The optional settlement goal leaves a prospective first-wave material buffer and idle assisting equipment while there are no resident/incoming obligations. These are automatic-policy spending limits, not privately owned inventory. Manual actions can still use the Items. Phosphate startup work can use the idle refineries so the allowance does not block its own creation. Earth passenger preparation runs ahead of discretionary industrial growth and can prepare a smaller feasible wave. Buffer comparisons tolerate 1e-8 catalog units of floating-point dust.

## Evidence and limits

See [normal-start refueling](playthroughs/mars-refueling/README.md) and [existing city intervention](playthroughs/mars-recovery/README.md). These tests address early return capability and the phosphorus blockage; they do not establish a new 25-year Planet B completion or an optimized reusable fleet. No browser/server validation or old-save migration was attempted.
