# Orbital businesses and reinvestment

Updated December 7, 2026. The user wants a strong capital-growth loop and considers the substantial chip-fab prerequisite acceptable for MVP if other industries can scale enough to fund it. Chip-fab bills, mass equations, robot work, transport physics and human-capacity rules are unchanged by this adjustment.

## Correction to the old economic conclusion

The previous runtime paid $1,000/day per AI satellite and $33/day per internet satellite, with a **shared $1 million/day ceiling**. Even an arbitrarily large fleet could earn only $365.25 million/year, or $9.13B over 25 years. That artificial ceiling was the main ingredient in the earlier $31.25B total-income bound.

The uncapped unit returns were also too low to repay the offered hardware before its five-year lifetime ended: $1.825M lifetime receipts against an $8M AI satellite purchase, and about $60,225 against a $1M internet satellite purchase, before launches. Manufacturing could reduce acquisition cost, but did not cure the shared revenue ceiling.

The earlier Mars campaign deployed **zero AI satellites and zero player-owned internet satellites**. It earned customer delivery fees. That strategy did not test a reinvesting business. Its physical results remain valid historical evidence, but its income-ceiling conclusion no longer applies.

## Current MVP assumptions

Follow-up: AI receipts are now $500,000/day per operating unit, targeting $1.1688T/year at 6,400 units. This is an explicit balance assumption requested for the late-game economy. The earlier executed runs below used $20,000/day and retain their historical results.

| Whole operating Item | Operating receipts per day | Per year | Offered purchase price |
|---|---:|---:|---:|
| Commercial AI satellite | $500,000 | $182.625M | $8M |
| Internet satellite | $2,000 | $730,500 | $1M |

These are provisional game-balance receipts, not real-world company valuations, predictions or a claim of measured market demand. Capital purchases, manufacturing, deployment, fuel and replacement remain separately paid. Both types still have five-year lifetimes. Manufacturing remains an alternative to buying whole hardware.

There is **no shared revenue cap**. Each service pays for physically deployed, functioning stock in the existing eligible operating locations. Stored Earth hardware, in-flight cargo, broken satellites, out-of-region installations and scientific Question satellites do not earn these receipts. Retiring the Earth cash economy stops monetary receipts.

Income is linear in actual operating Item counts. Reinvestment into more satellites, factories, robots, ships and service equipment creates compounding growth; the game does not multiply cash exponentially just because time passes. Market saturation is not modeled for MVP.

The clock, global income display and Earth business breakdown use the same rate helper. Four regression tests cover scaling beyond the former cap, independent streams, eligibility, wear, reload/chunking and retirement. The full suite is **293 tests / 43 files**; the production build passes.

## What the old launch limitation actually was

The prior Mars run retained its **three starter Starhaulers and two boosters**. It began with one online launch pad and added a second on day 247.54. It also retained **one refurbishment bay**. At year 25, two hulls were ready and the third was in refurbishment, rather than a hull having disappeared.

The current runtime abstractions are:

| Resource | Sustained capacity before other constraints |
|---|---:|
| N pads | N / 7 departures per day |
| N boosters | N / 7 round-trip departures per day |
| N Starhaulers | roughly N / 21 departures per day, including 7-day return and 14-day refurbishment |
| N refurbishment bays, with matching repair units and inputs | N / 14 refurbishments per day |

These are game-model throughput estimates, not real launch-site engineering claims. Pads use one aggregate cooldown: `7 days / online pad count`. The rule is not a hard fleet-size limit. A craft and booster must actually be available; returned Starhaulers require refurbishment. The same repair units can also be busy transferring fuel.

Thus one refurbishment bay can sustain only about **26 launches/year**, even though the original single pad allows roughly 52. Buying only more pads cannot solve that. A useful steady-state ratio is **two refurbishment bays per three ships** for the current 14-day/21-day cycle, plus sufficient boosters, pads, repair units, power and parts. Mars transfer windows and the still-expensive cryogenic fill operation impose separate limitations.

## Executed evidence

The [first reinvestment campaign](playthroughs/mars-growth/README.md) buys and launches growing satellite businesses, expands manufacturing and transport with earned cash, and replaces worn-out business satellites. It reaches **$335.17B cash** and **$58.44B/year operating receipts** at year 25, with 24 Starhaulers and 256 factories. Its 22,244 commands replay identically.

It used only eight refurbishment bays for 24 ships, leaving launch capacity underused. The [balanced-refurbishment rerun](playthroughs/mars-growth-balanced/README.md) tests the corrected two-bays-per-three-ships strategy with exactly the same world rules and revenue rates. It reaches **$499.44B cash** at year 25 with the same final $58.44B/year receipts, and finishes the Mars mineral robot at year **16.99** instead of **21.25**. All 26,932 commands replay identically. See that report for full measurements.

These are business-growth and logistics tests, not a proven Planet B victory. The original chip-fab/human-support requirements remain in place, as requested. Awake passenger travel is still unimplemented; the old paid-hibernation launch-fee floor remains a cost, but the artificial $31.25B income ceiling is gone.
