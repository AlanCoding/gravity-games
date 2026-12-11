# Making the century viable without changing the arithmetic

**Historical review:** the user subsequently approved implementation of the current startup/construction/support plan. See [the implemented revision](../../startup-and-growth.md) and [new century results](../growth-century/README.md). The numbered discussion below preserves the original proposal and corrections; statements about the old startup gate and blanket storage describe revision 2.

The [executed century](README.md) keeps the existing world rules. These are recommendations, not implemented changes or claims of completed counterfactual campaigns. Full numerical references are generated in [tuning-reference.json](tuning-reference.json).

**Direction after user review:** slower construction with fewer assigned builders/power is acceptable, with a hard limit at the design's normal maximum rate. More builders must not accelerate one job beyond that rate. The material bill stays fixed. The workload-reduction recommendation below is withdrawn pending a test of genuinely expanding industrial capacity. The proposed economic/handover/replenishment direction was not accepted; apply the existing distinction that true believers accept simpler accommodation before adding a new progression model. Support commissioning and storage sizing still need a clearer explanation; they are not approved redesigns.

## 1. Make support start from clean supplies

The current first certificate requires wastewater, biological residue and service trash, yet all their producers require a prior certificate. This is a startup dependency error, not a realistic resource scarcity. It blocks both population endings at any date.

Introduce a **commissioning operation** that loads real water, food, gases, nutrient salts, service supplies and machinery, runs the actual processes and collects their outputs. Certify independence only when the circulating inventory and maintenance capacity pass the checks. People can remain supported by EarthEconomy or an explicit temporary resupply operation during commissioning. No waste, people or tanks should appear for free.

In plain terms, the current code demands dirty water before allowing anyone to use the clean water that would produce it. The immediate problem is the order/gating of ordinary material flows. A separate player-facing certificate/commissioning mechanic is not itself a requirement: existing recipes should be allowed to start with their real inputs and equipment, and independence should be checked against the resulting operating chain.

Keep startup stock and steady operating stock distinct as recipe/state roles, not new fundamental material categories. Naturally occurring feedstock remains location metadata. The same startup logic should work wherever its actual equipment and feeds are present.

## 2. Let a smaller construction team take longer

The current 50,000 kg refinery recipe requires **500 robots for one day**, plus about **4.167 MW process power** and **1 MW robot power**. A small imported seed cannot assemble it because that one-day staffing requirement is fixed.

A useful alternative is **10 robots for 50 days**: the same **500 robot-days**, **360 GJ of process energy**, and **86.4 GJ of robot energy**. Average process power becomes about **83.33 kW**, with **20 kW** for the working robots. All 50 t of construction inputs still have to exist. This preserves kg, joules and robot work while trading capital for time. Minimum crews and non-scalable processes can retain their own explicit constraints.

**Accepted restriction:** this is throttling down from the authored design rate. The 500-robot refinery job still takes at least one day; assigning 1,000 robots cannot make that same refinery in half a day. Extra capacity can work on another independent job only if it has its own inputs and all required equipment. Slowing construction does not reduce the final material bill. Processes with minimum operating power, indivisible machines or minimum crews keep those constraints.

Also provide named transportable modules for large machines. The refinery is 50 t, while the current Frostfire LEO-to-Mars-orbit payload limit is about **49.091 t**. Two 25 t modules assembled on arrival would remove that arbitrary whole-item transport trap without changing the finished refinery's mass or capabilities. This follows the existing fixed-item/component model; it does not require configurable spacecraft MW.

## 3. Calculate storage and startup buffers from the process schedule

The present 1,000-person block contains **2,000 industrial vessels**. At 100 t each, their shells alone weigh **200,000 t**—about **64%** of the entire Mars support package. The installation requires about **312,119 t per 1,000 residents**, or **312.1 million tonnes** for Planet B's million people.

The number 2,000 is assigned directly in `runtime/support.ts`; it is not calculated from the required gas quantities. The compiler also provisions roughly 400 days of inputs at each process, including recycling processes. For a recirculating system, inventories must be derived from flow timing and simultaneous holdings: the same material can pass through successive forms, so each form need not independently hold an arbitrary long reserve. Whole vessels, species-specific capacity and immutable remainder types remain unchanged.

Size each species' vessels from maximum physical inventory, pressure/temperature capacity and a disclosed contingency margin. Size startup and replacement stocks from process lead times and a staggered maintenance schedule. A single 400-day reserve applied throughout the recipe graph plus thousands of generic spare vessels is a conservative numerical scaffold, not an optimized settlement design.

This should be an engineering recalculation, not an unexplained mass discount. Lower inventories must pass the existing long replacement-cycle tests and new normal-start campaigns. Small habitats and partial installations should work before a complete 1,000-person industrial block exists.

## 4. Local replenishment — previous suggestion, not accepted direction

Early colonies should be able to buy, ship or extract make-up supplies, then reduce those imports as local industry grows. Final independence can mean no recurring Earth imports, while still consuming finite local water, atmospheric gases and minerals. Local consumption remains in the exact ledger; losses remain captured waste, exhaust or explicitly exported material.

