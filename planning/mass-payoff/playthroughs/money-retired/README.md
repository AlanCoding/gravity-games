# Money Retired — bootstrap independent industry on Earth

**Result: blocked. Unreachable first-certificate startup inputs; no residents independently supported.**

This is an executed strategy attempt from the normal $5B start, not an injected endgame fixture. No ending was awarded unless it appears in the runtime's ending ledger.

## What the player had to do

1. Deliver the ten supplied customer satellites with a full-load schedule, and enable recurring refurbishment with operation input purchases.
2. Manufacture eight factories from bought feedstock. Buy batteries and the exact metal/electronic inputs, then queue the game's own robot building solution. It makes power electronics and 100 robots.
3. Manufacture ten 100 t vessels in parallel. Their factories, robots, power, steel and 100-day construction time are real.
4. Attempt one 1,000-resident closed-support block before scaling to billions. Inspect the failed certificate and try each producer of the inaccessible startup wastes.
5. Stop when every one of those producers requires the certificate that is not yet obtainable. The retirement command correctly refuses unsupported residents.

## Executed result

- Simulated time: **237.042 days**.
- Cash remaining: **$5,868,251,750**.
- Customer payloads actually delivered: **15**.
- Independently supported residents: **0**.
- Runtime ending timestamps: **none**.

## Milestones

| Day | Date | Milestone | What happened |
| ---: | --- | --- | --- |
| 0 | 2027-01-01 | Normal start | Unmodified initialWorld(): $5B, starter fleet and industry, actual customer and NASA cargo. |
| 21 | 2027-01-22 | First invoices paid | A full-load schedule delivered the ten real customer satellites; returning ships enter the standing refurbishment process. |
| 137.042 | 2027-05-18 | Automatic industrial expansion | 8 factories and 100 robots built. The robot tree manufactured its power electronics; batteries were purchased as explicit intermediates. |
| 237.042 | 2027-08-26 | Reservoir production works | 10 ordinary 100 t industrial vessels were manufactured from purchased steel, with actual factory occupancy, working robots and power. |
| 237.042 | 2027-08-26 | First support block blocked | The certificate requires spent service materials whose only producers are themselves certificate-only operations. Buying more factories or waiting cannot create the first inputs. |

## Actual rejected commands

- **support-person:** Operate this through a certified support installation
- **support-biomatter:** Operate this through a certified support installation
- **provide-civil-services:** Operate this through a certified support installation
- **certify 1 support blocks at earth:** Support needs 57 inventory entries; first: biomatter
- **retire legacy economy:** Independent support does not cover every person

The first certificate needs wastewater, biological residue and service trash. No initial location stocks or cash offers provide them. Their only producing recipes are certificate-only operations. The catalog-wide producer audit is in [objective-reference.json](../objective-reference.json); this is a first-certificate deadlock, not merely a missing factory or a failed search heuristic.

## Reproduce or inspect

From the repository root:

```sh
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --only money-retired
./node_modules/.bin/vite-node tools/mass_payoff_playthroughs/run.ts --replay planning/mass-payoff/playthroughs/money-retired/commands.json
```

[Strategy input](../inputs/money-retired.json) · [Full result](result.json) · [Replayable commands](commands.json) · [Importable game save](save.json)

Validation: **27 recorded commands**, replayed from a new normal world to the identical SHA-256; all command boundaries conserve exact mass with **zero micrograms of error**; rejected commands leave state unchanged; save/reload and an additional one-day continuation agree exactly. There is no browser-interaction claim.

Final save SHA-256: `6786b2da04ef1234c7c14c9282835a4fc9b48ee3399bad366bada23b8e62c06c`.
