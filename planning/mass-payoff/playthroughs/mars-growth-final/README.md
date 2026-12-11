# Mars construction growth — verified normal-start campaign

Snapshot before implementation: `e70441a`. This report and its implementation are captured by the subsequent growth-results commit; `e70441a` remains the pre-change baseline.

## Strategy and evidence

The campaign starts from `initialWorld()` with the same five configurations as the baseline: daily cadence, Earth orbital construction, the Mars starter-pack service, Mars industrial construction, and the one-million-person settlement objective.

At year **17.0534**, a sixth submitted action sets the Earth AI-satellite construction amount to zero. Existing satellites continue earning until normal expiry; Earth supply/passenger planning and Mars industry remain enabled. Cash is already ample. This limits additional orbital traffic and simulation overhead. It is a strategy change, so later results are not a pure five-action comparison.

The continuation uses the campaign’s own saved state, not a grant or scenario seed. The year-17 checkpoint’s SHA-256 matches its last recorded command. Year-5/10/15 checkpoint hashes also match commands in that same prefix. `run-context.json` records this verification. The final continuation runs alone in this directory; earlier overlapping diagnostic runs are not used as final evidence.

Submitted configuration actions count once each, independent of quantity. Clock advances and automatic purchases/builds/flights are not extra player actions. Navigation and field edits are excluded; six submissions are not six literal clicks.

## Implementation under test

- Robot targets contain construction outputs. Processor material requests are handled separately.
- Built capital determines a 25% investment horizon; no all-items-complete growth gate. Tank contents do not inflate capital mass. Fractional whole-item targets still wait until a complete item fits.
- Essential support precedes industry, which precedes discretionary methane/LOX stockpiling. Output deficits arbitrate actor order within those classes.
- Continuous batch throughput and capture machine count shrink to available services rather than rejecting an oversized request.
- First-admission spending protection includes steel, electronics, textiles and precision parts.
- Material transfers skip irrelevant age scans; automatic scheduling skips non-due sorting and caches sort scores. A five-day before/after checkpoint comparison has identical state.
- Current fractional construction batches save/reload under the same lane constraints accepted by production.
- Awake local people consume living batches; reserved incoming passengers do not inflate that consumption. The failed arrival branch is preserved in [diagnostics](../mars-continuous-growth/diagnostics/arrival-rate-bug/diagnosis.json). Genuine deaths remain terminal, retain body mass, and produce reloadable saves.

## What enabled faster growth

The decisive structural change is removing the all-items-complete growth gate. Previously, one expensive or input-starved composition row could stop the next expansion tier even while other factories could be built. Now completed construction-output inventory continuously increases the investment horizon. The same relative-deficit selection can pursue another feasible building without waiting for the last fab or tank row.

Separating processor material targets from robot construction targets also means robots choose investments among things they actually construct. Dependency requests for missing equipment still enter that construction competition; material stocks belong to their producing actors.

Two scheduling corrections make existing capacity more usable: proportional output deficits replace incidental inventory insertion order within priority classes, and batches shrink to available services rather than leaving an oversized refinery fleet wholly idle. Essential support precedes industry; propellant stockpiling follows. This order alone does not protect tomorrow's living supplies, as the terminal oxygen failure demonstrates.

These changes were tested together, not as controlled individual ablations. The measured improvement cannot be assigned a precise percentage to any one change. Imported inputs and equipment also contribute; the preset has a 25% investment horizon, not a 25% growth-rate bonus. No reaction yields, ore grades, construction speeds or free inventory were increased in this round. The sixth action stopping new Earth AI-satellite construction occurred after year 17, so it cannot explain the year-10–15 doubling improvement.

Performance changes (skip irrelevant wear scans, skip non-due actor sorting, cache sorting scores) reduce computation; they do not change in-game production rates. Fractional-batch persistence and awake-versus-incoming passenger fixes make the campaign executable but are not resource grants or faster construction.

## Copper constraint in the authored model

The default composition contains **19,424.64 kg copper per scale**, with one refinery recovering **1.8 kg copper/day**. Fixed-composition growth supplied only by local copper therefore has an optimistic doubling time of **20.48 years**: `ln(2) × 19424.64 / 1.8 / 365.25`.

