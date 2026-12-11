# Aggregate simulation and cached human support

An integer inventory count does not imply one simulation object per unit. A quadrillion satellites can be one bigint balance. Performance should depend on distinct Items, locations, cohorts, service definitions and active batch groups, rather than on the number of physical objects.

## Group work from the beginning

```text
Inventory[location][satellite] = 1_000_000_000_000_000 units

JobGroup {
    recipe
    count: 1_000_000_000_000_000
    inputs and equipment allocations multiplied by count
    remainingDuration
}

when the group completes:
    apply the recipe transaction multiplied by count
```

A batch of identical jobs sharing a start time, recipe, destination and duration has one completion event. Flights sharing the same physical itinerary and timing can likewise be grouped while retaining payload/customer tags. Separate groups only when timing or physical requirements differ. A synchronized wear cohort is also one event, not a quadrillion events.

For sufficiently distributed operations, accumulate aggregate progress at the allocated rate. Keep a remainder and produce complete units only. Exact integer/rational work accounting makes equivalent time chunks agree and prevents rounded production from creating mass. Input consumption, work in progress and output completion belong to the same aggregate transaction.

```text
work = priorRemainder + allocatedRateNumerator * elapsedTicks
completedUnits = work / rateDenominator       // integer division
nextRemainder = work % rateDenominator
```

Do not run a loop over `completedUnits`. Multiply the input/output ledger entries by that count. A rate can be fractional even though all completed satellites are whole Items. A million identical robots with the same remaining life are one cohort.

## When averaging is useful

Very large, staggered fleets can use deterministic averaged repair/wear rates and bounded time buckets. This is a simulation approximation to scheduling, never permission to approximate away material balances or grant free operating capacity. Choose aggregation by the error relative to available support headroom and by event diversity, not just an arbitrary population count.

Small critical systems retain explicit groups and spares. A single working repair robot cannot be replaced by a fractional average of broken robots. A large synchronized cohort cannot be treated as already staggered merely to remove its impending replacement demand; grouping it already makes that event inexpensive. If smoother bulk lifecycle behavior is adopted, document it as a deliberate model rule and include its maximum outage in the reserve budget.

Coalesce equivalent cohorts. Bound storage growth with conservative age/work buckets whose maximum timing error is known; completion is never credited early and wear never postponed beyond that bound. Refine a bucket when an event or shortage approaches its boundary. Large operations with ample headroom can use coarse slices; scarce inputs, small fleets and departure windows retain finer events.

## Why a repair shop needs a reserve budget

Suppose residents require 10 working units. One takes a day to repair. Owning 10 plus a repair shop leaves only nine operating during that day. Owning 11 covers that repair if the shop, parts, power and working repair robot are available. If two units can be down together, the reserve must cover two. If the repair shop can repair only one unit/day but failures arrive at two/day, any finite spare pile eventually runs out.

These are familiar Item/function requirements: active quantity, repair throughput, feed buffer and available spare quantity. The player does not need to design individual maintenance schedules. Compile those bounds when the support configuration changes. Check a small explicit event sequence only where a cyclic dependency cannot be bounded analytically. There is no requirement to simulate every unit's whole lifetime or find a common period of every machine before accepting a location.

## Store the result on the location

```text
Location.humanSupport {
    configurationRevision
    protectedQuantities: Map<ItemId, Quantity>
    reservedFunctionCapacity: Map<FunctionId, RateOrCapacity>
    protectedProcessAssignments
    inputBuffers and maximumOutageBounds
    coveredPopulation and habitatGrades
}

tryDiscretionaryExport(item, quantity):
    require support cache matches the current configuration
    require usableLocal[item] - quantity >= protectedQuantities[item]
    apply the ordinary transport allocation
```

This metadata refers to the one location inventory; it is not another stockpile, player-maintained target or management lever. Working and broken robots are different Items, so a large broken stock cannot satisfy a working reserve. The protected quantities are compiled from actual support recipes and conservative downtime/buffer requirements.

Allocate protected operating capacity before discretionary industry. Reject edits that would break human support until replacement is ready. Edits affecting protected recipe assignments, people, habitat quality, provider parameters, environment or necessary transport invalidate the relevant cache and require revalidation. An export using only surplus compares quantities against cached floors; it does not rerun the whole closure calculation.

An approved support operation is allowed to consume its own feed or swap a working unit for a spare. Apply its material changes and protected-allocation updates atomically. The discretionary export guard must not block ordinary human food consumption or planned maintenance. Never clear protection while recalculating; keep the last valid allocation until its replacement is ready. Merge all support allocations at a location before deriving its available surplus, so two groups cannot claim the same unit.

Cache only affected dependencies. Additive surplus purchases or unrelated new industry do not require solving the resident graph again unless they compete for a reserved function. Store recipe/content versions with the configuration. Rebuild derived caches after loading or changing content; a stale cache cannot authorize removal.