NASA demonstrated **98% water recovery** on the ISS, which is evidence for high recovery with make-up requirements, not a self-sufficient ecosystem with perfect recovery of every substance. Use separate loss rates for water, gases, food/nutrients and industrial materials, with process-specific evidence. Do not assign the water figure to every material loop. [NASA water recovery milestone](https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/).

Mars atmospheric oxygen production has also been demonstrated: MOXIE reached up to **12 g/hour**. That supports an eventual local-oxygen route, but not a free industrial-scale supplier. Larger machinery must pay for capture, processing, electricity, heat rejection, storage and measured throughput. [NASA MOXIE mission results](https://www.nasa.gov/solar-system/nasas-oxygen-generating-experiment-moxie-completes-mars-mission/).

## 5. Computation scale — test expanding industry before changing the target

Completing 10³⁴ operations in 100 years at the current per-satellite rate requires an average of about **3.169 billion simultaneously operating satellites** throughout the century. Their integrated demand would be about **637 TW**, with **31.69 billion tonnes** of satellite hardware before replacement and supporting industry. A fleet growing from zero needs an even larger final capacity.

The earlier recommendation to reduce the MVP target to **10²⁸ operations** was premature. The run maintained roughly ten Earth factories, 200 robots and one launch pad; it did not reinvest in expanding factory/robot capacity and a growing industrial network. Its small fraction of the target establishes the limit of that particular policy, not a limit on scalable industrial growth. The 10²⁷/10²⁸ crossing values remain useful counterfactual measurements, not accepted objective changes. Keep the current 10³⁴ target while testing industrial replication.

Discrete Items need not imply one simulation object or player action per unit. A grouped count can represent millions of whole satellites or machines, with exact integer ownership, material accounting and summed operating rates. Production groups already exist; large-scale transport/event grouping still needs investigation. Grouping alone does not produce hardware or power, and expanding industry must pay every physical input. The user's discrete/continuum observation may refer to this scaling issue; confirm that interpretation before treating it as a settled redesign.

There is room for researched hardware generations, but not an arbitrary million-fold multiplier. The game's 10¹⁵ operations/s at 201 kW is about **4.98 GFLOPS/W**. LLNL reported **58.9 GFLOPS/W** for El Capitan in 2025, roughly twelve times that value, on a specific terrestrial benchmark. Radiation tolerance, communications, thermal management and useful-work utilization make it an imperfect comparison. It does not justify multiplying the existing space computer's rate by hundreds of thousands. Future improvements should be new fixed hardware types with explicit construction and power formulas. [LLNL benchmark report](https://www.llnl.gov/article/53006/el-capitan-reigns-supreme-across-three-major-supercomputing-benchmarks.).

The current repair recipe also grants a fresh ten-year satellite lifetime after replacing just 1% of its component mass. That favorable abstraction was left enabled in the century run. Avoid making it even cheaper as a way to close the workload gap; eventual component-level maintenance should justify which parts are actually replaced.

## 6. Population preferences; previous economic proposal not accepted

The current steady markets cap customer launch revenue at roughly **$600M/year**, and AI/internet income at **$1M/day**. Even assuming immediate full saturation for a century, that is about **$96.525B gross**, plus the $5B starting funds, before operating costs and excluding one-time NASA contracts. These are scenario rules, not real economic forecasts.

The previous regional-handover/expanded-market proposal is withdrawn as a recommended direction. The user did not accept that angle. Do not implement it as an assumed requirement.

True believers should be less picky than ordinary residents. The catalog already permits 20 m³ and minimal-grade housing for a true believer, versus 50 m³ and standard-grade housing for an ordinary resident. However, the runtime support template begins with the ordinary installation and uses standard habitats for both groups. Its growth-only sizing does not properly realize the smaller/minimal accommodation choice. Correct that mismatch through the existing group-specific recipes/compatibility rules. Do not reduce physiological material requirements merely because a resident is enthusiastic, or introduce a new fundamental `needs` property.

Keep the ambitious million-person Mars and global independence goals, but add meaningful commissioning/outpost/town/region milestones. A successful smaller settlement should produce useful capacity and contracts while the player scales. Exact numbers and visible bottlenecks remain the challenge; the next step should be physically achievable before the distant finale.

Expose this as manageable automation: target stock levels, scheduled component deliveries, maintenance priorities and construction targets that emit the same ordinary jobs and exact manifests. The century runner issues many repeated production and logistics commands; its success at keeping machinery running does not establish that a browser player can comfortably organize all of them. Automation should reduce repeated decisions while retaining explicit purchases, ownership and failures.

## Recommended implementation order

1. Reachable commissioning and small support blocks; prove one resident and one block from the ordinary starting world.
2. Construction team/time trade-offs and transportable machine modules.
3. Process-derived storage, repair stocks and explicit local make-up flows.
4. Apply true believers' simpler accommodation consistently with the existing population model.
5. Test factories/robots expanding their own production capacity with grouped whole-Item accounting before considering any change to the computation objective.

These changes should be evaluated separately. The present runs prove that waiting and better maintenance alone do not resolve the existing gates; they do not yet demonstrate that the proposed revised world reaches every finale within a century.
