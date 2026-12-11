# Simplify automation after the direct-Target experiment

User direction: finish the current comparison, avoid another open-ended tuning pass, and plan to remove complexity. The input-clearing `Reduce` Target below is now implemented; see [implementation and measurements](reduce-and-performance.md). The deletion sequence remains proposed.

Reduce was deferred during the first growing-freight comparison and subsequently approved. Earth can now opt into an explicit Location Grow preset via the [growth setup](growing-freight.md); legacy paths remain for older configurations. Do not yet delete them without converting their callers/tests. Profiling and the next optimization order are in the [short-run report](playthroughs/mars-growing-freight/README.md).

## What to keep

One Location inventory, ordered Targets, Items as primary actors, ordinary ProcessDefinitions and concrete ProcessBatches. A Target ranks feasible work; it never expands dependencies or rewrites other Targets. Preserve actual material consumption, capacity claims, delayed outputs, cancellation, tank/robot remainder pools and route manifests.

The present refactor is not yet a net simplification of the entire runtime: it introduces the direct path while retaining the old Earth/item-policy path as the experimental control. That duplication is the first deletion opportunity.

## Deletion sequence

1. **Replace the remaining legacy automation configurations with explicit Location Targets and existing purchases/routes.** Start with the Earth orbital-industry preset used by the playthrough. Its purchase lists and freight setup remain explicit authored configuration. Move fleet scaling out of production planning into its transport service setup. Preserve the normal-start trace as a regression fixture.
2. **Delete the recursive automatic planner.** `runtime/construction-policy.ts` is about 220 lines, much of it `fulfill`, generated ingredient targets, inferred actor construction and `requestImport` route edits. Retain only the small configuration/transport adapters still needed after step 1. Retire the old item-based settlement-policy path (about 48 lines) once human preparation uses Location Targets exclusively. Keep the separate manual construction-solution compiler: an explicitly requested build tree is different from hidden automatic dependency requests.
3. **Remove private per-machine target quantities and the executor bridge.** Remove `LocationItem.processes[].target`, `targetItem`, `targets`, and `LocationItem.construction`; remove their UI and validation paths. Keep actor enable/disable and recipe preference order. Replace `LocationPlan.executor: ConstructionPolicy` with only the small scheduling/telemetry state actually used. Target scale already lives on Target. No old-save migration layer.
4. **Use one demand evaluator.** Replace the mixture of `recipeTarget`, `processTargets`, legacy construction requests and special repair ranking with a pure query: `(Target, inventory projection, ProcessDefinition) -> priority, gap, batch limit`. Output demand and input-clearing demand use this same query. Then admit through the existing physical batch operations. The 36-line direct construction helper and much of the 230-line automatic-production module handle real physics; do not delete conservation/capacity checks merely to shrink the file.
5. **Only then consolidate physical admission duplication.** Construction and continuous production currently have separate quote/application paths. Extract shared material transactions and service checks incrementally, keeping the distinct throughput/residence-time and whole-item constraints. This is a later cleanup, not a prerequisite for calling the scheduling model settled.

The first useful deletion is roughly a couple hundred lines of recursive planning and its bridge state, not a promise to halve the whole game. Prefer deleting the obsolete path to building another general automation framework.

Validation gates: the same recorded strategy, five-year observations, mixed manifests, conservation, cancellation, charging/tanks, repair, support cycles and deterministic reload. A cleanup should not silently change the recipe catalog or game balance.

## Implemented input-clearing Target: Reduce

Interpretation of the user's example: process an input while its quantity is **above** a cap. A cap of zero means clear all of it. Processing while below zero would never start.

Use the existing Target model, with one additional mode:

```ts
makeTarget(world, 'Clear broken robots',
  { 'broken-robot': 0 },
  { kind: 'Reduce', scale: 1 });
```

This is executable Target data. `createReduce` also prepends this Target to an existing LocationPlan. The Earth growing-freight preset includes it; existing Earth plans can add it with the repair-priority button.

- Maintain/Grow ask for outputs when stock is below the Target quantity.
- Reduce asks for net consumption of the named input when stock is above the Target quantity.
- It uses the same composition map, scale, ordered Location Target list, enabled flag, reservation access and ProcessBatch machinery.
- A process qualifies only if it actually reduces that Item: input quantity minus same-Item output must be positive. Moving material into a different tank or producing it again must not count as clearing it.
- Limit the request by excess quantity and physical availability. Inputs already consumed into active batches are already out of stock. Do not allocate them twice; normal reservations still apply.
- Zero is an intentional cap. Normalize positive excess without dividing by the cap; for example `excess / max(have, cap, 1)`. Target order decides priority first; recipe preference resolves equal shortages.
- No new upstream requests, automatic imports, private stock or resource grants.

Place this Reduce Target before industrial Grow. The repair factory then considers RepairRobot before ScrapBrokenRobot, using its existing preferred recipe order. If repair lacks electronics but scrapping is feasible, scrapping can proceed with its actual work/energy cost. It returns components through ordinary inventory. Restoring a robot is allowed even when the Grow robot stock target is already met: clearing the broken input is the active objective.

This can replace the new scheduler's repair-first special tie-break rather than add another repair subsystem. It does not make other consumers reserve future materials for a large unstarted build; that is a separate balance question.

### Charging scope

The catalog currently has `UnchargedRobot` and a canonical partial-charge robot; it does not introduce an `UnchargedBattery` Item here. Robot charging currently runs through the site-energy code rather than an ordinary material ProcessDefinition. Start Reduce with broken Items. Let charging join the same mechanism when it has a genuine charging process adapter, preserving the existing finite energy accounting and one-remainder rule. Do not create new battery types or charge counters just for this feature.

### Minimum tests for Reduce

- A zero cap repairs existing broken robots despite a satisfied robot output target.
- A positive cap stops at the requested maximum; whole input Items remain whole.
- Missing repair ingredients permit a configured feasible fallback, without generating requests.
- Active batches cannot consume the same broken Item twice; cancellation returns it and permits future retry.
- Identity cycles/net-zero recipes do not satisfy Reduce.
- Target priority, actor disable, shared capacity and reserved stock behave identically to output Targets.
