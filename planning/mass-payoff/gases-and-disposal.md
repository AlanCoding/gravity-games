# Gas Items and disposal accounting

A gas is a mass-valued material Item. Natural atmospheric accounts hold it directly; player-held stocks require compatible contained Item variants at the location. `nitrogen-gas` represents N2 and can hold 0.125 kg, a million kg or planetary quantities. Its material definition has `discrete: false` and `kgPerUnit: 1`; a tank holding that material is a discrete, composition-preserving shell-plus-contents variant. Empty/full/partial states and processor withdrawal are specified in [containers and inputs](containers-and-inputs.md). `Element.N` is composition metadata. It is not a purchasable object or a second stock. Finite precision in the numeric representation does not impose whole-kilogram gameplay batches.

The atmosphere is a location inventory. Its normal contents are gas Items, but it can also retain ablation products and aerosols. That does not require vertical layers or a spatial simulation. A form stays distinct from its elemental composition even when it contains only one element.

## Satellite end of life

```text
workingSatellite -> brokenSatellite             // same orbit, same mass
brokenSatellite -> recovery recipes             // working plant required
brokenSatellite -> transported orbital landfill // only if actually moved
satellite on a validated reentry trajectory -> atmosphere products
```

Failure alone leaves a broken whole Item in the same orbital inventory. It supplies no information or other function. An orbital landfill can be the accumulated broken Items at that orbit. If the player chooses a different graveyard orbit, reaching it is ordinary transport with a real trajectory, propellant and timing. There is no mass-erasing garbage button or automatic teleport to a second inventory.

Internal panels and chips remain inside a satellite until a recovery/destruction transformation releases them. The same principle applies to other equipment. Calendar lifetime and active-use wear both produce named broken Items, rather than deleting stock.

## Shared conversion forms

The composition-to-output mapping is shared between hot ablation and integrated plasma recovery. Every modeled element has a named gaseous or vapor form, including aluminum vapor, silicon vapor, iron vapor, carbon vapor, phosphorus vapor and sulfur vapor. Ordinary gas species such as nitrogen, oxygen, hydrogen, helium and argon reuse their gas Items.

```text
hotProducts(item, quantity):
    for each element and mass fraction in item.composition:
        output vaporForm[element], quantity * item.massPerUnit * fraction

cooledPlasmaProducts(item, quantity):
    use the same contained masses
    output the declared recovered forms after separation and cooling
```

Thus an integrated plasma plant can return aluminum slag and amorphous carbon while reentry first credits aluminum vapor and carbon vapor. They share the accounting and elemental masses; they need not pretend to share temperature or physical phase. No generic “satellite gas” with lost chemical identity is needed.

The complete-ablation approximation credits every contained kilogram to the atmosphere and removes the original satellite once. It does not yet claim chemical equilibrium or an atmospheric residence time. Reentry metal vapors can condense into particles; measurements have identified spacecraft-derived metals in stratospheric aerosol. [Murphy et al., 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10614211/).

Condensation, oxidation and fallout are subsequent ordinary transformations/transfers. Condensing aluminum changes its form without adding mass. Producing alumina must consume atmospheric oxygen as well as aluminum; it cannot create oxygen. Fallout transfers retained material from the atmosphere to the surface inventory. Any surviving fragment stays a composed remnant Item rather than vanishing. These physical rate/chemistry estimates remain engineering work; they must not be confused with permission to retain all metal as stable atmospheric vapor forever.

A failed satellite in a distant orbit cannot select “burn up” without a feasible trajectory to an actual atmosphere. The terminal mass conversion is separate from transport validation. Scoop processing may collect only species its validated capture design supports; adding vapor Items does not automatically make every scoop capable of harvesting them.
