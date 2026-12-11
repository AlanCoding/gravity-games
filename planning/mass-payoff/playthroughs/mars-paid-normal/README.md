# Fresh normal-start Mars campaign with paid route cargo

December 8, 2026. **Planet B was not reached in 25 years.** There were no Mars residents, prepared passengers or game-over event at the endpoint.

This is a fresh `initialWorld()` run with the updated starter pack, paid Earth cargo departures and current construction ratios. No prior save, policy refresh, inventory grant or runtime-rule change was used during the campaign. The previous `mars-imports` report was a continuation; this one tests the complete normal start.

## Strategy and action count

Five successful submitted configuration actions, zero failed actions:

1. Set daily production cadence.
2. Enable Earth orbital-industry construction.
3. Configure the Mars starter-pack service with a fleet limit of 32 (the existing policy subsequently scales it).
4. Enable Mars industrial construction.
5. Set the Mars settlement goal to 1,000,000.

Then only advance the clock. Automatic purchases, construction and departures require no further submitted actions. Navigation and field edits are excluded: this is five configuration submissions, not a claim of five literal clicks.

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-refueling.ts 25 planning/mass-payoff/playthroughs/a-new-normal-run
```

Use a new output directory to preserve this evidence.

## Final state

| Measure | Year 25 |
|---|---:|
| Mars residents / prepared passengers | 0 / 0 |
| Working construction robots | 3,507 |
| Factories | 330 |
| Refineries | 41 |
| Chip fabs | 4 |
| Completed locally fueled Mars–LEO returns | 265 |
| Cash | $184.80 trillion |
| Polymer in Mars inventory | 503.81 t |
| Native copper | 217.15 t |
| Electronics | 326.01 t |
| Oxygen gas | 336.95 t |
| Steel / graphite | approximately zero / zero |
| Methane / liquid oxygen | 7,886.34 t / 46,828.40 t |

The increased imports and refueling work. Money, polymer, copper, electronics and oxygen are not the endpoint's immediate first-resident blockers.

Annual observations (years rounded for this table):

| Year | Robots | Factories | Refineries | Fabs | Residents |
|---|---:|---:|---:|---:|---:|
| 5 | 1,000 | 1 | 1 | 0 | 0 |
| 10 | 990 | 46 | 5 | 0 | 0 |
| 15 | 1,084 | 86 | 10 | 0 | 0 |
| 20 | 1,466 | 135 | 14 | 1 | 0 |
| 25 | 3,507 | 330 | 41 | 4 | 0 |

The first annual snapshot containing a chip fab is year 16.016. The population planner explicitly waits for a fab, even though the relaxed true-believer admission check does not itself require one. Thus the current controller delays the human-support buildout for roughly the first sixteen years.

## Actual remaining blockers

### 1. The immediate first-resident gate is a 5.07 t steel reserve

The final relaxed admission check reports **5,067.6 kg missing steel and no other missing equipment or material for one additional true believer**. Mars has effectively no steel and no committed steel output. This is an inventory reserve check, not a shortage of iron minerals or a claim that each person requires a private factory.

The first-admission protection in `firstAdmissionAllowance` covers selected food/gas/medical/polymer/phosphorus inputs but omits steel and electronics. Other automatic construction can therefore consume those admission reserves. Read-only spot checks also found steel as the immediate gate around year 20, and 1,739.2 kg electronics around year 24. The bottleneck changes as supplies arrive and industry spends them.

For a full additional wave of 1,000, the final admission check also needs 101.06 t food, 597.58 t liquid water, 3.44 t each medical supplies and textiles, 3.09 t precision parts, and 21.70 t steel. Clearing the first-person gate alone would not complete Planet B.

### 2. Local carbon and steel production are starved of shared feed

There are 82 CO₂-to-carbon units and 20 steelmaking units. Both recipes are waiting for local inputs, with no graphite or steel output committed at the endpoint. Available CO₂ is zero; a capture batch will supply 56.608 t later. The active methane batch already owns 31.392 t CO₂.

The machine iteration admits methane before CO₂-to-carbon production. Proportional recipe selection currently works within each actor type; it does not arbitrate shared feed between these different machine types. This is a scheduling limitation, not an absence of carbon on Mars. The carbon shortage also holds up batteries and additional robots.

### 3. Refinery admission fails to shrink a batch to available power

The refinery reports insufficient electric power for fayalite refining, which supplies silicon for panels. At the final checkpoint, 41 refineries are free, but the site has only **187.66 MW free power**. A full 41-machine daily batch requires **205 MW**.

Read-only production quotes confirm:

- 41 machines: rejected for insufficient power.
- 37 machines: feasible, completing the same daily operation with lower aggregate output.

No probe batch was actually started. The automatic admission path rejects the oversized batch instead of reducing it. Panel production and therefore power expansion can be delayed despite usable free capacity.

### 4. The import backstop is waiting in LEO

LEO contains **2,752.2 t steel and 45.18 t graphite**. Earth purchasing has already provided those materials. The LEO–Mars service has no flight underway at the endpoint and reports the next departure window in **228 days**, before adding transit time. This is transport timing, not an unavailable Earth offer or insufficient cash.

### 5. The city remains far below the objective's scale

Planet B requires one million residents plus independent support. The final independent-capacity query still requires, among other equipment, 21,041 additional online minimal habitats, 999 civil-services complexes and 11,258 refineries under the current game model. The existing colony has 23 online minimal habitats and one civil-services complex. Those are current model requirements, not independently established engineering minima.

Fixing the reserve and scheduling problems should unblock useful work, but this run does not prove that those fixes alone would achieve the million-resident objective within 25 years.

## Evidence and validation

- `commands.json`: all 310 recorded commands: five configurations plus 305 time advances.
- `progress.json`, `returns.json`, `save.json`, `result.json`: observed campaign state and outcomes.
- `outcome-audit.json`: admission deficits, inventory and committed output, upstream stocks, machine order, active batches and read-only refinery feasibility probes.
- `capacity-audit.json`: compact stock/capacity summary.
- `run-context.json`: command and runtime-source fingerprint.

Regenerate the read-only diagnosis with:

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-outcome-audit.ts planning/mass-payoff/playthroughs/mars-paid-normal
```

The simulation took **922.84 seconds (15 min 23 sec)** on this host. Save/reload and one-day continuation are identical; reported relative mass discrepancy is zero at the endpoint. Independent full command replay was not run. The production build passes with its existing bundle-size advisory. No game code was changed for this rerun; only diagnostic tooling and reports were added. No commit, push, server or browser QA.
