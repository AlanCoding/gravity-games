# Body mineral inventories

Every modeled extraterrestrial body has one finite initial mass divided among named minerals, native elements, ices or atmospheric species. The entire inventory can be depleted. Each location has one inventory containing both its starting minerals and any later arrivals or products. Processors consume these entries directly. Earth is excluded from whole-body initialization. The Moon retains its two explicit locations: its solids are provisionally divided equally between equator and pole, with water ice assigned to the pole; no mass is shared or duplicated.

Body masses use published estimates or GM-derived estimates at the stated precision. Mineral proportions below are **provisional whole-body models, not measured mineral censuses**. Exact kilogram totals are accounting precision, not observational certainty. Gas and ice inventories are identified as such rather than mislabeled as minerals. All species have elemental compositions.

## Bodies

| Body | Full initial mass (kg) | Mass provenance |
|---|---|---|
| Mercury | 330,110,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/mercuryfact.html); Published mass rounded to stated precision |
| Jupiter | 1,898,130,000,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/jupiterfact.html); Published total; interior species are a coarse mass-accounting placeholder |
| Uranus | 86,811,000,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/uranusfact.html); Published total; interior species are a coarse mass-accounting placeholder |
| Neptune | 102,409,000,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/neptunefact.html); Published total; interior species are a coarse mass-accounting placeholder |
| Moon | 73,460,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html); Published mass rounded to stated precision |
| Bennu | 73,290,000,000 | [Source](https://arcnav.psi.edu/urn%3Anasa%3Apds%3Acontext%3Atarget%3Aasteroid.101955_bennu); Published mass rounded to stated precision |
| Ryugu | 449,000,000,000 | [Source](https://ssd-api.jpl.nasa.gov/sbdb.api?phys-par=1&sstr=162173); GM 3.00e-8 km³/s² divided by G; rounded to 3 significant figures |
| Eros | 6,687,000,000,000,000 | [Source](https://arcnav.psi.edu/urn%3Anasa%3Apds%3Acontext%3Atarget%3Aasteroid.433_eros); Published mass rounded to stated precision |
| Mars | 641,690,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html); Published mass rounded to stated precision |
| Phobos | 10,600,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html); Published mass rounded to stated precision |
| Ceres | 938,000,000,000,000,000,000 | [Source](https://ssd-api.jpl.nasa.gov/sbdb.api?phys-par=1&sstr=1); GM 62.6284 km³/s² divided by G; rounded to 3 significant figures |
| Vesta | 259,000,000,000,000,000,000 | [Source](https://ssd-api.jpl.nasa.gov/sbdb.api?phys-par=1&sstr=4); GM 17.2882844 km³/s² divided by G; rounded to 3 significant figures |
| Psyche | 24,000,000,000,000,000,000 | [Source](https://ssd-api.jpl.nasa.gov/sbdb.api?phys-par=1&sstr=16); GM 1.601 km³/s² divided by G; rounded to 3 significant figures |
| Venus | 4,867,300,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/venusfact.html); Published mass rounded to stated precision |
| Saturn | 568,320,000,000,000,000,000,000,000 | [Source](https://nssdc.gsfc.nasa.gov/planetary/factsheet/saturnfact.html); Published mass rounded to stated precision |

## Mineral and volatile definitions

| Species | Formula | Phase | Elemental mass fractions |
|---|---|---|---|
| Anorthite | CaAl2Si2O8 | mineral | Ca: 14.3885%; Al: 19.4245%; Si: 20.1439%; O: 46.0432% |
| Forsterite (Mg olivine endmember) | Mg2SiO4 | mineral | Mg: 34.2857%; Si: 20%; O: 45.7143% |
| Fayalite (Fe olivine endmember) | Fe2SiO4 | mineral | Fe: 54.902%; Si: 13.7255%; O: 31.3725% |
| Enstatite (Mg pyroxene endmember) | MgSiO3 | mineral | Mg: 24%; Si: 28%; O: 48% |
| Ferrosilite (Fe pyroxene endmember) | FeSiO3 | mineral | Fe: 42.4242%; Si: 21.2121%; O: 36.3636% |
| Ilmenite | FeTiO3 | mineral | Fe: 36.8421%; Ti: 31.5789%; O: 31.5789% |
| Quartz | SiO2 | mineral | Si: 46.6667%; O: 53.3333% |
| Hematite | Fe2O3 | mineral | Fe: 70%; O: 30% |
| Magnetite | Fe3O4 | mineral | Fe: 72.4138%; O: 27.5862% |
| Serpentine (Mg endmember) | Mg3Si2O5(OH)4 | mineral | Mg: 26.087%; Si: 20.2899%; O: 52.1739%; H: 1.44928% |
| Troilite | FeS | mineral | Fe: 63.6364%; S: 36.3636% |
| Albite | NaAlSi3O8 | mineral | Na: 8.77863%; Al: 10.3053%; Si: 32.0611%; O: 48.855% |
| Hydroxylapatite | Ca5(PO4)3OH | mineral | Ca: 39.8406%; P: 18.5259%; O: 41.4343%; H: 0.199203% |
| Native iron | Fe | mineral | Fe: 100% |
| Native nickel | Ni | mineral | Ni: 100% |
| Native copper | Cu | mineral | Cu: 100% |
| Graphite | C | mineral | C: 100% |
| Native sulfur | S | mineral | S: 100% |
| Water ice | H2O | ice | H: 11.1111%; O: 88.8889% |
| Ammonia ice | NH3 | ice | N: 82.3529%; H: 17.6471% |
| Carbon dioxide | CO2 | gas | C: 27.2727%; O: 72.7273% |
| Nitrogen gas | N2 | gas | N: 100% |
| Hydrogen gas | H2 | gas | H: 100% |
| Helium gas | He | gas | He: 100% |

## Mercury

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| mercury | Native iron | 214,571,499,999,999,999,999,350 | 65.0000% |
| mercury | Native nickel | 16,505,499,999,999,999,999,950 | 5.00000% |
| mercury | Forsterite (Mg olivine endmember) | 49,516,499,999,999,999,999,850 | 15.0000% |
| mercury | Enstatite (Mg pyroxene endmember) | 49,516,499,999,999,999,999,850 | 15.0000% |
| mercury-atmosphere | Helium gas | 135 | 4.08955e-20% |
| mercury-atmosphere | Hydrogen gas | 35 | 1.06025e-20% |
| mercury-atmosphere | oxygen gas | 566 | 1.71458e-19% |
| mercury-atmosphere | sodium vapor | 185 | 5.60419e-20% |
| mercury-atmosphere | magnesium vapor | 79 | 2.39314e-20% |

## Jupiter

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| jupiter-interior | Water ice | 94,906,500,000,000,000,000,000,000 | 5.00000% |
| jupiter-interior | Forsterite (Mg olivine endmember) | 56,943,900,000,000,000,000,000,000 | 3.00000% |
| jupiter-interior | Native iron | 37,962,600,000,000,000,000,000,000 | 2.00000% |
| jupiter-atmosphere | Hydrogen gas | 1,359,327,159,629,613,220,504,186,788 | 71.6140% |
| jupiter-atmosphere | Helium gas | 308,800,379,247,707,234,947,499,003 | 16.2687% |
| jupiter-atmosphere | methane | 36,329,456,382,083,204,111,470,470 | 1.91396% |
| jupiter-atmosphere | ammonia gas | 3,860,004,740,596,340,436,843,739 | 0.203358% |

## Uranus

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| uranus-interior | Water ice | 47,963,077,500,000,000,000,000,000 | 55.2500% |
| uranus-interior | Ammonia ice | 7,378,935,000,000,000,000,000,000 | 8.50000% |
| uranus-interior | Forsterite (Mg olivine endmember) | 11,068,402,500,000,000,000,000,000 | 12.7500% |
| uranus-interior | Native iron | 7,378,935,000,000,000,000,000,000 | 8.50000% |
| uranus-atmosphere | Hydrogen gas | 8,225,243,150,684,931,506,849,315 | 9.47489% |
| uranus-atmosphere | Helium gas | 2,972,979,452,054,794,520,547,945 | 3.42466% |
| uranus-atmosphere | methane | 1,823,427,397,260,273,972,602,740 | 2.10046% |

## Neptune

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| neptune-interior | Water ice | 56,580,972,500,000,000,000,000,000 | 55.2500% |
| neptune-interior | Ammonia ice | 8,704,765,000,000,000,000,000,000 | 8.50000% |
| neptune-interior | Forsterite (Mg olivine endmember) | 13,057,147,500,000,000,000,000,000 | 12.7500% |
| neptune-interior | Native iron | 8,704,765,000,000,000,000,000,000 | 8.50000% |
| neptune-atmosphere | Hydrogen gas | 9,453,138,461,538,461,538,461,538 | 9.23077% |
| neptune-atmosphere | Helium gas | 4,490,240,769,230,769,230,769,230 | 4.38462% |
| neptune-atmosphere | methane | 1,417,970,769,230,769,230,769,232 | 1.38462% |

## Moon

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| moon-pole | Water ice | 50,000,000,000 | 6.80643e-11% |
| moon-pole | Anorthite | 1,267,184,999,999,137,500,000 | 1.72500% |
| moon-pole | Enstatite (Mg pyroxene endmember) | 13,331,520,799,990,926,000,000 | 18.1480% |
| moon-pole | Forsterite (Mg olivine endmember) | 20,767,876,599,985,864,500,000 | 28.2710% |
| moon-pole | Ilmenite | 739,007,599,999,497,000,000 | 1.00600% |
| moon-pole | Native iron | 530,748,499,999,638,750,000 | 0.722500% |
| moon-pole | Native nickel | 62,440,999,999,957,500,000 | 0.0850000% |
| moon-pole | Native sulfur | 31,220,499,999,978,750,000 | 0.0425000% |
| moon-equator | Anorthite | 1,267,184,999,999,137,500,000 | 1.72500% |
| moon-equator | Enstatite (Mg pyroxene endmember) | 13,331,520,799,990,926,000,000 | 18.1480% |
| moon-equator | Forsterite (Mg olivine endmember) | 20,767,876,599,985,864,500,000 | 28.2710% |
| moon-equator | Ilmenite | 739,007,599,999,497,000,000 | 1.00600% |
| moon-equator | Native iron | 530,748,499,999,638,750,000 | 0.722500% |
| moon-equator | Native nickel | 62,440,999,999,957,500,000 | 0.0850000% |
| moon-equator | Native sulfur | 31,220,499,999,978,750,000 | 0.0425000% |

## Bennu

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| bennu | Serpentine (Mg endmember) | 43,974,000,000 | 60.0000% |
| bennu | Magnetite | 10,993,500,000 | 15.0000% |
| bennu | Troilite | 7,329,000,000 | 10.0000% |
| bennu | Graphite | 3,664,500,000 | 5.00000% |
| bennu | Albite | 3,664,500,000 | 5.00000% |
| bennu | Hydroxylapatite | 732,900,000 | 1.00000% |
| bennu | Forsterite (Mg olivine endmember) | 2,858,310,000 | 3.90000% |
| bennu | Native copper | 73,290,000 | 0.100000% |

## Ryugu

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| ryugu | Serpentine (Mg endmember) | 269,400,000,000 | 60.0000% |
| ryugu | Magnetite | 67,350,000,000 | 15.0000% |
| ryugu | Troilite | 44,900,000,000 | 10.0000% |
| ryugu | Graphite | 22,450,000,000 | 5.00000% |
| ryugu | Albite | 22,450,000,000 | 5.00000% |
| ryugu | Hydroxylapatite | 4,490,000,000 | 1.00000% |
| ryugu | Forsterite (Mg olivine endmember) | 17,511,000,000 | 3.90000% |
| ryugu | Native copper | 449,000,000 | 0.100000% |

## Eros

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| eros | Forsterite (Mg olivine endmember) | 1,471,140,000,000,000 | 22.0000% |
| eros | Fayalite (Fe olivine endmember) | 1,203,660,000,000,000 | 18.0000% |
| eros | Enstatite (Mg pyroxene endmember) | 1,337,400,000,000,000 | 20.0000% |
| eros | Ferrosilite (Fe pyroxene endmember) | 668,700,000,000,000 | 10.0000% |
| eros | Anorthite | 668,700,000,000,000 | 10.0000% |
| eros | Native iron | 795,753,000,000,000 | 11.9000% |
| eros | Troilite | 334,350,000,000,000 | 5.00000% |
| eros | Native nickel | 66,870,000,000,000 | 1.00000% |
| eros | Quartz | 133,740,000,000,000 | 2.00000% |
| eros | Native copper | 6,687,000,000,000 | 0.100000% |

## Mars

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| mars | Water ice | 1,000,000,000,000,000,000 | 0.000155838% |
| mars | Forsterite (Mg olivine endmember) | 160,422,243,750,000,000,000,000 | 25.0000% |
| mars | Fayalite (Fe olivine endmember) | 128,337,795,000,000,000,000,000 | 20.0000% |
| mars | Enstatite (Mg pyroxene endmember) | 128,337,795,000,000,000,000,000 | 20.0000% |
| mars | Ferrosilite (Fe pyroxene endmember) | 64,168,897,500,000,000,000,000 | 9.99998% |
| mars | Anorthite | 32,084,448,750,000,000,000,000 | 4.99999% |
| mars | Hematite | 64,168,897,500,000,000,000 | 0.00999998% |
| mars | Native iron | 96,253,346,250,000,000,000,000 | 15.0000% |
| mars | Troilite | 25,667,559,000,000,000,000,000 | 3.99999% |
| mars | Native nickel | 6,352,720,852,500,000,000,000 | 0.989998% |
| mars-atmosphere | Carbon dioxide | 24,171,477,048,484,960 | 0.00000376685% |
| mars-atmosphere | Nitrogen gas | 435,700,717,407,742 | 6.78989e-8% |
| mars-atmosphere | argon gas | 368,847,168,175,866 | 5.74806e-8% |
| mars-atmosphere | oxygen gas | 23,975,065,931,432 | 3.73624e-9% |

## Phobos

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| phobos | Forsterite (Mg olivine endmember) | 2,332,000,000,000,000 | 22.0000% |
| phobos | Fayalite (Fe olivine endmember) | 1,908,000,000,000,000 | 18.0000% |
| phobos | Enstatite (Mg pyroxene endmember) | 2,120,000,000,000,000 | 20.0000% |
| phobos | Ferrosilite (Fe pyroxene endmember) | 1,060,000,000,000,000 | 10.0000% |
| phobos | Anorthite | 1,060,000,000,000,000 | 10.0000% |
| phobos | Native iron | 1,261,400,000,000,000 | 11.9000% |
| phobos | Troilite | 530,000,000,000,000 | 5.00000% |
| phobos | Native nickel | 106,000,000,000,000 | 1.00000% |
| phobos | Quartz | 212,000,000,000,000 | 2.00000% |
| phobos | Native copper | 10,600,000,000,000 | 0.100000% |

## Ceres

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| ceres | Water ice | 234,500,000,000,000,000,000 | 25.0000% |
| ceres | Serpentine (Mg endmember) | 328,300,000,000,000,000,000 | 35.0000% |
| ceres | Magnetite | 140,700,000,000,000,000,000 | 15.0000% |
| ceres | Anorthite | 93,800,000,000,000,000,000 | 10.0000% |
| ceres | Troilite | 46,900,000,000,000,000,000 | 5.00000% |
| ceres | Graphite | 28,140,000,000,000,000,000 | 3.00000% |
| ceres | Ammonia ice | 18,760,000,000,000,000,000 | 2.00000% |
| ceres | Hydroxylapatite | 9,380,000,000,000,000,000 | 1.00000% |
| ceres | Albite | 36,582,000,000,000,000,000 | 3.90000% |
| ceres | Native copper | 938,000,000,000,000,000 | 0.100000% |

## Vesta

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| vesta | Forsterite (Mg olivine endmember) | 56,980,000,000,000,000,000 | 22.0000% |
| vesta | Fayalite (Fe olivine endmember) | 46,620,000,000,000,000,000 | 18.0000% |
| vesta | Enstatite (Mg pyroxene endmember) | 51,800,000,000,000,000,000 | 20.0000% |
| vesta | Ferrosilite (Fe pyroxene endmember) | 25,900,000,000,000,000,000 | 10.0000% |
| vesta | Anorthite | 25,900,000,000,000,000,000 | 10.0000% |
| vesta | Native iron | 30,821,000,000,000,000,000 | 11.9000% |
| vesta | Troilite | 12,950,000,000,000,000,000 | 5.00000% |
| vesta | Native nickel | 2,590,000,000,000,000,000 | 1.00000% |
| vesta | Quartz | 5,180,000,000,000,000,000 | 2.00000% |
| vesta | Native copper | 259,000,000,000,000,000 | 0.100000% |

## Psyche

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| psyche | Native iron | 13,200,000,000,000,000,000 | 55.0000% |
| psyche | Native nickel | 2,400,000,000,000,000,000 | 10.0000% |
| psyche | Enstatite (Mg pyroxene endmember) | 4,800,000,000,000,000,000 | 20.0000% |
| psyche | Forsterite (Mg olivine endmember) | 2,400,000,000,000,000,000 | 10.0000% |
| psyche | Troilite | 1,176,000,000,000,000,000 | 4.90000% |
| psyche | Native copper | 24,000,000,000,000,000 | 0.100000% |

## Venus

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| venus | Forsterite (Mg olivine endmember) | 1,460,046,000,000,000,000,000,000 | 29.9970% |
| venus | Enstatite (Mg pyroxene endmember) | 1,460,046,000,000,000,000,000,000 | 29.9970% |
| venus | Anorthite | 486,682,000,000,000,000,000,000 | 9.99901% |
| venus | Native iron | 1,314,041,400,000,000,000,000,000 | 26.9973% |
| venus | Native nickel | 97,336,400,000,000,000,000,000 | 1.99980% |
| venus | Troilite | 48,668,200,000,000,000,000,000 | 0.999901% |
| venus-atmosphere | Carbon dioxide | 469,171,270,718,232,044,198 | 0.00963925% |
| venus-atmosphere | Nitrogen gas | 10,828,729,281,767,955,802 | 0.000222479% |

## Saturn

| Location | Material form | Initial mass (kg) | Fraction of body |
|---|---|---|---|
| saturn-interior | Hydrogen gas | 105,139,200,000,000,000,000,000,000 | 18.5000% |
| saturn-interior | Helium gas | 34,099,200,000,000,000,000,000,000 | 6.00000% |
| saturn-interior | Water ice | 1,420,800,000,000,000,000,000,000 | 0.250000% |
| saturn-interior | Forsterite (Mg olivine endmember) | 1,420,800,000,000,000,000,000,000 | 0.250000% |
| saturn-atmosphere | Hydrogen gas | 385,779,248,120,300,751,879,699,248 | 67.8806% |
| saturn-atmosphere | Helium gas | 26,039,097,744,360,902,255,639,097 | 4.58177% |
| saturn-atmosphere | methane | 14,421,654,135,338,345,864,661,655 | 2.53759% |

## Planetary atmospheres

All eight planets have finite gas accounts. See [atmospheric inventories](atmospheres.md) for composition, mass provenance and scoop assumptions. For bodies listed above, atmospheric mass is already included in the total, not added again.
