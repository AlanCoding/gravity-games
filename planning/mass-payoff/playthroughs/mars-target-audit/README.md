# Mars industrial Target audit

December 10, 2026. Industrial expansion takes priority; no passenger work or completed-state UI. This audit uses the preserved year-25 `mars-growth-restored` save. It is not another 25-year run and does not establish recovered doubling times.

## Actual play inputs and where they stop being Targets

- Mars has one LocationPlan with a `Grow` Target, authored by `mars-industry`. Per 100 robots it asks for eight factories, one refinery, half a separator and 0.1 chip fab, plus power/cooling and other equipment.
- Earth still uses the legacy `earth-orbital` construction preset and standing purchases. It has no ordered LocationPlan Target for keeping launch operations supplied before discretionary construction.
- Both Mars freight legs have **no `Target`** in this campaign. The service uses legacy destination-stock rows. `requestImport` inserts/raises more rows from recursive construction shortages, even in the unrelated Orbital industry route.
- A separate bug also affected actual route Targets: `routeTargetRules` assigned decreasing priority according to composition insertion order. Thus adding a Target alone would not have fixed freight balance.

These are implementation/integration gaps. The intended relative-deficit rule was not being applied throughout the transport path.

## Partial fix: relative-deficit selection, not mixed shipments

Route Target composition entries now share a priority tier. Manifest selection compares relative shortage within a priority tier, after subtracting destination inventory and inbound commitments. Once/Grow orders compare remaining delivery quantities against their composition. Explicitly different legacy priorities remain respected.

Regression tests cover a half-satisfied polymer target versus empty electronics, inbound cargo, explicit priorities and finite/repeating orders. On the same real checkpoint and favorable date, the existing legacy freight route now selects 100 tonnes of electronics instead of polymer. No material, travel or propulsion rules changed. `probes-before.json` and `probes.json` preserve the direct Target probe before/after; `freight-quotes-after.json` preserves the actual legacy route quote after the fix. These are frozen-inventory quotes, not delivered cargo or growth results.

## Local copper exists but capacity is badly matched

The authored copper-bearing basalt contains 0.2 kg copper per tonne; recovery is 90%. A refinery processes ten tonnes/day and yields **1.8 kg copper/day**, using 5 MW while operating. All **415** refineries in the save are doing that job, producing **747 kg/day**. This is neither robot idleness nor failure to select the copper recipe.

The 18 chip fabs would require **3,600 kg/day** copper to run at their catalog rate of one tonne/day each, before construction or other consumers. The actual current electronics batch produces about 2,013 kg/day, with 2.013 fab-equivalents occupied. Copper supply is insufficient to run the installed fabs fully, although this audit does not exclude other simultaneous input constraints.

One entire authored industrial composition per 100 robots contains 19,424.64 kg elemental copper. That includes copper inside electronics and manufactured components: it is **not** a bill for that much separate metallic copper when those components are imported. Do not confuse the two.

The ore grade and processing rates are authored assumptions, not a surveyed Martian deposit. The next production correction must assess ore-handling throughput, power/cooling and the equipment composition together. Turning off copper imports alone, or adding more fabs alone, does not create that capacity. Review an ordinary separation/concentration process using existing machinery before simply multiplying identical energy-intensive refineries. No new processing route, ore-grade change, or production buff has been implemented in this audit.

## Earth repair is enabled but starved

Final stock: 3,456 worn Starhaulers, zero working Starhaulers, 5,661 refurbishment bays, 11,323 transfer/repair workshops, ample power/cooling, **zero electronics**. The automatic refurbishment recipe is enabled and says “Waiting for local inputs.”

A detached legal operation buys 34,560 kg electronics for **$6.912 million** and starts all 3,456 repairs with their ordinary **14-day** duration. Steel, aluminum and polymer are already present. The source save remains byte-identical. This proves the repair recipe/capacity works, not that automatic maintenance is correctly prioritized. Protecting repair parts from discretionary construction and exports remains necessary; purchasing must also preserve availability before the annual seller allowance is exhausted.

Superheavy/`booster` currently returns operational, without a post-flight worn/refurbishment state. The save has 3,775 operational boosters and no worn boosters. Do not describe the Starhauler-only refurbishment feature as covering both craft types.

## Corrected intended player inputs

| Configuration | Purpose |
| --- | --- |
| Earth launch-support Target, ahead of growth | Keep the operating fleet and repair supplies available; repair can consume its associated protected supplies. |
| Mars bootstrap, Once | Deliver the initial machinery and working materials. Seed copper is distinct from recurring dependence on imported copper. |
| Mars industrial Grow Target | Grow local ore processing, power and manufacturing in a composition that can actually sustain its requested growth. Copper remains a desired **local output**. |
| Mars critical-import Target and two-leg service | Replenish the explicitly chosen imported components. Copper is not intended as a permanent critical import. No automatic insertion of arbitrary bulk materials or edits to unrelated business routes. |

Only the relative-deficit selection bug is fixed in this audit. The service's authoritative Target integration, repair protection and local copper rebalance still require implementation and checkpoint validation. There is no new claim that Mars growth is restored.

## Reproduce

```sh
npx vite-node tools/mass_payoff_playthroughs/industry-target-audit.ts
```

Outputs `current-code-audit.json`; all mutations are confined to detached diagnostic worlds. Validation: 447 tests in 63 files and production build pass. No commit, push or server.

## Follow-up: does Grow respond to imports?

User clarification: a repeating route composition must load mixed cargo in its authored ratios when the components are available or purchasable. The previous change only chooses which deficient item fills the hold first. It does **not** implement this mixed-manifest behavior, and must not be presented as completing ratio-based freight. The campaign used destination-stock thresholds, not an implemented repeat-the-seed mixed-cargo service.

`tools/mass_payoff_playthroughs/grow-target-check.ts` runs controlled, non-campaign fixtures. [Results](grow-check.json):

- A Grow composition requesting ten factories and ten refineries, with ten factories and one refinery present, queues nine refineries and no more factories. Supplied outputs do influence construction deficits correctly.
- In an isolated material branch at a fixed evaluation scale, a 1,000 kg electronics request generates a 200 kg copper request. Adding the full 1,000 kg electronics stops electronics production, but the previously generated copper request stays at 200 kg and admits another ore-processing batch. It continues until that old stock threshold is reached; this is not unlimited copper production.
- These are mechanism checks, not proof of city-scale growth or proof that stale requests explain the whole measured regression.

The latter behavior comes from persisting derived requests in `LocationItem.processes[].targets` and updating them with `Math.max(previous, requested)`. Old requests do not disappear when an import satisfies the downstream work. This is the upstream-propagation gap the user identified. Do not retune ore grades or prescribe permanent critical imports before resolving the authoritative-demand model.

Intended rule: the Location's current Target composition plus actual inventory and committed work determine remaining outputs. Derive upstream inputs from that remaining work each scheduling pass. Imports reduce those requirements; historical maxima are not a second independent set of production goals. Authored reserves, if desired, are explicit Targets rather than accidental remnants of previous requests.

Repeating the bootstrap composition is a legitimate strategy to test after mixed manifests and demand propagation work. It is not yet a demonstrated replacement for targeted imports. Human transport remains deferred.

Starhauler repair itself behaves correctly: missing inputs block it, and the ordinary purchased-input operation starts repair. Whether Earth automation supplies it consistently remains unproven; do not report another repair-process defect without evidence.
