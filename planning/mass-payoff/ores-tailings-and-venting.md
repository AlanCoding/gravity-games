# Mars ores, tailings and gas handling — December 8, 2026

Implemented in the ordinary Item / Location / ProcessBatch model. Natural is an occurrence annotation on Mars, not a special consumption rule.

## Concrete feedstocks

| Feed (1,000 kg) | Composition by existing game materials | Selective output | Tailings |
|---|---|---|---|
| Copper-bearing basalt | 499.8 kg pyroxene, 300 kg fayalite, 200 kg anorthite, 0.2 kg trace copper | 0.18 kg copper | 999.82 kg, including 0.02 kg unrecovered copper |
| Phosphate-bearing basalt | 490 kg pyroxene, 300 kg fayalite, 200 kg anorthite, 10 kg hydroxylapatite | 9 kg hydroxylapatite | 991 kg, including 1 kg unrecovered apatite |

Copper recovery uses the refinery at the existing provisional 10 t/day and 5 MW. Apatite separation uses the separator at 100 t/day and 0.5 MW. Both recover 90% of the target; all other atoms stay in tailings. The recovered apatite uses the existing refining recipe: 90% elemental recovery plus 10% slag. Thus one tonne of phosphate-bearing feed ultimately yields about 1.50 kg phosphorus, with calcium, contained oxygen/hydrogen and slag as coproducts.

These are **game abstractions**, not complete chemical flowsheets. Copper occurs as a trace assay inside mixed rock, not a claim that free copper nuggets are dispersed through it. Reagents, host chemistry, beneficiation limits and extraction energy need later calibration. The 1% apatite grade and 90% recoveries are assumptions. The bulk Mars budget allocates each feedstock 1% of its modeled non-ice solids, replacing 2% previously labeled pyroxene; total planetary mass does not increase. This is not a measured reserve or an excavation/depth model.

[Goetz et al. (2023)](https://agupubs.onlinelibrary.wiley.com/doi/10.1029/2021JE007101) reports localized copper enrichments of 200–400 ppm, with background around 20 ppm or lower. The implemented 200 ppm feed represents selected enriched material, not typical Martian crust. Reports of about 1,100 ppm are local abundance measurements, not 1,000 distinct copper mineral types.

Tailings remain normal inventory, with exact residual elemental composition. Each feed has one tailings Item; no per-batch waste types. They may be transported or explicitly plasma-processed. They are deliberately excluded from default plasma trash processing so bulk rock cannot crowd out life-support recycling.

## Refinery UI and venting

Use the existing ordered automatic process list for the refinery/separator. Gas handling is a separate **shared location policy**, visible in Industry and Inventory: select a gas, enter a kilogram reserve, and press Set surplus policy. Disable removes that rule. All policies start off. One policy applies across all processors, rather than configuring each refinery separately.

After completed production and human-support processing, excess *free* contained gas is drained. Empty shells remain local. Batch-owned inputs/output containers are not touched. Existing human-support checks may veto disposal; the gas then stays. Keep enough reserve for fuel and future jobs: the policy does not predict future demand. Gas enters the planet's modeled atmosphere on an atmospheric surface, or the existing exhaust ledger in vacuum. It never disappears from mass accounting. Liquids are not ventable through this operation; there is no free boiloff/phase conversion.

This is post-production disposal: a batch still needs enough receiving containers for its output and residence time. There is no direct-to-atmosphere output port yet.

## Empty tank families

Already implemented: `gas-vessel`, `cryo-vessel`, `industrial-vessel`, `reservoir`, plus fixed spacecraft-specific tank modules. Empty shells have no previous-gas identity. Filling chooses an allowed species from the design's explicit capacity map; draining returns the same empty shell. An oxygen gas vessel can subsequently hold nitrogen. Exactly one remainder type per location/design/species pool remains enforced.

The current capacity maps are MVP compatibility assumptions, primarily pressure/temperature classes. They do **not** yet model chemically segregated ammonia/hydrogen/oxygen-clean equipment or purge consumables. Keep the small shell catalog; future chemical-family restrictions should narrow these maps (and introduce only a few justified service classes), never create one empty Item per fill gas.

## Action budget and validation

Every Campaign verification now includes submitted player-action counts by command kind. Counts include repeated scripted commands and failed submissions. Quantity does not multiply actions. Time advances and engine-generated work do not count. Navigation/field editing are excluded, so this is a lower bound on actual UI effort, not a literal mouse-click recording.

The [historical action audit](playthroughs/action-audit/result.json) finds 30,788 submissions in the 48-year controller, including 16,601 purchases, 9,979 fills and 3,226 launches. Local-growth used 6,681; critical-import used 11,416. **These workloads are not acceptable player automation.** This audit reads saved command traces; it does not replay them against the changed catalog.

The [new engineering fixture](playthroughs/ore-vent-reference/result.json) configures three production lists and two vent policies, then advances 12 days without further player work. It processes 10 tonnes of each ore and 10 tonnes of wastewater, keeps tailings and reuses shells. Reload continuation is checked. Its equipment is seeded: it is not normal-start Mars completion evidence.

Reproduce:

```
npx vite-node tools/mass_payoff_playthroughs/action-audit.ts
npx vite-node tools/mass_payoff_playthroughs/ore-vent-reference.ts
npm test
npm run build
```

Next automation work: replace repeated controller purchases/fills/launches with persistent in-game replenishment and route policies, then rerun a normal-start strategy with an explicit action budget (tentative target: tens of setup decisions, not thousands). Existing schedules and operation-level purchasing should be used before adding new configuration concepts. This change does not claim a new Planet B completion date.

Validation: 300 tests across 45 files passed; production build passed (existing large-chunk advisory). No server, commit or push.
