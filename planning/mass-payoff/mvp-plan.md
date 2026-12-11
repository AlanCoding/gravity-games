# Development plan

**Implementation update:** the playable runtime is now available. Read [current status](AGENT-START.md), [the playtest guide](PLAYTEST.md), and [executed runtime references](runtime-reference.md). Design proposals below remain context; the status page distinguishes implemented behavior from remaining engineering.


## Scope

Deliver a transport-led incremental game with the commercial loop, lunar industry, configurable services, mass-driver deliveries, midgame nitrogen scoops/depots, AI revenue, industrial replication and independently recorded civilization endings. Planet B is a likely early ending; 42 uses dedicated, distributed answer satellites. Continued play and multiple-ending data structures are required. Progress achievements are excluded.

The catalog includes NEAs, Mars and selected belt bodies. Do not impose an Earth–Moon-only MVP or destination-achievement gates. Develop human transport and sustainable habitation for Planet B alongside the industrial systems it needs. The release may implement only a subset of endings; other ecology, exotic technology and configurable spacecraft can follow. Venus remains a rough, disabled surface placeholder until its engineering systems exist.

The prioritized decisions and engineering proof tasks are in [MVP readiness](mvp-readiness.md). No required first ending or destination is imposed; the hidden computation ending uses ordinary fixed-purpose satellite production and operating capacity. [SVG assets](assets.md) cover the catalog through shared sources, palettes and overlays.

## Remaining milestones

| Milestone | Implementation | Acceptance gate |
|---|---|---|
| M1: state and persistence | Precise stock ledger, commands, location inventories initialized with full-body material partitions, active-play clock, speed controls, versioned cookie saves and migration | Small transfers survive huge inventories; mass and discrete counts conserved; reload/away time adds no progress; invalid/corrupt saves handled |
| M2: commercial transport | Main navigation, service rows, presets, single-craft excursions, NASA contracts/rideshares, Fly once/automatic mode, independent missions and progress, cash recipe shortcuts, separate fuel/oxidizer tanks, fleet/pads, whole-vehicle refurbishment, commercial payload Items with priority loading and full/interval triggers, one-time exploration/base grants, satellite revenue | A service operates end to end, repeats when allowed, waits on shortages, survives reload, and can be deleted without losing missions/assets |
| M3: orbital/cislunar services | Multi-stop loading/unloading/refueling, payload/tank/thrust checks, transit/wait times, return journeys, whole satellite deployment | Complete loaded round trip accounts for every leg and expense; invalid dispatch explains the failed leg; no double-assigned fleet |
| M4: lunar processors | Always-running processor screen, recipes, shared budgets/priorities, material-form matching, power/cooling, factories, damage/repair/recycling | Physical machines and location inventory constrain production; reservations and waste preserve mass; lunar seed setup is reproducible |
| M5: export and replication | More local manufacturing, polar supply, driver/Cinderburn and validated capture/insertion, LLO/L1/L4/L5/LEO stores | Actual delivered throughput has a defensible mission budget; huge stored quantities remain accurate; full input/import dependencies are visible |
| M6: nitrogen and orbital computing | Scoop construction/operation, depot pickup, nitrogen/oxygen stocks, information/services, service robots, replacement and resident demand | Scoop output/pickup closes mass and energy; AI power/cooling and finite demand are respected |
| M7: endings and presentation | Mars human transport/habitats for Planet B, distributed scientific work for 42, closed colony cycles, EarthEconomy retirement into scrap, hidden Answer reveal, completion dates, continued play and initial art | Implemented endings are physically supported and record dates exactly once; no intermediate achievements |
| M8: full-run balance and usability | Reference strategies, throughput/expense comparisons, narrow-screen/keyboard/shortage feedback | Commercial and industrial progression work on defensible simulated timelines; high speed and large aggregate fleets remain responsive |

## Next implementation slice

