# Implementation plan: human capacity from a location's inventory

**Subsequent accepted refactor, not yet implemented:** [the consolidated ProcessBatch/online infrastructure plan](process-model-implementation-plan.md) replaces direct use of stored equipment with commissioned online Items and supplied preventive maintenance. This document describes the existing implementation/evidence; its material costs and maintenance behavior are not yet validated for the new design.

Status: implemented December 7, 2026. [Implementation, measured Mars requirements and validation](shared-capacity/README.md) records the result and remaining limits. The deterministic policy is conservative; it is not a global recipe optimizer. This document retains the approved design/acceptance plan below.

## 1. Result the player should see

The location has one inventory. Its factories, robots, habitats, tanks and materials contribute to a shared ability to support people. Adding residents uses spare capacity before requiring more machinery. There are no 1,000-person blocks, settlement kits, support districts or privately owned support inventories.

Example display, with illustrative numbers:

> Mars: 2,800 residents · 120 incoming · room for 500 more ordinary residents. Water processing is the next limit.

Admission remains speculative: the game checks that local production, recycling, maintenance, containment and working stock can sustain the proposed population. Execution remains physical: the same inventory supplies actual delayed production batches. People do not die when the player experiments; unsafe admissions and conflicting discretionary actions fail before commitment.

Scope: replace the human-support system and its callers. Do not change population targets, physiological/service quantities, equipment formulas or route physics to make this change pass. Do not attempt the complete Mars campaign, a generic industrial optimizer or a general dependency-event framework as part of it. Recipe/content problems exposed by the new calculation must be reported separately.

## 2. Definition of the cap

Keep the three existing resident Item types. Their different requirements make a single capacity number ambiguous unless a mix is specified.

The primitive query is:

```ts
assessPopulation(world, location, proposedPopulation): SupportAssessment
additionalCapacity(world, location, incomingGroup): CapacityResult
```

`proposedPopulation` contains whole counts by resident Item type. It includes existing independently supported residents and promised arrivals. `additionalCapacity` holds that population fixed and finds how many additional people of the selected type can be supported. Separate per-type answers are alternatives, never capacities that can be added together.

The physical test is:

```text
There is an executable local support program for the proposed population
using the actual inventory, location conditions and committed work.
```

The assessment returns feasibility, the shared process rates/schedule, startup requirements and concrete limiting inequalities. Example: required chemical-plant processing time exceeds available processing time. A cached assessment is derived data; it does not own materials or confer capacity by itself.

Important distinctions:

- Already committed inputs remain in work in progress and are not spendable inventory. Existing delayed outputs can satisfy a future requirement only when they become available.
- A pile of food alone is not perpetual support. The local recovery/replacement chain must close under the game's existing ideal-recovery assumptions.
- Remote offers, unsent cargo and future purchases are not local capacity. Natural stock counts only through actual usable Items and qualified local operations.
- The first version certifies a deterministic, supported set of process choices. It is not a proof of the global optimum over every conceivable factory schedule. Call the UI result **verified capacity**. A search/iteration limit produces “capacity calculation incomplete,” never a false physical impossibility or a silently accepted admission.

## 3. Calculate against actual capacity, not a growing template

Extract the useful recipe-balance logic from `support.ts` and `data/closed-support.ts`. Stop using `referenceSupportPlan()` as a runtime seed, and do not call `supportBlueprint() * blocks` for admission or deficits.

For a proposed population:

1. Read one local inventory view, excluding physical inputs committed elsewhere. Count existing work's machine occupancy and power commitments. Do not subtract any certificate floors.
2. Aggregate the actual population's food, water, air, housing-quality, information and service demands. Allocate habitat volume across the entire population, starting with the most restrictive housing requirement. Include actual supporting biological stock once; do not append a fixed biomatter population per 1,000 people.
3. Expand those demands into manufacturing and recovery rates using a small deterministic recipe policy. Prefer direct water recycling as today. Select only locally qualified alternatives with real feed and assisting machines; no imaginary completed machines are added during calculation.
4. Sum all uses of each equipment type across the entire site. Compare required processing work with its actual capacity. Round physical construction and replacement outputs to whole Items at execution, not each population group's average machine demand. Two groups using 20% and 30% of a machine require a combined 50% duty, not two machines.
5. Add maintenance of the working capacity actually used by this program. Active wear follows active duty; calendar expiry follows real age/due information. Unrelated idle factories must not inflate human demand just because they are in the same inventory. Working spares and maintenance are shared across the location, with actual replacement deadlines checked. Remove `ceil(each process's concurrency) + spare` and `+2` machinery growth as automatic admission requirements.
6. Check power, cooling, whole-machine scheduling, repair downtime, containment and startup inventory for the combined program. A steady-state rate inequality alone is not enough: compile an executable batch schedule and a conservative bound on its material troughs, delayed work and storage peaks. Verify the next actual maintenance transitions against working equipment and spares. Derive buffers from that program's delays, not from a fixed settlement kit. Never require startup wastewater that only future residents produce.
7. Return deficits against existing stock. Deficits are explanations for a requested population, not an obligatory bill of materials or a reservation. Where different equipment could remove the same limit, show the limiting capacity first rather than asserting a unique required purchase.

Use actual habitat capacity as a finite upper bound for additional residents, then integer binary search over the feasibility predicate. Keep process-choice policy fixed during a search; verify monotonic feasibility for its supported recipe family. If a schedule heuristic breaks monotonicity, fix or explicitly bound the search before showing an exact maximum. Preserve the last feasible program when a larger candidate fails.

Start with the current conservative engineering assumptions where they remain applicable, but apply them once to the shared program. Do not merely merge old certificates and preserve their multiplied requirements. Do not promise a particular mass reduction before measuring it.

## 4. One location program, ordinary material flow

Replace `World.supports: SupportCertificate[]` with one optional runtime record per location. Suggested shape:

```ts
interface LocationSupport {
  version: number;
  stepSeconds: bigint;
  nextTick: bigint;
  carries: Ledger;       // Exact fractional work, never extra physical material.
  // Process configuration/progress; no floors or privately owned stock.
}
```

Physical pending work belongs to the common job/batch accounting. Runtime progress may distinguish recipes, due times or versions; it must not distinguish factories by which population admission originally used them. Resident counts outside Earth's legacy transition are derived from actual people Items, not copied into a second population ledger.

Use the agreed fixed production tick, initially one game hour:

1. Complete due work and deposit its outputs into the local inventory.
2. Run required resident-support work before discretionary production.
3. Admit each feasible batch by consuming its full local inputs and assigning real operating capacity.
4. Retain its material as work in progress until its processing delay ends.
5. If inputs are missing, queue nothing. A routine recycling batch may wait; the admission program must already allow that wait without interrupting essential service.

Separate throughput from optional additional processing delay for continuous recipes used by support. Steel's current 1 kg / 8.64 s becomes its equivalent rate, not 1 kg/hour. Do not invent a two-week residence time from the time used to express a one-kilogram rate. Whole-equipment construction keeps its real duration, full inputs and whole outputs. The program must distinguish a pipelined rate process from a machine occupied by one long discrete job, so admitting batches cannot create unlimited machine capacity.

Use one per-site availability/capacity view per tick and update it after allocations. Cache capacity queries by relevant local inventory/work/commitment state, not by rendering frames. Recompute after material changes, changed operating capacity, relevant due events or admission changes. Do not run a multi-year forecast or the full maximum search on every tick: checking one protected population is cheaper than finding the maximum. The batch executor and admission calculation must use the same process definitions and resource accounting.

This is the minimum production work included in the change. It is not a prerequisite to rewrite all transport, unrelated recipes or all automation caching.

## 5. Safety, Earth and travel

### Guard the existing population

At the public atomic command boundary, check the candidate state for every affected inhabited/promised location before committing a withdrawal, export, disassembly, new capacity-consuming job or support-policy change. Previews use the same check. Automatic instructions and schedules use it too; a blocked attempt does not mutate inventory or spend money.

Checks apply to both the origin and any location whose future admission obligation changes. Ordinary support batches execute under the validated program rather than recursively running the full capacity search for every debit. Account for their consumed material and pending output when refreshing the assessment; do not mistake normal circulating stock for a lost startup buffer.

