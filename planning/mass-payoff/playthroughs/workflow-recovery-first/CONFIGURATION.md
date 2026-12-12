# Expanded workflow configuration

39 Targets (13 route-owned), plus 29 standing purchasing/filling policies. A preset submission is not a count of the decisions needed to author it.

## Dependency graph

```mermaid
flowchart LR
  target_64["Fab expansion · build 64 · Once · mars"]
  target_61["Fab expansion · build 32 · Once · mars"]
  target_58["Fab expansion · build 16 · Once · mars"]
  target_55["Fab expansion · build 8 · Once · mars"]
  target_52["Fab expansion · build 4 · Once · mars"]
  target_32["Permanent human support · Maintain · mars"]
  target_2["Mars · recover damaged equipment · Reduce · mars"]
  target_1["Mars industrial growth · Grow · mars"]
  target_28["Planet B · seed established · Gate · mars"]
  target_31["Planet B · industrial threshold · Gate · mars"]
  target_33["Planet B · permanent support ready · Gate · mars"]
  target_49["Fab expansion · workforce ready · Gate · mars"]
  target_50["Fab expansion · save inputs for 4 · Reserve · mars"]
  target_53["Fab expansion · save inputs for 8 · Reserve · mars"]
  target_56["Fab expansion · save inputs for 16 · Reserve · mars"]
  target_59["Fab expansion · save electronics for 32 · Reserve · mars"]
  target_62["Fab expansion · save electronics for 64 · Reserve · mars"]
  target_120163["Fab expansion · save construction inputs for 32 · Reserve · mars"]
  target_120165["Fab expansion · save construction inputs for 64 · Reserve · mars"]
  target_10["Repair worn Starhaulers · Reduce · earth"]
  target_9["Earth shipping industry · Grow · earth"]
  target_40["Planet B · orbital hardware · Once · earth"]
  target_35["Human preparation · Maintain · leo"]
  target_37["Planet B · orbital assembly · Maintain · leo"]
  target_41["Planet B · orbital stock ready · Gate · leo"]
  target_42["Planet B · departure window · Gate · leo"]
  target_29["Mars seed stock · Maintain · earth → leo"]
  target_30["Mars seed stock · Maintain · leo → mars"]
  target_13["Orbital revenue · Maintain · earth → leo"]
  target_15["LEO freight and propellant · Grow · earth → leo"]
  target_17["ship delivery · Grow · earth → leo"]
  target_19["Mars freight · Grow · leo → mars"]
  target_21["Mars return · Grow · mars → leo"]
  target_23["Planet B · seed carriers · Once · earth → leo"]
  target_25["Planet B · first seed to LEO · Once · earth → leo"]
  target_27["Planet B · first seed to Mars · Once · leo → mars"]
  target_39["Planet B · stage orbital habitat and provisions · Once · earth → leo"]
  target_45["Planet B · passengers to LEO · Once · earth → leo"]
  target_48["Planet B · passengers to Mars · Once · leo → mars"]
  target_120165 --> target_64
  target_120163 --> target_61
  target_56 --> target_58
  target_53 --> target_55
  target_50 --> target_52
  target_31 --> target_32
  target_31 --> target_33
  target_49 --> target_50
  target_52 --> target_53
  target_55 --> target_56
  target_58 --> target_59
  target_61 --> target_62
  target_59 --> target_120163
  target_62 --> target_120165
  target_33 --> target_40
  target_31 --> target_35
  target_33 --> target_37
  target_39 --> target_41
  target_41 --> target_42
  target_27 --> target_29
  target_27 --> target_30
  target_28 --> target_17
  target_28 --> target_19
  target_28 --> target_21
  target_25 --> target_27
  target_33 --> target_39
  target_42 --> target_45
  target_45 --> target_48
```

## Target definitions

### Fab expansion · build 64

- Owner: mars
- Mode: `{"kind":"Once","scale":1}`
- State: waiting / disabled
- Depends on: Fab expansion · save construction inputs for 64

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| chip-fab | 64 |

### Fab expansion · build 32

- Owner: mars
- Mode: `{"kind":"Once","scale":1}`
- State: waiting / disabled
- Depends on: Fab expansion · save construction inputs for 32

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| chip-fab | 32 |

### Fab expansion · build 16

- Owner: mars
- Mode: `{"kind":"Once","scale":1}`
- State: completed
- Depends on: Fab expansion · save inputs for 16

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| chip-fab | 16 |

