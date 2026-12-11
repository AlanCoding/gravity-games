# Normal-start Mars Planet B: charged robots

Historical economy result: the shared revenue cap used here has since been removed. See [current economics](../../orbital-economy.md); the $31.25B ceiling below no longer applies.

December 7, 2026. **Robot startup succeeds. Planet B does not complete by year 25.** This uses the unmodified normal-start inventory, cash economy, hourly admission and ordinary player commands. There are no grants, edited clocks, supplied Mars infrastructure or lowered ending thresholds.

[Result](result.json) · [Commands](commands.json) · [Loadable version-4 save](save.json) · [First-resident requirements](first-resident-required.json)

## Actual result

| Milestone | Game day | Game year |
|---|---:|---:|
| 30.1553 t seed lands | 1,040.30 | 2.85 |
| First 100 solar arrays deployed on robot batteries | 1,041.30 | 2.85 |
| Solar expanded to 6,000 units | 1,052.13 | 2.88 |
| Mars builds its first additional robot | 1,058.13 | 2.90 |
| All 13 freight loads delivered | 5,720.30 | 15.66 |
| Local fayalite refined | 6,196.40 | 16.96 |
| Mineral → aluminum → battery/drives → robot tree completes | 6,200.40 | 16.98 |
| Observation horizon | 9,131.25 | 25.00 |

At year 25: **zero Mars residents**, **12 functioning robots**, 206,000 online solar units, 28,000 online radiators, an online factory/refinery/repair bot, and **$15.426B** remaining. Six obsolete landed Frostfire hulls have aged into broken hulls; they are not required by ongoing site work. No active-infrastructure failure stranded the final strategy.

The campaign records 3,016 commands. Command replay, save/reload, and one further day after reload are identical. Final state SHA-256: `784861c7f15224a74c49d9b27f5712aa9877521ac0689fe57c1f8f5ca5d0618a`. Campaign execution before replay took about 87 seconds on this run; this includes command validation/checkpoints and is not a pure simulation benchmark.

## Strategy that worked

Earn paid customer revenue while expanding Earth factories, robots, solar and supplied maintenance. Manufacture fixed Frostfire ships and their tank modules. Add a second paid launch pad; keep refurbishment and upkeep funded.

Send a factory, ten fully charged robots, six thousand stored solar units, radiators, repair equipment, connection materials, an explicit maintenance-parts reserve, and graphite/components. The robots deploy arrays in waves of 100, 400, 2,000 and 3,500. Spare power recharges them without commands. Then commission the other machinery and build the first new robot.

Ship later industrial kits with a **complete maintenance kit first**, before bulk factory ingredients. An earlier strategy shipped copper too late, starved maintenance and lost its robots to wear; the final strategy fixes the cargo order. Imported graphite enables the battery branch of the later mineral-based robot tree. Electronics and polymer remain explicit imports, not invented local output.

Exact manifests use twelve full Cinderburn LOX tank modules per descent-fuel load: 45.12 t oxygen plus 3.6 t shells. Two such loads and a hydrogen load supply the Mars-orbit descent. Large cryogenic vessels carry departure fuel to LEO. Fuel withdrawal draws bulk designs first, remainder first within each design. This respects the one-remainder rule without depending on multiple separate 43 t partial tanks.

## What still blocks completion

1. **The first-resident support gate remains enormous.** With no supplied fixture, the planner asks for about **22,350 t** of provisioned stock for one true believer. Its fixed installation includes **162 × 100 t industrial vessels**, **two chip fabs**, habitat/services, biology and the rest of the maintenance production loop. At the actual site, admission still reports two missing chip fabs, 162 missing industrial vessels, another factory, four more repair bots, 730,777 solar units and other supporting equipment/feed.

2. **The attempted chip-fab construction tree fails on real missing inputs and assisting industry.** One offline fab alone is 500 t steel, 200 t aluminum, 250 t electronics and 50 t polymer; commissioning is additional. The site has a working mineral/refinery route but nowhere near that electronics stock or a closed steel/polymer/electronics chain. The ordinary solver rejects the missing tree; robots and battery power are no longer the blocker.

3. **Freight preparation consumes too much calendar time in this strategy.** Purchased cryogenic liquids still pay the generic fill operation's **1 MJ/kg**, capped at **100 kW**. A 99 t fill takes **11.46 days**, before launch, despite already buying liquid propellant. The campaign performs these transfers serially and misses intermediate Mars windows. A second launch pad does not cure that bottleneck. Parallel preparation or different cargo/industry priorities could improve this strategy; the current transfer-work assumption also deserves a physical/content review. This run is not an optimal-time lower bound.

4. **The current passenger implementation still requires hibernation.** A true-believer transit berth weighs 1,097 kg, so a 100 t Earth launch carries at most 91. One million passengers require at least **10,990 paid launches**, or **$87.92B in launch service fees alone**. An intentionally generous 25-year gross-income ceiling is **$31.246B**, even granting all customer deliveries, maximum AI-market revenue from day zero and every NASA award. Fuel, hardware and colony costs make the gap larger. This proves the paid-launch/mandatory-berth path cannot finish in 25 years; it does not prove a bound on a Money Retired strategy, which removes those fees.

The user's preference that hibernation be optional remains **unimplemented**. Awake passenger provisioning and the proposed capped settler payment have not been designed into this patch. The $87.92B bound describes the current obsolete passenger implementation, not a necessity imposed by physics or the user's desired design.

After the rejected support/first-fab attempts near year 17, the harness observes automatic operations to year 25 with purchased Earth upkeep. It does **not** claim eight more years of optimized settlement construction. More imports could advance the first settlement, but would not remove the independent paid-passenger budget bound above.

## Gameplay concern and next design targets

The startup puzzle is now small and productive: deploy a little power, recharge, grow. The large remaining hurdle is demanding a complete industrial civilization before the first resident. Requiring dozens of tiny process packets to reserve 100 t vessels is a planner/content choice, not an intrinsic consequence of Item/Location conservation.

The next useful targets are appropriate container sizes for actual flows, reviewing the fixed support-industry floor, separating transfer work from liquefaction work, and implementing the desired non-hibernating passenger option. None of those balance changes was silently applied to obtain a successful ending.

## Reproduce

```sh
npx vite-node tools/mass_payoff_playthroughs/mars-robot-charge.ts
```

The script writes the save, full command trace, result, progress and first-resident support requirements beside this report, then replays its commands. `--stop-on-error` skips the final observation phase; `--defer-replay` is for strategy development only. Neither flag was used for the final result.