Capacity sharing means machine time can be used by other jobs when the support schedule has room. A full-day discretionary job cannot use a machine all day merely because support uses it for only a few hours on average. The same scheduler must find a free interval or make the job wait. Do not protect whole machines permanently to avoid this check. Actual active jobs still reserve machinery in the ordinary way; paused construction still releases its robots.

Expected wear and replacement are part of the admitted program. If an implementation error causes an essential invariant to fail, stop before committing the unsafe tick, retain the save and report the fault. This is an error safeguard, not a normal survival/death mechanic or a substitute for scheduled maintenance.

### Earth transition: one explicit exception

Earth starts with billions of people before the player has independent industry. Keep EarthEconomy supporting the remainder until retirement.

Retain one **location-wide independence target by resident type** on Earth: the player can move any whole number of existing residents under independent support after a successful capacity check. This is a policy count, not a new person Item, a tagged person, an owned factory group or another inventory. All people of one type at Earth remain interchangeable. This count prevents an export from silently undoing the player's safe independent-support commitment and gives the existing legacy-emissions calculation a defined supported total.

Migration initializes this target from the sum of old Earth certificate populations. UI uses “Support another N residents,” not “Certify N blocks.” Subtract prepared emigrants from this count only where required to keep it bounded by the remaining Earth population; no individual identity is tracked. EarthEconomy supports the residual actual population under the existing abstraction.

Retirement requires the complete remaining Earth population to pass the shared check without EarthEconomy, all other residents to be safely supported, and no unresolved transit, as today. Preserve the composition-conserving retirement transaction. After retirement there is no legacy fallback.

### Arrival commitments

Keep one count by destination and resident type for promised arrivals, derived from transit preparation, berth inventory, flights and reanimation work. Count each person exactly once as they move between those owners. For the present Mars-only berth route, retain that fixed destination rather than introducing a new logistics editor.

Preparing a passenger increases the destination's support obligation immediately. Reanimation changes a promised person into an actual resident without increasing the total twice. Check support plus the real temporary power, machinery and medical inputs needed for waking. Do not count reusable berth parts as available before reanimation releases them. Manufacturing empty capacity alone does not trigger Planet B; a million actual independently supported residents do.

## 6. Save migration without duplication or free upgrades

Introduce an explicit new support/world schema version. Keep old v1/v2/v3 certificate readers as migration code, not as alternate permanent gameplay systems.

1. Validate the old save with its old invariants before conversion. Reject forged allocations, duplicated people or bad pending matter.
2. Delete certificate ownership floors; **do not add them to inventory**. Those quantities are already in the physical ledger.
3. Convert pending outputs into common pending work with their exact due times and mass. Old pending entries lack their original inputs/recipe identity: preserve them as already-processed material awaiting release, rather than fabricating a new input bill. Count this material exactly once.
4. Preserve exact accumulated work/carries. Where old versions or tick phases differ, retain temporary versioned process progress until it drains; do not identify capital with that progress or keep per-certificate production indefinitely. Future admissions use only the new shared calculation.
5. Restore maintenance accounting for stock removed from ordinary wear by the old certificate mechanism. Map its old replacement progress to equivalent maintenance obligations; do not reset all equipment to brand new or immediately age it as if its upkeep never happened. This needs dedicated migration fixtures, not a guessed new lifetime.
6. Derive actual resident and transit counts, set Earth's single independence target, compile the location program against the existing physical state, and validate safety, people conservation and mass equality.
7. Re-importing an exported new save must not repeat conversion or alter any quantity. If an old save cannot be safely converted, preserve the original and report the specific incompatibility. Never silently reset, grant materials, delete people, or load an unsafe simulation. Supported historical saves must pass migration before release.

Historical command hashes remain historical. Regenerate new-rule evidence separately and label continuations distinctly from new-game campaigns.

## 7. Implementation sequence and affected files