### Fab expansion · build 8

- Owner: mars
- Mode: `{"kind":"Once","scale":1}`
- State: completed
- Depends on: Fab expansion · save inputs for 8

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| chip-fab | 8 |

### Fab expansion · build 4

- Owner: mars
- Mode: `{"kind":"Once","scale":1}`
- State: completed
- Depends on: Fab expansion · save inputs for 4

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| chip-fab | 4 |

### Permanent human support

- Owner: mars
- Mode: `{"kind":"Maintain","scale":1000000}`
- State: waiting / disabled
- Depends on: Planet B · industrial threshold

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| biomatter | 0.000621 |
| online-minimal-habitat | 0.021064 |
| information-hub | 0.0101 |
| civil-services-complex | 0.001 |
| online-repair-bot | 0.003396 |
| recover-water-unit | 0.002835 |
| nutrient-recovery-unit | 0.000035 |
| refinery | 0.011299 |
| food-bioreactor | 0.000621 |
| electrolyze-water-unit | 0.000097 |
| melt-water-unit | 0.001006 |
| chip-fab | 0.000098 |
| factory | 0.0006 |
| make-polymer-unit | 0.000004 |
| make-steel-unit | 0.000003 |
| electrolyze-co2-unit | 0.000041 |
| chemical-plant | 0.000019 |
| separator | 0.000033 |
| robot | 0.000001 |
| online-service-robot | 0.010001 |
| online-solar-array | 3244.096807 |
| online-radiator | 419.030009 |
| gas-vessel | 3.936732 |
| food | 5.580006831 |
| oxygen-gas | 6.9471085045950005 |
| liquid-water | 34.56494151 |
| electronics | 0.8039268 |
| medical-supplies | 0.18004 |
| textiles | 0.18004 |
| precision-parts | 0.18004 |
| polymer | 0.6022159 |
| steel | 1.8335187999999998 |
| native-copper | 0.42853430000000003 |
| co2 | 10.67319 |
| nitrogen-gas | 0.27915 |
| red-phosphorus | 0.06149235 |
| native-sulfur | 0.005583 |
| water | 16.0922 |
| silicon-solid | 0.3132828 |
| aluminum-metal | 0.1566414 |
| graphite | 0.39332624999999993 |
| hydrogen-gas | 0.0480009 |
| native-iron | 0.1881649 |
| copper-bearing-basalt | 880.997 |
| hydroxylapatite | 0.24 |
| fayalite | 2.57 |
| alumina | 0.299778 |
| phosphate-bearing-basalt | 26.128 |
| anorthite | 0.91 |

### Mars · recover damaged equipment