This assumes every refinery works only on copper, ignores other inputs and delays, and excludes imports or spending accumulated copper stocks. It is a bound on this game preset/recipe, not a real Mars engineering estimate. The much faster observed growth relies on imports. `composition-throughput.json` contains the calculation and assumptions.

## Measurements

The requested 25-year attempt **ended at year 17.87269 with a death and game over**, without Planet B. It was not advanced past terminal death. There are therefore no year-20 or year-25 checkpoints. Six submitted configurations succeeded; no additional manual supply interventions were used.

| Year | Robots | Factories | Refineries | Chip fabs | Residents |
|---|---:|---:|---:|---:|---:|
| 5 | 1,000 | 3 | 2 | 0 | 0 |
| 10 | 1,644 | 190 | 13 | 1 | 0 |
| 15 | 6,859 | 675 | 64 | 5 | 0 |
| 17.87269 (terminal) | 22,759 | 1,307 | 153 | 13 | 269 surviving |

Effective doubling times from year 5–10: robots **6.97 years**, factories **0.84**, refineries **1.85**, solar capacity **1.09**. From year 10–15: robots **2.43 years**, factories **2.73**, refineries **2.17**, solar **2.15**. Robot count from year 15 to terminal implies **1.66 years**, but imports and shipment arrivals contribute: these are measured stock-growth rates, not proof of locally self-sufficient replication or a constant exponential trajectory.

`five-year.json` and `year-N-save.json` preserve exact five-year checkpoints; `doubling-times.json` reports complete interval doubling times. Free workers and service budgets are instantaneous observations, not integrated utilization. At year 15 all 6,859 robots were free at the snapshot while electronics, copper and graphite were nearly exhausted. Construction capacity alone was not the bottleneck.

There were **68 completed locally fueled Mars return flights**, $251.1 trillion cash, and 270 awake residents immediately before the terminal death. The old 25-year baseline had only 3,507 robots and no residents. Faster growth is demonstrated; completion is not.

## Actual blockers and next changes

1. **Immediate terminal blocker: gaseous oxygen.** The 270-person daily living batch needed 208.413 kg; only 200.70645 kg was available, a 7.70655 kg shortfall. Food (8,983.864 kg) and water (68,883.046 kg) were sufficient. The location had 143,743,026.58 kg liquid oxygen, but living requires the gaseous Item. Producer targets and people-first ordering do not protect the next tick's gas reserve from liquefaction. Reserve the living feed before discretionary consumers, or provide an ordinary vaporization process with appropriate automatic priority. No free phase conversion was inserted to rescue this run. See `terminal-diagnosis.json`.
2. **Unbounded polymer production.** The polymer processor still has no output-stock target and has accumulated 137,800,964 kg polymer. Its default operation can consume feed indefinitely while other chains are short. Configure a material output target on that processor independently of robot construction targets.
3. **Electronics and copper throughput.** Final electronics stock is zero; copper was also nearly empty at years 15 and 17 before the next shipment. Final copper is 23.30 t after delivery, so not every material is exhausted at the same instant. The authored copper recovery/composition ratio above bounds local-only growth to an optimistic 20.48-year doubling. Larger recurring imports or a concrete rebalance of refinery throughput/composition is required for sustained faster local replication. Robot scheduling cannot remove that constraint.
4. **Other upkeep competition remains.** Terminal automatic blockers include civil services, infrastructure maintenance and factory input shortages. Factory capacity is also occupied by competing recipes. The final audit records these rather than treating extra robots as a universal solution. Admission reserve accounting across multiple incoming waves deserves further testing; this run does not establish safe long-term settlement admission.

## Validation and limitations

All **391 tests / 58 files passed**, as did the production build (existing bundle-size advisory). After a test-fixture-only correction, the affected 10-test suite also passed. Save/reload is identical, terminal one-day continuation is identically frozen, and relative global mass error is 2.07e-16. Full command replay was not run. No browser playability claim is made.

The recorded 541-second wall time covers only the isolated year-17.0534 continuation, not the whole normal-start campaign. Earlier diagnostic runs were slower and overlapped accidentally; they were stopped and their mixed progress excluded. Verified checkpoint hashes and the isolated continuation preserve the normal-start evidence chain. No post-snapshot commit, push or dev/preview server was made.