0. Use the shared SVG registry and generated catalog manifest; validate new bindings as content expands.
1. Reuse the current catalog; define runtime state and exact inventory transactions, including independent mission manifests and external mass boundaries.
2. Add deterministic advancing and chunk-size equivalence tests. Use the pure accounting core for both headless scenarios and the UI.
3. Add cookie persistence and lifecycle pause/rebase behavior, including bigint serialization and save-size checks.
4. Implement one manual commercial launch with actual fleet/fuel/pad/turnaround accounting; render its service row and progress.
5. Add automatic repetition, service deletion, capped commercial payload replenishment and fixed-recipe satellite deployment. Reuse the same dispatch path throughout.

## Engineering and balance

Validate launch/refurbishment and finite markets first (R1/R2). Refine lunar chemistry and industrial closure (R3/R4) alongside the processing loop. Solve route/capture requirements before activating each new delivery mode (R5/R6). Validate scoop pickup and nitrogen output (R7). Resolve scientific scaling early enough to choose robust numeric types (R8).

The game starts January 1, 2027; engineering determines roughly realistic ending years. Do not tune physical construction or growth rates to a desired wall-clock session length. Speed presets only change real-time waiting. Research may revise cost, mass, throughput and uncertainty; initial cash and fictional workload assumptions remain explicit. Do not force launch expenses to a predetermined $/kg. Track imports, delivered mass, energy, productive capacity and first completion dates. Full independence requires explicit recipes for all necessary inputs, not just aluminum and solar panels.

## Verification

Build on existing tests with shared-budget competition, minimum-batch reservations, depletion, committed-work persistence, cookie round trips/migrations, full mission fuel/capture failures, damage/retirement and ending checks. Integration scenarios should cover commercial operations, lunar and Mars seed strategies, replication, depot pickup, bankruptcy with surviving assets, and complete runs for implemented civilization endings. Compare advancing equivalent durations in different chunks and across reloads.

Check keyboard/narrow-screen behavior, pause and speed changes, hidden tabs, service deletion during flight and storage failure before release. Run `npm run build` at handoff. Start a dev/preview server only at the user's request, per AGENTS.md.

## Remaining product rules

Use averaged solar power. Processors run at installed throughput until local feed or power limits them; no maintain-stock targets. Automatic routes consume local stocks. Use cash purchases as physical acquisition shortcuts, including explicitly enabled operation-input shortfalls. Excursions select exact cargo; schedules select priorities. Initial NASA payloads are already at Earth. Implement contained gas as empty/full/partial tank variants with shell mass, a single species and exact fill; replace the former free-refill proposal. See [containment and inputs](containers-and-inputs.md). Treat refurbishment as one whole-StarBarge operation. Save/restart work must respect Gravity Games record ownership and must not introduce a Mass Payoff erase-all action.

## Physical prototype development

Plan a minimal deterministic qualification mechanism for selected advanced hardware: construct a real prototype, run a resource-consuming test, record its qualification, and permit the successor recipe. Keep qualification checks separate from material inputs. Early prototypes may function badly and cost more mass than the final design. Initial StarBarges are already qualified. No general research tree, spendable science or AI-to-42 purpose switching.

The detailed test-program mini-game belongs to later phases. The minimal data contracts, proposed operation and verification cases are in [prototype-programs.md](prototype-programs.md). Choose the first hardware family from engineering needs; do not make every ordinary recipe pass through an artificial development program.

The next transport slice must include a common service/excursion dispatch path and contract-tagged cargo, not separate simplified exploration flights. Add exact-once settlement and capture/landing evidence before claiming contract completion. Use full-body named mineral partitions for every modeled body; remove arbitrary accessible-deposit caps and do not introduce depth-unlock mechanics.

Earth is one surface location; its atmosphere is a non-travel accounting location with finite gases. Legacy Earth resident support is an explicit fixed-flow exception that shuts down as replaced. Implement conserved people/hibernation groups, recurring subject support, and habitat-quality occupancy before enabling migration. Money belongs to global state, never location inventory.
