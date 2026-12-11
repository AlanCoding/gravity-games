# Planet B — deliver a working Mars seed

**Result: blocked. Mars seed delivered and operated; first support certificate is unreachable, so resident admission and Planet B remain blocked.**

This is an executed strategy attempt from the normal $5B start, not an injected endgame fixture. No ending was awarded unless it appears in the runtime's ending ledger.

## What the player had to do

1. Earn the opening customer payments and automate whole-ship refurbishment. Build eight extra factories and an automatic tree of 100 additional robots.
2. Purchase four empty Frostfires and an explicit imported Mars seed. Lift the craft, seed and every cryogenic cargo vessel to LEO on actual Starhaulers.
3. Keep descent fuel separate from departure fuel. The tank-draining rule consumes smaller fills first, so use 42 t departure-oxygen vessels and preserve the 43 t cargo vessels. This is a working but awkward manual workaround.
4. Wait for the 780-day transfer window. Send two oxygen freighters, one hydrogen freighter and the seed freighter to Mars orbit. All four perform propulsive capture.
5. Refuel from the delivered tanks, land the 30.5 t seed, and let its local building solution assemble one more robot.
6. Attempt certification before migration. The first support certificate fails; passenger preparation is also refused.

## Executed result

- Simulated time: **1,041.3 days**.
- Cash remaining: **$6,128,155,648.75**.
- Customer payloads actually delivered: **30**.
- Independently supported residents: **0**.
- Runtime ending timestamps: **none**.

## Milestones

| Day | Date | Milestone | What happened |
| ---: | --- | --- | --- |
| 0 | 2027-01-01 | Normal start | Unmodified initialWorld(): $5B, starter fleet and industry, actual customer and NASA cargo. |
| 21 | 2027-01-22 | First invoices paid | A full-load schedule delivered the ten real customer satellites; returning ships enter the standing refurbishment process. |
| 137.042 | 2027-05-18 | Automatic industrial expansion | 8 factories and 100 robots built. The robot tree manufactured its power electronics; batteries were purchased as explicit intermediates. |
| 580.985 | 2028-08-03 | Mars fleet staged in LEO | Four purchased dry Frostfires, the 30.5 t construction seed, descent-fuel cargo and separate departure propellant reached LEO on paid Earth launches. |
| 1,040 | 2029-11-06 | Mars orbit reached | Four real transfer/capture journeys completed. The descent tanks are cargo delivered by three preceding freighters; there is no assumed Mars supplier. |
| 1,041.3 | 2029-11-07 | Mars builds a robot | The landed factory and ten robots assembled an eleventh robot from delivered components, using only local solar power/cooling. This seed still depends on imports. |
| 1,041.3 | 2029-11-07 | Settlement gate reached | Mars industry works, but the same first-certificate deadlock prevents admission; no people were teleported or sent without supported capacity. |

## Actual rejected commands

- **support-person:** Operate this through a certified support installation
- **support-biomatter:** Operate this through a certified support installation
- **provide-civil-services:** Operate this through a certified support installation
- **certify 1 support blocks at mars:** Support needs 55 inventory entries; first: biomatter
- **prepare first Mars passenger:** Prepare sufficient closed Mars admission capacity first

The first certificate needs wastewater, biological residue and service trash. No initial location stocks or cash offers provide them. Their only producing recipes are certificate-only operations. The catalog-wide producer audit is in [objective-reference.json](../objective-reference.json); this is a first-certificate deadlock, not merely a missing factory or a failed search heuristic.

## Reproduce or inspect

From the repository root:

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --only planet-b
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/planet-b/commands.json
```

[Strategy input](../inputs/planet-b.json) · [Full result](result.json) · [Replayable commands](commands.json) · [Importable game save](save.json)

Validation: **242 recorded commands**, replayed from a new normal world to the identical SHA-256; all command boundaries conserve exact mass with **zero micrograms of error**; rejected commands leave state unchanged; save/reload and an additional one-day continuation agree exactly. There is no browser-interaction claim.

Final save SHA-256: `25c5d4f2280e68d325472997500f3526b08c2b13ede1abfb4a303a9c1b535df4`.
