# Library references and original expansion candidates

The purpose of reference browsing is to find missing equipment roles and interesting physical tradeoffs. It is not to import artwork, prose, part names, game balance or a technology tree. The [original concept shelf](../../src/games/mass-payoff/data/library.ts) contains 49 candidates organized around this game's inventory model. [Designations](catalog-designations.md) separate Beginner, MVP and later library scope from engineering readiness.

## Comparisons

**Atomic Rockets.** Its [engine introduction](https://www.projectrho.com/public_html/rocket/engineintro.php) distinguishes propulsion by thrust, exhaust velocity and power requirements, including whether power-plant mass is part of a quoted engine. Its [nuclear engine collection](https://www.projectrho.com/public_html/rocket/enginelist2.php) provides a useful breadth reference. Our inference: a catalog of four complete craft profiles leaves much of the design space unexplored. Add electric, thermal, nuclear and beamed candidates, but evaluate them as complete inventory systems including tanks, radiators and fuel production. The site itself cautions that its compiled values need independent checking. It is an index for further primary engineering research, not our numeric database.

**Near Future Propulsion.** The [maintainer's repository](https://github.com/post-kerbin-mining-corporation/NearFuturePropulsion) distinguishes electric thruster families and their different propellants, electrical demands and performance roles. Our design response is to keep argon Hall, gridded ion and high-power plasma tugs as separate candidates rather than reskins of one generic electric craft. Their supporting propellant and power chains matter as much as their pictures. No mod performance tables or files were imported.

**Far Future Technologies.** The [maintainer's repository](https://github.com/post-kerbin-mining-corporation/FarFutureTechnologies) spans speculative propulsion, power and resource collection; its [change history](https://github.com/post-kerbin-mining-corporation/FarFutureTechnologies/blob/master/changelog.txt) illustrates coupling among engines, fuels, tanks and thermal behavior. Our inference is that advanced engines need supporting industrial Items, not just higher Isp. The concept shelf therefore includes isotope separation, fuel fabrication/recovery, fusion targets and specialized materials. We do not adopt its science currency, part names or technology-tree progression. Its artwork is expressly not available for redistribution and has not been used.

## Reference handling

No external artwork, source archive or catalog dataset was downloaded or copied into the repository. If later comparison needs local files, use `.cache/mass-payoff-references/<source>/`, already excluded by the repository's `.cache/` ignore rule. Keep an origin URL and retrieval note beside private files. Never import that directory into game code, and never force-add it to Git. Commit only original design notes, source links and independently developed data with appropriate evidence.

## Breadth still to resolve

The original shelf covers chemical/thermal/electric/nuclear/fusion/beamed propulsion; generation, storage and heat; nuclear/fusion fuel industries; advanced habitats and interstellar support; capture/tethers and volatile transport. It is a working coverage map, not a claim to contain every eventual Item. New material forms and detailed prototype units will enlarge it substantially when each engineering chain is developed.

Nuclear salt-water propulsion is explicitly speculative. Its four-stage, sixteen-unit program is an original game-design proposal, not a prediction that sixteen tests would make a real design viable. Detailed parameters require independent engineering references; the current outline cannot qualify or construct a runtime Item.