| Step | Concrete deliverable | Main files |
| --- | --- | --- |
| 1 | Pure shared feasibility and additional-capacity queries; numerical fixtures demonstrating shared spare capacity | New `runtime/human-capacity.ts`; extract/revise `runtime/support.ts`, `support-startup.ts`, `data/closed-support.ts` |
| 2 | One location program using shared stock, configurable ticks, common delayed-work accounting and real maintenance | `runtime/state.ts`, `support.ts`, `production.ts`, `engine.ts`, relevant recipe definitions |
| 3 | Atomic safety checks, Earth's target, transit obligations and ending checks | `state.ts`, `crew.ts`, `transport.ts`, `industry.ts`, `materials.ts`, `engine.ts`, support callers |
| 4 | Validated old-save conversion and new-schema round trips | `persistence.ts`, `state.ts`, migration helpers/tests |
| 5 | Replace block controls with location capacity, incoming count, resident-type selector and target deficit explanation | `ui/game.ts`, relevant inventory/production graph displays |
| 6 | Update public-command harness and physical references; run acceptance/performance/browser checks; current docs | `tools/mass_payoff_playthroughs/`, `tools/mass_payoff_runtime_review.ts`, planning reference files |

Finish each step's meaningful tests before expanding the next. Ship no UI that reports shared capacity while actual execution still uses private certificate floors. Remove runtime callers of old `supportDeficits`, `certifySupport` and template multiplication; preserve old reference examples only as explicitly historical tooling.

## 8. Acceptance checks

**Shared model**

- Equivalent worlds with the same inventory, residents, pending work and maintenance state yield the same cap, regardless of past admission grouping. Admitting 100 residents ten times creates the same future workload as admitting 1,000 once at the same time.
- A fixture with one shared production bottleneck demonstrates that two resident groups share spare throughput. The next machine is needed only at its actual capacity boundary. Per-type capacities cannot be added together to overbook it.
- Admission accepts arbitrary whole resident counts, including 1, 999 and 1,001. No thousand-person rounding or hidden duplicated spare package remains.
- Increasing usable stock does not reduce verified capacity simply because an idle asset now incurs template maintenance. Removing a genuinely critical Item decreases it; alternate suitable local capacity is recognized by the supported policy.
- Real habitat quality, minimum process power, actual robot duty, whole machinery, contained gas and local environment restrictions still apply.

**Execution and safety**

- Start with clean water/feeds, generate actual waste and recycle it without a startup waste grant.
- Run mixed residents through startup and a complete maintenance/replacement cycle; existing 7,601-day Earth/Mars references are the baseline duration. Record shared stock requirements and exact zero mass error, not a promised percentage saving.
- An occupied support machine cannot simultaneously do incompatible discretionary work; spare machine time is usable. Missing optional recycling feed waits without magic outputs. An unrelated paused project still releases its robots.
- Exporting surplus succeeds; exporting critical material or starting conflicting work fails atomically with a useful reason. Automatic schedules cannot bypass this.
- Two concurrent passenger preparations cannot claim the same headroom. Preparation, flight, arrival, waking and reload preserve each person's count and the destination obligation.
- Hourly and daily tick configurations preserve physical throughput/energy and exact material accounting in isolated steady-flow fixtures. Different startup/chain latency due to tick quantization is disclosed, not incorrectly required to be identical. Save/reload and advance chunking at the same configured tick are identical.

**Migration and performance**

- Load preserved Earth/Mars support fixtures and the century/recovery saves. No copied floor stock, free replacement capital, lost pending matter or duplicated residents; exact mass before/after conversion; continuation succeeds.
- An old save with many same-location certificates becomes one shared program; old partition count cannot determine runtime cost or final cap.
- Repeat the measured 100,000-resident one-versus-100-admission benchmark with identical physical state and maintenance history. Runtime should be comparable after grouping. Also measure a larger resident count, the capacity-query cost, steady ticks and browser interaction. Keep expensive queries out of frame refreshes.
- Run relevant tests, physical references, normal-start admission/continuation, production build and headless browser checks without starting a server. Update the playtest guide, runtime model, AGENT-START and measured limitations. No full Mars-ending claim follows from these checks.

Completion of this change means admission and execution both use location-wide capacity, old supported saves migrate safely, and the no-death rule survives real maintenance and player operations. It does not mean the game is already balanced for a 25-year Mars win.