- Owner: mars
- Mode: `{"kind":"Reduce","scale":1}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| broken-battery | 0 |
| broken-excavator | 0 |
| broken-solar-array | 0 |
| broken-radiator | 0 |
| broken-exploration-probe | 0 |
| broken-internet-satellite | 0 |
| broken-ai-compute | 0 |
| broken-scientific-compute | 0 |
| broken-flight-computer | 0 |
| broken-starhauler-lox-tank | 0 |
| broken-starhauler-methane-tank | 0 |
| broken-starhauler-engine-cluster | 0 |
| broken-starhauler-airframe | 0 |
| broken-starbarge | 0 |
| broken-booster-lox-tank | 0 |
| broken-booster-methane-tank | 0 |
| broken-booster-engine-cluster | 0 |
| broken-booster-airframe | 0 |
| broken-booster | 0 |
| broken-cinderburn-lox-tank | 0 |
| broken-cinderburn-metal-hopper | 0 |
| broken-cinderburn-thruster | 0 |
| broken-cinderburn-guidance | 0 |
| broken-cinderburn | 0 |
| broken-frostfire-lox-tank | 0 |
| broken-frostfire-hydrogen-tank | 0 |
| broken-frostfire-engine | 0 |
| broken-frostfire-airframe | 0 |
| broken-frostfire | 0 |
| broken-sol-invictus-lox-tank | 0 |
| broken-sol-invictus-electric-drive | 0 |
| broken-sol-invictus-airframe | 0 |
| broken-sol-invictus | 0 |
| broken-scoop-diver | 0 |
| broken-minimal-habitat | 0 |
| broken-standard-habitat | 0 |
| broken-palace-habitat | 0 |
| broken-robot | 0 |
| broken-service-robot | 0 |
| broken-gas-vessel | 0 |
| broken-cryo-vessel | 0 |
| broken-industrial-vessel | 0 |
| broken-reservoir | 0 |
| broken-passenger-cabin | 0 |
| broken-refurbishment-bay | 0 |
| broken-ai-satellite | 0 |
| broken-question-satellite | 0 |
| broken-online-service-robot | 0 |
| broken-online-excavator | 0 |
| broken-online-solar-array | 0 |
| broken-online-radiator | 0 |
| broken-online-exploration-probe | 0 |
| broken-online-flight-computer | 0 |
| broken-online-cinderburn-metal-hopper | 0 |
| broken-online-cinderburn-thruster | 0 |
| broken-online-scoop-diver | 0 |
| broken-online-minimal-habitat | 0 |
| broken-online-standard-habitat | 0 |
| broken-online-palace-habitat | 0 |
| broken-online-passenger-cabin | 0 |
| broken-online-repair-bot | 0 |

### Mars industrial growth

- Owner: mars
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: None; parallel root
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"robot":2000000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| robot | 100 |
| online-solar-array | 240000 |
| online-radiator | 32000 |
| online-repair-bot | 4 |
| factory | 8 |
| robot-repair-factory | 1 |
| refinery | 1 |
| separator | 0.5 |
| chemical-plant | 1.5 |
| electrolyze-water-unit | 1 |
| make-methane-unit | 0.5 |
| liquefy-oxygen-unit | 0.8 |
| cryo-vessel | 20 |
| electrolyze-co2-unit | 2 |
| make-steel-unit | 0.5 |
| make-polymer-unit | 0.25 |
| gas-vessel | 300 |
| chip-fab | 0.1 |
| nutrient-recovery-unit | 0.1 |
| steel | 60000 |
| electronics | 30000 |
| polymer | 10000 |
| aluminum-metal | 25000 |
| native-copper | 5000 |
| native-iron | 30000 |
| graphite | 10000 |
| silicon-solid | 15000 |
| alumina | 50000 |
| hydroxylapatite | 1000 |
| red-phosphorus | 1000 |
| battery | 12000 |
| power-electronics | 6000 |
| precision-parts | 100 |
| solar-array | 60000 |
| radiator | 10000 |
| repair-bot | 4 |
| co2 | 1000 |
| hydrogen-gas | 80 |
| oxygen-gas | 1000 |
| methane | 131000 |
| liquid-oxygen | 470000 |

### Planet B · seed established

- Owner: mars
- Mode: `{"kind":"Gate","scale":1}`
- State: completed
- Depends on: None; parallel root
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"robot":1000,"factory":1}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Planet B · industrial threshold

- Owner: mars
- Mode: `{"kind":"Gate","scale":1}`
- State: enabled
- Depends on: None; parallel root
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"robot":100000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Planet B · permanent support ready

- Owner: mars
- Mode: `{"kind":"Gate","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · industrial threshold
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"biomatter":621,"online-minimal-habitat":21064,"information-hub":10100,"civil-services-complex":1000,"online-repair-bot":3396,"recover-water-unit":2835,"nutrient-recovery-unit":35,"refinery":11299,"food-bioreactor":621,"electrolyze-water-unit":97,"melt-water-unit":1006,"chip-fab":98,"factory":600,"make-polymer-unit":4,"make-steel-unit":3,"electrolyze-co2-unit":41,"chemical-plant":19,"separator":33,"robot":1,"online-service-robot":10001,"online-solar-array":3244096807,"online-radiator":419030009,"gas-vessel":3936732,"food":5580006.831,"oxygen-gas":6947108.504595,"liquid-water":34564941.51,"electronics":803926.8,"medical-supplies":180040,"textiles":180040,"precision-parts":180040,"polymer":602215.9,"steel":1833518.7999999998,"native-copper":428534.30000000005,"co2":10673190,"nitrogen-gas":279150,"red-phosphorus":61492.35,"native-sulfur":5583,"water":16092199.999999998,"silicon-solid":313282.8,"aluminum-metal":156641.4,"graphite":393326.24999999994,"hydrogen-gas":48000.9,"native-iron":188164.9,"copper-bearing-basalt":880997000,"hydroxylapatite":240000,"fayalite":2570000,"alumina":299778,"phosphate-bearing-basalt":26128000,"anorthite":910000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Fab expansion · workforce ready

- Owner: mars
- Mode: `{"kind":"Gate","scale":1}`
- State: completed
- Depends on: None; parallel root
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"robot":10000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Fab expansion · save inputs for 4

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: completed
- Depends on: Fab expansion · workforce ready
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"steel":2080000,"electronics":1020000,"polymer":200000,"aluminum-metal":800000,"native-copper":20000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| steel | 2080000 |
| electronics | 1020000 |
| polymer | 200000 |
| aluminum-metal | 800000 |
| native-copper | 20000 |

### Fab expansion · save inputs for 8

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: completed
- Depends on: Fab expansion · build 4
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"steel":4160000,"electronics":2040000,"polymer":400000,"aluminum-metal":1600000,"native-copper":40000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| steel | 4160000 |
| electronics | 2040000 |
| polymer | 400000 |
| aluminum-metal | 1600000 |
| native-copper | 40000 |

### Fab expansion · save inputs for 16

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: completed
- Depends on: Fab expansion · build 8
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"steel":8320000,"electronics":4080000,"polymer":800000,"aluminum-metal":3200000,"native-copper":80000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| steel | 8320000 |
| electronics | 4080000 |
| polymer | 800000 |
| aluminum-metal | 3200000 |
| native-copper | 80000 |

### Fab expansion · save electronics for 32

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: completed
- Depends on: Fab expansion · build 16
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"electronics":8160000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| electronics | 8160000 |

### Fab expansion · save electronics for 64

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: waiting / disabled
- Depends on: Fab expansion · build 32
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"electronics":16320000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| electronics | 16320000 |

### Fab expansion · save construction inputs for 32

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: enabled
- Depends on: Fab expansion · save electronics for 32
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"steel":16640000,"electronics":8160000,"polymer":1600000,"aluminum-metal":6400000,"native-copper":160000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| steel | 16640000 |
| electronics | 8160000 |
| polymer | 1600000 |
| aluminum-metal | 6400000 |
| native-copper | 160000 |

### Fab expansion · save construction inputs for 64

- Owner: mars
- Mode: `{"kind":"Reserve","scale":1,"releaseAt":3155760000}`
- State: waiting / disabled
- Depends on: Fab expansion · save electronics for 64
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"steel":33280000,"electronics":16320000,"polymer":3200000,"aluminum-metal":12800000,"native-copper":320000}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| steel | 33280000 |
| electronics | 16320000 |
| polymer | 3200000 |
| aluminum-metal | 12800000 |
| native-copper | 320000 |

