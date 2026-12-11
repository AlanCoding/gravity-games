# Shared storage, industrial upkeep and Mars service

Implemented December 8, 2026. No save migration is provided.

## Storage correction

Location inventory still holds full vessels and at most one remainder per compatible design/species pool. A delayed processing batch now owns its consumed material, **not private return/output tanks**. Admission checks the site's stored contents plus aggregated outstanding completion/refund capacity. The conservative bound sums, for each batch/species, the larger of its input and output; it is volume, not a count of batches. Completion and cancellation use the normal deposit/normalization operation. Removing capacity promised to outstanding batches is rejected.

This fixes the previous mismatch: hourly process packets took private shells, while the support estimator budgeted 100-tonne industrial vessels for those claims. Support now sizes aggregate material quantities and selects compatible existing designs by shell mass. It does not introduce new tank classes or per-tank charge/fill variables.

## Infrastructure and support

Stationary online facilities of at least 10 tonnes no longer expire wholesale. Their normal processing inputs remain required. Site upkeep remains the existing automatic `maintain-infrastructure` process, consuming parts and producing residue; no new maintenance manager. Solar arrays, small hardware, robots and spacecraft retain their respective wear behavior. Whole-facility timed breakdowns no longer force a duplicate of every industrial machine into the independent support assessment. A factory upkeep shortage does not currently derate or destroy that factory; the automatic maintenance process itself waits for supplies. Human admission still includes supplied maintenance.

True-believer admission can use a provisional, import-dependent support program: commissioned immediate services, 180-day consumable buffer and 50% power/cooling design margin, without a local fab. Full independent capacity remains a separate assessment and is explicitly checked for Planet B. Other population groups and Earth retirement retain the complete requirement. Existing passenger transport is still hibernating; awake provisioned transit remains unfinished.

Actual missing living feed or operating power at a living admission causes the first death to create an equal-mass remains Item and record a terminal game-over. The clock stops, including after reload. Reserve warnings use 90/30/7-day thresholds. Normal simulation advancement is not rolled back merely because natural depletion has reduced a planning margin. Current survival timing is admission-step based; there is no invisible emergency electricity reserve.

## Route targets and fixed prefills

`ManifestRule.target` is a destination inventory target within the existing priority schedule. Incoming cargo and installed equivalents count. Optional source `keep` preserves working stock. Repeated priority tiers for an Item accumulate into one physical manifest rather than overwriting cargo.

`route-prefills.ts` defines fixed form-fill presets. They are not saved/editable preset objects. Clicking a preset copies rows into the form; the player edits that form normally.

The Earth–Mars service action compiles into three ordinary schedules: Earth → LEO, LEO → Mars orbit, Mars orbit → Mars. It also configures ordinary source purchase/filling policies and production instructions for unavailable source components. This is a setup helper, not another scheduler. It preserves existing propulsive capture/descent profiles, windows, fuel, ships, workshops, pads, prices and manifests. Generated schedules and policies remain independently visible/editable.

Filling policies cannot stack overlapping groups beyond their configured lanes. Destination-target fuel cargo is protected from being burned by its own departure engine. Mars descents wait for full loads instead of burning a landing fuel load for a tiny remainder. Starter repair-bot production is finite.

The service stages hydrogen before oxygen, reserves workshop capacity for refurbishment and buffers full transfer fuel separately from smaller descent fuel requirements. It retains a basic Earth maintenance stock. The Mars starter preset puts a small commissioning/material tier before the larger fab import tier, including 350 tonnes of electronics overall. Local targets include downstream warehouses and inbound cargo across the compiled legs to prevent repeatedly ordering cargo already in transit.

## UI follow-up

Play uses plain navigation labels. Location items open their own page with a return-to-inventory button. Routes opens as a list, with separate recurring-route and one-time-excursion actions. Recurring creation asks cargo priorities versus destination levels, then shows cargo and departure options separately. The Mars prefill appears only in destination-target configuration. Processes opens as a list; automatic settings are attached to the item's page. Library retains catalog material.

Solar and local delta-v maps have separate scopes; the cislunar map excludes Mars. The solar map shows the modeled Earth–Mars connection, with system drill-down. Other interplanetary routes still lack executable profiles; no delta-v values are invented for them. Landfill trash is natural/background inventory at Earth for default visibility, without changing material arithmetic.

## Historical constraints exposed by the previous campaign

The venting, refinery shipment and queued-input starvation findings below are resolved by [the next implementation](mars-blocker-fixes.md). This section preserves the original diagnosis; current rerun evidence is linked there.

- Explicit surplus venting currently drains stored gas **after** production. Construction admission still requires containment for the batch's whole gas output. This is safe but can unnecessarily block a refinery construction tree; vent-at-output planning is not implemented.
- A stored refinery is 50,000 kg; the modeled LEO–Mars-orbit Frostfire payload is about 49,091 kg. It cannot ship whole on that leg. The starter preset still includes that refinery target, so local assembly from imported components is needed; the scheduler skips an oversized Item without teleporting it or blocking smaller cargo. Prefills need payload-aware validation or an authored component substitute.
- A single huge commissioning batch does not add service capacity incrementally. All outputs appear at completion, and its initial power supply sets its admitted speed. Growing commissioning tranches are a strategy improvement using existing batch controls.
- The campaign's construction controller waits for one solution before requesting the next. Its results are evidence for that strategy, not an upper bound on achievable growth. Passenger deployment is not yet exercised by this controller.
- A committed robot tree was observed waiting for 11,376 kg of maintenance residue while default recycling competes for that same feed. Future inputs of queued steps are not privately reserved; repeated retry alone does not guarantee progress against an always-on consumer. This is an automation-priority/material-buffer issue, not a lack of elemental mass on Mars. The campaign currently leaves blocked trees queued, which can further constrain later attempts.
