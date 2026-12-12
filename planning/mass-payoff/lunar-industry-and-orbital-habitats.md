# Lunar industry, slings and orbital habitats

## Implemented models

All production uses the existing Item, ProcessBatch and Location Target models. Transport uses Routes; beamed power uses existing ServiceLinks. The Lunar glassworks preset is available in Play → Automations → Templates. It creates ordinary editable workflow entries and paid supply policies; it does not grant stock.

- Lunar trace regolith: 599.895 kg anorthite, 400 kg pyroxene, 0.005 kg copper and 0.1 kg hydroxylapatite per tonne. Recovery produces 4.5 g copper, 90 g phosphate mineral and 999.9055 kg explicit tailings. The lunar modal inventory is redistributed, not enlarged.
- Lunar glass solar array: 70% silica, 5% silicon, 24.999% aluminum and 0.001% phosphorus; 50 W/kg peak at 1 AU. A vacuum photovoltaic fabricator makes it. It avoids copper/polymer in the panel itself; robotics, electronics and maintenance still need imported or slowly recovered materials.
- Lunar radiator: 90% aluminum, 10% silica; 150 W/kg. Silica synthesis is an explicit balanced process.
- Lunar sling: ordinary constructed equipment, commissioned before use. Export uses a MassDriver Route selecting this launcher. A reinforced Cinderburn pays aluminum/oxygen insertion propellant; this is not a free orbital catch.
- Rotating orbital habitat and Island Three: installed Items provide habitat volume, usable floor area and artificial-gravity floor area, while consuming power. Biological operations request those services. Ground habitats require surface gravity; orbital habitats do not function as surface buildings.
- Recipe minimum/maximum gravity and vacuum requirements qualify construction. This is a foundation for future location-specific processes; it is not a new centrifuge catalog.
- Shared planetary area limits: [area model](site-area.md).

## Sling reference and limits

Source: [Lunar mass launchers](https://alancoding.github.io/posts/lunar-mass-launchers/) and the local `Lunar-Catcher-Launcher/sling_launcher/results/split_tie` results, especially `all_estimates.json` and `publication/mass_groups.json`.

The 1 t reference has 43,396 kg tethers/fittings, 1,253,045 kg imported equipment including power/thermal equipment, and 1,193,413 kg local ballast. Cycle time is 6,633.486 s, release acceleration 50 g, cycle electrical energy 29.781 GJ. The source explicitly reports unresolved engineering constraints and `feasible_design: false`; it is not validated hardware.

The initial game launcher scales the mechanical plant and cycle energy by three to accommodate a **3 t total accelerated package**, including stage and insertion fuel. External solar/cooling capacity is paid separately. Linear scaling is an authored approximation, not another engineering optimization. Solar sheets are provisionally rated for 600 m/s²; conventional fragile cargo and people are not qualified.

Tests launch and arrive a real 1 t solar cargo, debit insertion fuel, account electrical energy, preserve save/reload launcher selection and conserve mass. Beamed power is independently tested by enabling a lunar refinery that otherwise cannot run.

## Resource evidence

[NASA lunar-soil compilation](https://ntrs.nasa.gov/api/citations/20080003835/downloads/20080003835.pdf) gives representative copper concentrations of a few ppm; [Apollo 16 sample 65015](https://lsc.apolloinrealtime.org/apollo-16/65015/65015/) includes 1.8 ppm. The game uses 5 ppm with 90% recovery, explicitly provisional. This is not evidence for a profitable rich copper ore body. Importing electronics/copper and using aluminum conductors remains sensible.

[Landis, lunar solar-cell production](https://ntrs.nasa.gov/citations/20060004126) motivates silicon, aluminum and glass pathways. The MVP folds purification and reagent recovery into the fabricator; it does not implement or validate a complete industrial process chemistry. The panel's 50 W/kg is an authored performance estimate.

## Island Three scope

Two cylinder hulls, fitted habitat, services and a new vector illustration are in the library. The authored bill uses 7 trillion kg lunar mineral shielding, 7.01 trillion kg structural steel across hull/fit-out, 11 billion kg aluminum, 10 billion kg silica, 2 billion kg polymers, 200 million kg electronics, 900 billion kg nitrogen and 300 billion kg oxygen. Total: **15.2332 trillion kg**. These are provisional game quantities, not an engineering-certified colony design.

A preliminary hoop-stress check is included to avoid an implausibly light steel bill. For 1 g, 50 kPa pressure, steel density 7,850 kg/m³ and an authored 500 MPa allowable stress, `t = p*r / (allowable - density*g*r)` gives 0.631 m thickness and 6.37 trillion kg for two lateral shells. The hull allocates 7 trillion kg steel; mineral shielding is assumed nonrotating. This still omits detailed end-cap, joint, fatigue and dynamics engineering. [McKendree's primary study](https://www.zyvex.com/nanotech/nano4/mckendreePaper.html) discusses the combined pressure/rotation structural problem; the numerical budget here is our screening calculation, not a quoted design certification.

The initial pair is approximately 32 km long with 3.2 km radius; thick shielding dominates. Usable floor/service volume is deliberately much smaller than the full cylinder gas volume. Ten units is a reporting convention for “fleet,” not an additional achievement. Nitrogen import, orbital assembly, food loops, transport throughput and inhabited support must be proven before reporting a completion date. Hull construction alone is not a completed inhabited Island Three.

[The NASA settlement study](https://ntrs.nasa.gov/citations/19770014162) is useful context, but it is not a primary validation of this exact cylinder bill.

## Outstanding extensions

- A true catcher/tether capture route; present Cinderburn insertion must remain paid.
- Better qualification and material bills for lunar thin-film manufacturing, sling stress/peak power, and large orbital habitats.
- A complete normal-start orbital colony workflow and resident-support proof; no completed Island Three state is exposed in the UI.
- Catalog-specific habitat art beyond the first rotating habitat/Island Three assets and basic environment checks.