### Repair worn Starhaulers

- Owner: earth
- Mode: `{"kind":"Reduce","scale":1}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| worn-starbarge | 0 |

### Earth shipping industry

- Owner: earth
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| robot | 400 |
| factory | 32 |
| launch-pad | 8 |
| refurbishment-bay | 12 |
| repair-unit | 24 |
| online-solar-array | 400000 |
| online-radiator | 200000 |
| online-repair-bot | 4 |
| cinderburn-lox-tank | 1000 |
| cryo-vessel | 100 |
| starbarge | 32 |
| booster | 8 |
| ai-satellite | 32 |
| ai-compute | 32000 |
| starhauler-lox-tank | 32 |
| starhauler-methane-tank | 32 |
| starhauler-engine-cluster | 32 |
| starhauler-airframe | 32 |
| booster-lox-tank | 8 |
| booster-methane-tank | 8 |
| booster-engine-cluster | 8 |
| booster-airframe | 8 |
| flight-computer | 400 |
| solar-array | 200000 |
| radiator | 100000 |
| repair-bot | 4 |
| steel | 4000000 |
| electronics | 1000000 |
| polymer | 500000 |
| aluminum-metal | 1000000 |
| native-copper | 250000 |
| silicon-solid | 500000 |
| native-iron | 100000 |
| graphite | 100000 |
| battery | 50000 |
| power-electronics | 30000 |
| precision-parts | 10000 |

### Planet B · orbital hardware

- Owner: earth
- Mode: `{"kind":"Once","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · permanent support ready

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| information-hub | 10100 |
| online-repair-bot | 1505 |
| recover-water-unit | 2835 |
| nutrient-recovery-unit | 35 |
| food-bioreactor | 621 |
| online-service-robot | 10001 |
| online-solar-array | 194294353 |
| online-radiator | 116576612 |
| medical-supplies | 620040 |
| textiles | 620040 |
| precision-parts | 620040 |
| native-sulfur | 1240.001242 |

### Human preparation

- Owner: leo
- Mode: `{"kind":"Maintain","scale":1000000}`
- State: waiting / disabled
- Depends on: Planet B · industrial threshold

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| biomatter | 0.000621 |
| online-minimal-habitat | 0.021064 |
| information-hub | 0.0101 |
| civil-services-complex | 0.001 |
| online-repair-bot | 0.001505 |
| recover-water-unit | 0.002835 |
| nutrient-recovery-unit | 0.000035 |
| refinery | 0.000151 |
| food-bioreactor | 0.000621 |
| electrolyze-water-unit | 0.000097 |
| robot | 0.000001 |
| online-service-robot | 0.010001 |
| online-solar-array | 194.294353 |
| online-radiator | 116.576612 |
| gas-vessel | 12.657922 |
| food | 19.220020492999996 |
| oxygen-gas | 23.928925513785 |
| liquid-water | 118.88261753 |
| electronics | 1.522266 |
| medical-supplies | 0.62004 |
| textiles | 0.62004 |
| precision-parts | 0.62004 |
| polymer | 0.761133 |
| steel | 3.016698 |
| native-copper | 0.451113 |
| co2 | 31.71795 |
| nitrogen-gas | 0.96115 |
| red-phosphorus | 0.076892 |
| water | 26.1405 |
| native-sulfur | 0.001240001242 |

### Planet B · orbital assembly

- Owner: leo
- Mode: `{"kind":"Maintain","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · permanent support ready

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| biomatter | 621 |
| online-minimal-habitat | 21064 |
| information-hub | 10100 |
| civil-services-complex | 1000 |
| online-repair-bot | 1505 |
| recover-water-unit | 2835 |
| nutrient-recovery-unit | 35 |
| refinery | 151 |
| food-bioreactor | 621 |
| electrolyze-water-unit | 97 |
| robot | 10000 |
| online-service-robot | 10001 |
| online-solar-array | 194294353 |
| online-radiator | 116576612 |
| gas-vessel | 36657922 |
| food | 267220020.493 |
| oxygen-gas | 332688925.513785 |
| liquid-water | 1118882617.53 |
| electronics | 1522266 |
| medical-supplies | 620040 |
| textiles | 620040 |
| precision-parts | 620040 |
| polymer | 761133 |
| steel | 3016698 |
| native-copper | 451113 |
| co2 | 31717950 |
| nitrogen-gas | 961150 |
| red-phosphorus | 76892 |
| water | 26140500 |
| native-sulfur | 1240.001242 |
| factory | 100 |
| repair-unit | 100 |

### Planet B · orbital stock ready

- Owner: leo
- Mode: `{"kind":"Gate","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · stage orbital habitat and provisions
- Completion condition: `{"kind":"Inventory","location":"leo","amounts":{"biomatter":621,"online-minimal-habitat":21064,"information-hub":10100,"civil-services-complex":1000,"online-repair-bot":1505,"recover-water-unit":2835,"nutrient-recovery-unit":35,"refinery":151,"food-bioreactor":621,"electrolyze-water-unit":97,"robot":10000,"online-service-robot":10001,"online-solar-array":194294353,"online-radiator":116576612,"gas-vessel":36657922,"food":267220020.493,"oxygen-gas":332688925.513785,"liquid-water":1118882617.53,"electronics":1522266,"medical-supplies":620040,"textiles":620040,"precision-parts":620040,"polymer":761133,"steel":3016698,"native-copper":451113,"co2":31717950,"nitrogen-gas":961150,"red-phosphorus":76892,"water":26140500,"native-sulfur":1240.001242,"factory":100,"repair-unit":100}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Planet B · departure window

- Owner: leo
- Mode: `{"kind":"Gate","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · orbital stock ready
- Completion condition: `{"kind":"Window","period":67392000,"offset":0,"before":1728000,"after":1728000,"notBefore":0}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Mars seed stock

- Owner: earth → leo
- Mode: `{"kind":"Maintain","scale":1}`
- State: completed
- Depends on: Planet B · first seed to Mars
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"robot":1000,"factory":1}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| starbarge | 32 |
| liquid-oxygen | 15040000 |
| methane | 4192000 |
| robot | 1000 |
| solar-array | 250000 |
| radiator | 100000 |
| factory | 1 |
| repair-bot | 1 |
| steel | 600000 |
| electronics | 1000000 |
| polymer | 1000000 |
| native-copper | 250000 |
| aluminum-metal | 250000 |
| battery | 20000 |
| power-electronics | 10000 |
| graphite | 5000 |
| gas-vessel | 4000 |
| separator | 1 |
| chemical-plant | 1 |
| electrolyze-water-unit | 1 |
| make-methane-unit | 1 |
| liquefy-oxygen-unit | 1 |
| cryo-vessel | 12 |
| precision-parts | 1000 |

### Mars seed stock

- Owner: leo → mars
- Mode: `{"kind":"Maintain","scale":1}`
- State: completed
- Depends on: Planet B · first seed to Mars
- Completion condition: `{"kind":"Inventory","location":"mars","amounts":{"robot":1000,"factory":1}}`

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| robot | 1000 |
| solar-array | 250000 |
| radiator | 100000 |
| factory | 1 |
| repair-bot | 1 |
| steel | 600000 |
| electronics | 1000000 |
| polymer | 1000000 |
| native-copper | 250000 |
| aluminum-metal | 250000 |
| battery | 20000 |
| power-electronics | 10000 |
| graphite | 5000 |
| gas-vessel | 4000 |
| separator | 1 |
| chemical-plant | 1 |
| electrolyze-water-unit | 1 |
| make-methane-unit | 1 |
| liquefy-oxygen-unit | 1 |
| cryo-vessel | 12 |
| precision-parts | 1000 |

### Orbital revenue

- Owner: earth → leo
- Mode: `{"kind":"Maintain","scale":1}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| ai-satellite | 10000 |

### LEO freight and propellant

- Owner: earth → leo
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| electronics | 28571.428571428572 |
| polymer | 14285.714285714286 |
| native-copper | 14285.714285714286 |
| aluminum-metal | 42857.142857142855 |
| liquid-oxygen | 470000 |
| methane | 131000 |

### ship delivery

- Owner: earth → leo
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: Planet B · seed established

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| starbarge | 1 |

### Mars freight

- Owner: leo → mars
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: Planet B · seed established

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| electronics | 4 |
| polymer | 2 |
| native-copper | 2 |
| aluminum-metal | 6 |

### Mars return

- Owner: mars → leo
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: Planet B · seed established

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|

### Planet B · seed carriers

- Owner: earth → leo
- Mode: `{"kind":"Once","scale":1}`
- State: completed
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| starbarge | 4 |

### Planet B · first seed to LEO

- Owner: earth → leo
- Mode: `{"kind":"Once","scale":1}`
- State: completed
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| robot | 10 |
| factory | 1 |
| solar-array | 6000 |
| radiator | 3000 |
| repair-bot | 1 |
| steel | 35000 |
| electronics | 15000 |
| polymer | 15000 |
| native-copper | 3000 |
| aluminum-metal | 15000 |
| battery | 2400 |
| power-electronics | 1200 |
| graphite | 5000 |
| gas-vessel | 100 |

### Planet B · first seed to Mars

- Owner: leo → mars
- Mode: `{"kind":"Once","scale":1}`
- State: completed
- Depends on: Planet B · first seed to LEO

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| robot | 10 |
| factory | 1 |
| solar-array | 6000 |
| radiator | 3000 |
| repair-bot | 1 |
| steel | 35000 |
| electronics | 15000 |
| polymer | 15000 |
| native-copper | 3000 |
| aluminum-metal | 15000 |
| battery | 2400 |
| power-electronics | 1200 |
| graphite | 5000 |
| gas-vessel | 100 |

### Planet B · stage orbital habitat and provisions

- Owner: earth → leo
- Mode: `{"kind":"Once","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · permanent support ready

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| biomatter | 621 |
| steel | 1623189418 |
| electronics | 478905446 |
| polymer | 261401133 |
| nitrogen-gas | 190537150 |
| oxygen-gas | 385348925.513785 |
| aluminum-metal | 831920000 |
| native-copper | 17194293 |
| information-hub | 10100 |
| online-repair-bot | 1505 |
| recover-water-unit | 2835 |
| nutrient-recovery-unit | 35 |
| refinery | 151 |
| food-bioreactor | 621 |
| electrolyze-water-unit | 97 |
| robot | 10000 |
| online-service-robot | 10001 |
| online-solar-array | 194294353 |
| online-radiator | 116576612 |
| gas-vessel | 36657922 |
| food | 267220020.493 |
| liquid-water | 1118882617.53 |
| medical-supplies | 620040 |
| textiles | 620040 |
| precision-parts | 620040 |
| co2 | 31717950 |
| red-phosphorus | 76892 |
| water | 26140500 |
| native-sulfur | 1240.001242 |
| factory | 100 |
| repair-unit | 100 |

### Planet B · passengers to LEO

- Owner: earth → leo
- Mode: `{"kind":"Once","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · departure window

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| person-true-believer | 1000000 |
| passenger-cabin | 1000000 |
| food | 18600000 |
| liquid-water | 75000000 |
| oxygen-gas | 23157000 |
| gas-vessel | 3000000 |

### Planet B · passengers to Mars

- Owner: leo → mars
- Mode: `{"kind":"Once","scale":1}`
- State: waiting / disabled
- Depends on: Planet B · passengers to LEO

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| person-true-believer | 1000000 |
| passenger-cabin | 1000000 |
| food | 248000000 |
| liquid-water | 1000000000 |
| oxygen-gas | 308760000 |
| gas-vessel | 24000000 |

## Standing purchasing and filling

```json
[
  {
    "kind": "purchase",
    "item": "liquid-oxygen",
    "target": 100000000,
    "cashFloor": 100000000,
    "id": "purchase:liquid-oxygen",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 8483,
    "quantity": 93170773962.77322
  },
  {
    "kind": "purchase",
    "item": "methane",
    "target": 30000000,
    "cashFloor": 100000000,
    "id": "purchase:methane",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 8474,
    "quantity": 25891722560
  },
  {
    "kind": "purchase",
    "item": "robot",
    "target": 1000,
    "cashFloor": 100000000,
    "id": "purchase:robot",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 5,
    "quantity": 3198
  },
  {
    "kind": "purchase",
    "item": "solar-array",
    "target": 250000,
    "cashFloor": 100000000,
    "id": "purchase:solar-array",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 539,
    "quantity": 30960130.172986127
  },
  {
    "kind": "purchase",
    "item": "radiator",
    "target": 100000,
    "cashFloor": 100000000,
    "id": "purchase:radiator",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 388,
    "quantity": 7970279.486064065
  },
  {
    "kind": "purchase",
    "item": "factory",
    "target": 1,
    "cashFloor": 100000000,
    "id": "purchase:factory",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 0,
    "quantity": 0
  },
  {
    "kind": "purchase",
    "item": "steel",
    "target": 20000000,
    "cashFloor": 100000000,
    "id": "purchase:steel",
    "enabled": true,
    "next": 1577923200,
    "blocker": "",
    "executions": 17766,
    "quantity": 2086257696.546507
  },
  {
    "kind": "purchase",
    "item": "electronics",
    "target": 4000000,
    "cashFloor": 100000000,
    "id": "purchase:electronics",
    "enabled": true,
    "next": 1577923200,
    "blocker": "",
    "executions": 17765,
    "quantity": 244896973.66709602
  },
  {
    "kind": "purchase",
    "item": "polymer",
    "target": 2000000,
    "cashFloor": 100000000,
    "id": "purchase:polymer",
    "enabled": true,
    "next": 1577923200,
    "blocker": "",
    "executions": 17734,
    "quantity": 159553492.95861372
  },
  {
    "kind": "purchase",
    "item": "native-copper",
    "target": 1000000,
    "cashFloor": 100000000,
    "id": "purchase:native-copper",
    "enabled": true,
    "next": 1577923200,
    "blocker": "",
    "executions": 17739,
    "quantity": 16767224.004028399
  },
  {
    "kind": "purchase",
    "item": "aluminum-metal",
    "target": 4000000,
    "cashFloor": 100000000,
    "id": "purchase:aluminum-metal",
    "enabled": true,
    "next": 1577923200,
    "blocker": "",
    "executions": 17622,
    "quantity": 597580313.8203719
  },
  {
    "kind": "purchase",
    "item": "battery",
    "target": 100000,
    "cashFloor": 100000000,
    "id": "purchase:battery",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 97,
    "quantity": 396035.4295372693
  },
  {
    "kind": "purchase",
    "item": "graphite",
    "target": 200000,
    "cashFloor": 100000000,
    "id": "purchase:graphite",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 23,
    "quantity": 209999.99999999994
  },
  {
    "kind": "purchase",
    "item": "gas-vessel",
    "target": 1000000,
    "cashFloor": 100000000,
    "targetId": "target-32",
    "id": "purchase:gas-vessel",
    "enabled": true,
    "next": 0,
    "blocker": "Waiting for workflow target",
    "executions": 0,
    "quantity": 0
  },
  {
    "kind": "purchase",
    "item": "separator",
    "target": 1,
    "cashFloor": 100000000,
    "id": "purchase:separator",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 2,
    "quantity": 2
  },
  {
    "kind": "purchase",
    "item": "chemical-plant",
    "target": 1,
    "cashFloor": 100000000,
    "id": "purchase:chemical-plant",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 2,
    "quantity": 2
  },
  {
    "kind": "purchase",
    "item": "electrolyze-water-unit",
    "target": 1,
    "cashFloor": 100000000,
    "id": "purchase:electrolyze-water-unit",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 2,
    "quantity": 2
  },
  {
    "kind": "purchase",
    "item": "make-methane-unit",
    "target": 1,
    "cashFloor": 100000000,
    "id": "purchase:make-methane-unit",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 2,
    "quantity": 2
  },
  {
    "kind": "purchase",
    "item": "liquefy-oxygen-unit",
    "target": 1,
    "cashFloor": 100000000,
    "id": "purchase:liquefy-oxygen-unit",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 2,
    "quantity": 2
  },
  {
    "kind": "purchase",
    "item": "cryo-vessel",
    "target": 1000,
    "cashFloor": 100000000,
    "id": "purchase:cryo-vessel",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 1102,
    "quantity": 3688
  },
  {
    "kind": "purchase",
    "item": "starbarge",
    "target": 64,
    "cashFloor": 100000000,
    "targetId": "target-27",
    "id": "purchase:starbarge",
    "enabled": true,
    "next": 214400552,
    "blocker": "Waiting for workflow target",
    "executions": 48,
    "quantity": 49
  },
  {
    "kind": "purchase",
    "item": "cinderburn-lox-tank",
    "target": 30000,
    "cashFloor": 100000000,
    "id": "purchase:cinderburn-lox-tank",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 2342,
    "quantity": 115512
  },
  {
    "kind": "fill",
    "location": "earth",
    "design": "cinderburn-lox-tank",
    "material": "liquid-oxygen",
    "target": 80000000,
    "batchKg": 90240,
    "lanes": 32,
    "buy": true,
    "id": "fill:earth:cinderburn-lox-tank:liquid-oxygen",
    "enabled": true,
    "next": 1577923200,
    "blocker": "",
    "executions": 15670,
    "quantity": 3872490371.8025427
  },
  {
    "kind": "fill",
    "location": "earth",
    "design": "cryo-vessel",
    "material": "methane",
    "target": 24000000,
    "batchKg": 71000,
    "lanes": 32,
    "buy": true,
    "id": "fill:earth:cryo-vessel:methane",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 9162,
    "quantity": 1943125011.6462955
  },
  {
    "kind": "purchase",
    "item": "silicon-solid",
    "target": 1000000,
    "cashFloor": 100000000,
    "id": "purchase:silicon-solid",
    "enabled": true,
    "next": 1577923200,
    "blocker": "Stock target satisfied",
    "executions": 261,
    "quantity": 52741823.53775755
  },
  {
    "kind": "fill",
    "location": "earth",
    "design": "gas-vessel",
    "material": "oxygen-gas",
    "target": 332688925.513785,
    "batchKg": 1000000,
    "lanes": 10000,
    "buy": true,
    "targetId": "target-32",
    "id": "fill:earth:gas-vessel:oxygen-gas",
    "enabled": true,
    "next": 0,
    "blocker": "Waiting for workflow target",
    "executions": 0,
    "quantity": 0
  },
  {
    "kind": "purchase",
    "item": "passenger-cabin",
    "target": 1000000,
    "cashFloor": 100000000,
    "targetId": "target-45",
    "id": "purchase:passenger-cabin",
    "enabled": true,
    "next": 0,
    "blocker": "Waiting for workflow target",
    "executions": 0,
    "quantity": 0
  },
  {
    "kind": "purchase",
    "item": "food",
    "target": 18600000,
    "cashFloor": 100000000,
    "targetId": "target-45",
    "id": "purchase:food",
    "enabled": true,
    "next": 0,
    "blocker": "Waiting for workflow target",
    "executions": 0,
    "quantity": 0
  },
  {
    "kind": "purchase",
    "item": "liquid-water",
    "target": 75000000,
    "cashFloor": 100000000,
    "targetId": "target-45",
    "id": "purchase:liquid-water",
    "enabled": true,
    "next": 0,
    "blocker": "Waiting for workflow target",
    "executions": 0,
    "quantity": 0
  }
]
```
