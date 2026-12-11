# Earth inventory and legacy outputs

Earth has one surface inventory. It contains people, company equipment, commercial customer payloads, existing landfill trash and one **EarthEconomy** Item. It has no mineable natural minerals. The atmosphere is the separate finite gas account. The scenario begins January 1, 2027; measurements from earlier years remain labeled by their actual reference years.

## Quantities and confidence

| Quantity | Starting parameter | Meaning |
|---|---:|---|
| Municipal waste generation | 2.56 billion tonnes/year | World Bank estimate for 2022; held constant as the initial scenario anchor. It is a flow, not retained landfill. |
| Fraction retained in modeled landfill | 30% | Provisional assumption, pending disposal-category verification and historical reconstruction. It excludes other disposal streams from this particular inventory. |
| Existing landfill seed | 30.72 billion tonnes | Provisional calculation: annual generation × 30% × 40 equivalent accumulation years. **Not an accurate measured global landfill stock.** |
| Fossil CO2 emissions | 38.2 billion tonnes/year | Global Carbon Budget projection for 2026, held constant initially. |
| Land-use CO2 emissions | 5.1 billion tonnes/year | Difference between the reported total and fossil projections for 2026. |
| Gross anthropogenic CO2 | 43.3 billion tonnes/year | Initial legacy emissions anchor; not net atmospheric accumulation. |
| EarthEconomy dry capital mass | Approximately 1.40 trillion tonnes | Scenario extrapolation: 1.1 trillion tonnes in 2020 × 2^(7/20). Not a measured 2027 industrial inventory. |

The annual waste anchor comes from [World Bank What a Waste 3.0](https://www.worldbank.org/en/publication/what-a-waste). It does not establish the landfill seed or its composition. A better retained-stock estimate requires historical disposal, decomposition, landfill-gas loss, leachate and recovery; multiplying all waste ever generated would overcount what remains. The 40-year-equivalent assumption is a temporary first-pass magnitude, not an observed residence time.

The emissions anchors are from the [Global Carbon Budget 2026 release](https://globalcarbonbudget.org/fossil-co2-emissions-decrease-in-2026/). They are masses of CO2, not carbon or CO2-equivalent greenhouse gases. Freezing those rates into 2027 is a scenario assumption, not a forecast.

The capital anchor follows [Elhacham and colleagues' anthropogenic-mass study](https://www.nature.com/articles/s41586-020-3010-5): approximately 1.1 teratonnes near the 2020 crossover with biomass and a recent roughly 20-year doubling period. Here dry in-use human-made material is a proxy for EarthEconomy's physical capital. It includes structures, excludes people and separately initialized waste, and is much broader than just industrial machines. The separately seeded company equipment and customer satellites are subtracted from the aggregate Item to avoid counting that starting capital twice.

## Composition and retirement

EarthEconomy's provisional retirement mixture is 90% construction rubble, 5% metal slag and 5% mixed industrial residue by mass. Each output has a defined elemental composition. The Item's composition is derived from those outputs, so retirement conserves every modeled element. The fractions are engineering placeholders, not an assay of world capital.

Landfill trash is a separate mixed Item with its own provisional elemental composition. It must not be equated to the existing service recipe's wet waste, which contains substantial water. Plasma-arc processing can recover either mixture into named elemental-ish forms using the ordinary plant and energy requirements.

Retirement produces the whole represented capital mass once. It neither re-adds the existing landfill nor turns people or replacement factories into scrap. Before retirement the unique Item cannot be sold, moved, copied or fed into ordinary recycling.

## Ongoing outputs

```text
EarthEconomy operating:
    provide remaining resident support
    admit bootstrap goods and customer payloads through defined supply limits
    output modeled retained municipal trash -> Earth.inventory
    emit gross CO2 -> EarthAtmosphere.inventory
    record otherwise untracked terrestrial source mass under EarthEconomy

EarthEconomy absent:
    no further legacy support, purchases, payload refill, free propellant or emissions
    ordinary player industry continues consuming and producing counted Items
```

An emissions preview can use the gross rate above. A realistic atmospheric trajectory also needs oxygen consumption, carbon sources, land/ocean sinks and the chosen starting gas composition. Until those are modeled, gross output must not be presented as predicted net atmospheric growth. The external EarthEconomy boundary can account for unmodeled terrestrial exchange without creating a second Earth surface or player-accessible biosphere inventory; every exchange still needs an explicit signed ledger entry. Other processors and scoops conserve tracked mass normally.

Replacing a service stops its old supply. The corresponding reduction in emissions and waste needs sector-specific engineering estimates; a uniform activity multiplier is only a sensitivity input, not a gameplay lever or a claimed physical relationship. The prototype output calculation uses that explicit provisional multiplier. Do not run the old wet-service-trash adapter as an additional legacy stream: it would count waste twice.
