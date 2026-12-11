# Service trash and plasma recovery

Services produce physical **service trash**. It is an ordinary mass-valued Item at the location where the services were delivered. Earth gets trash; a Mars colony gets trash. It can accumulate, travel on a transport, or feed another processor.

```text
provideCivilServices(location):
    consume local material inputs
    deliver civons while operating
    credit serviceTrash to the same location
```

The first-pass service batch consumes 1,100 kg of electronics, medical supplies, textiles, precision parts, water, polymer and steel. It delivers 1,000 civons over one day and returns **1,100 kg service trash**. This is a combined wet waste stream, including used water, rather than a dry-rubbish estimate.

The trash's elemental composition is the mass-weighted composition of all those ingredients. It is not an arbitrary garbage recipe that discards inconvenient elements. Recycling the same trash cannot yield more metal than originally entered the service process. In-use service robots and buildings remain separate inventory and do not become trash merely because a service was delivered.

## Earth legacy services

EarthEconomy is the unique exceptional source of terrestrial production. It adds modeled municipal waste to `landfill-trash` at Earth. That existing stock and annual flow use a separate baseline from the replacement service recipe's wet trash. Do not emit both descriptions of the same legacy waste.

As corresponding legacy production is replaced, its waste output stops. Replacement services consume their own inputs and return their own composition-defined `service-trash`. Their material does not come from an untracked source. Both waste Items can be processed normally. [Earth quantities](earth-baseline.md) separates annual waste generation, provisional retained landfill and the capital scrap released by retirement.

## Plasma-arc recipes

```text
plasmaArcServiceTrash {
    consume: 1000 kg serviceTrash
    use: 1 plasmaArcPlant
    require:
        power: 2 MW
        heatRejection: 2 MW
    duration: 1 day
    produce:
        each contained element's mass as a specific material form
}
```

| Contained element | Recovered form |
|---|---|
| Al | Aluminum slag, modeled as pure Al |
| C | Amorphous carbon |
| H | Hydrogen gas |
| O | Oxygen gas |
| N | Nitrogen gas |
| Si | Silicon solid |
| Fe, Cu, Ni | Their defined pure metal forms |
| P | Red phosphorus |
| S | Native sulfur |
| Other modeled elements | Their defined default pure forms |

There is never an inventory entry called abstract “Al” or “C.” Recovered forms can satisfy compatible pure-element recipe requirements. A demand for a specific form, such as graphite or liquid oxygen, still needs the corresponding form or a conversion recipe.

The plant represents plasma decomposition **plus separation, condensation and gas capture**. The initial numerical model assumes full elemental recovery into named forms and charges time, electrical power and cooling. The 2 MW × one-day batch is 172.8 MJ/kg; throughput, recovery and equipment parameters are provisional engineering estimates. If later processes have imperfect recovery, the unrecovered material must remain in an explicitly composed residue rather than disappear.

The same recipe generation covers mixed mineral slags, medical residue, repair residue and other defined waste mixtures. It does not include humans or hibernating humans. Ordinary mechanical recycling can remain a separate, cheaper process that leaves mixed residue; plasma recovery closes those remaining material paths.

Review concrete quantities in [the material recovery recipes](recipe-reference.md#material-recovery), and the service inputs in [the human and Earth specification](people-and-earth.md).

## Hot forms and atmospheric disposal

Reentry and plasma decomposition share the elemental output mapping. Reentry initially credits hot vapor Items to the atmosphere; the integrated plasma recipe includes separation/cooling and returns its declared recovered forms. Subsequent condensation, oxidation and fallout conserve matter through explicit recipes/transfers. See [gas Items and satellite disposal](gases-and-disposal.md). Waste-processing throughput and its own machinery replacement are part of [self-sufficient support](closed-support.md), including at Earth.
