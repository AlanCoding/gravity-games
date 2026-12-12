# Expanded workflow configuration

3 Targets (1 route-owned), plus 14 standing purchasing/filling policies. A preset submission is not a count of the decisions needed to author it.

## Dependency graph

```mermaid
flowchart LR
  target_2["Repair worn Starhaulers · Reduce · earth"]
  target_1["Convergent Instrumentality · Earth industry · Grow · earth"]
  target_4["Commercial and scientific compute · Grow · earth → leo"]
```

## Target definitions

### Repair worn Starhaulers

- Owner: earth
- Mode: `{"kind":"Reduce","scale":1}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| worn-starbarge | 0 |

### Convergent Instrumentality · Earth industry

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
| question-satellite | 16 |
| scientific-compute | 16000 |

### Commercial and scientific compute

- Owner: earth → leo
- Mode: `{"kind":"Grow"}`
- State: enabled
- Depends on: None; parallel root

Composition: item counts; continuous materials in kg.

| Item | Quantity per scale |
|---|---:|
| ai-satellite | 2 |
| question-satellite | 1 |

## Automatic material reservations

These are runtime claims, not workflow nodes. Requested inputs and held physical inventory are shown separately.

```json
[
  {
    "id": "reservation-12",
    "origin": "Automatic",
    "location": "earth",
    "ownerTargetId": "target-1",
    "recipeId": "build-robot",
    "batchCount": 1,
    "requestedInputs": {
      "steel": 100,
      "electronics": 25,
      "polymer": 15,
      "battery": 120,
      "power-electronics": 60,
      "aluminum-metal": 180
    },
    "heldInputs": {
      "steel": 100,
      "electronics": 25,
      "polymer": 15,
      "battery": 120,
      "power-electronics": 60,
      "aluminum-metal": 180
    },
    "createdAt": 0
  }
]
```

## Standing purchasing and filling

```json
[
  {
    "kind": "purchase",
    "item": "silicon-solid",
    "target": 1000000,
    "cashFloor": 100000000,
    "id": "purchase:silicon-solid",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 33,
    "quantity": 1091200
  },
  {
    "kind": "purchase",
    "item": "graphite",
    "target": 200000,
    "cashFloor": 100000000,
    "id": "purchase:graphite",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 1,
    "quantity": 200000
  },
  {
    "kind": "purchase",
    "item": "steel",
    "target": 20000000,
    "cashFloor": 100000000,
    "id": "purchase:steel",
    "enabled": true,
    "next": 63158400,
    "blocker": "",
    "executions": 731,
    "quantity": 30161599.500484467
  },
  {
    "kind": "purchase",
    "item": "electronics",
    "target": 4000000,
    "cashFloor": 100000000,
    "id": "purchase:electronics",
    "enabled": true,
    "next": 63158400,
    "blocker": "",
    "executions": 731,
    "quantity": 4809433.10669909
  },
  {
    "kind": "purchase",
    "item": "polymer",
    "target": 2000000,
    "cashFloor": 100000000,
    "id": "purchase:polymer",
    "enabled": true,
    "next": 63158400,
    "blocker": "",
    "executions": 731,
    "quantity": 2647714.2188654616
  },
  {
    "kind": "purchase",
    "item": "aluminum-metal",
    "target": 4000000,
    "cashFloor": 100000000,
    "id": "purchase:aluminum-metal",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 326,
    "quantity": 5727799.675242103
  },
  {
    "kind": "purchase",
    "item": "native-copper",
    "target": 1000000,
    "cashFloor": 100000000,
    "id": "purchase:native-copper",
    "enabled": true,
    "next": 63158400,
    "blocker": "",
    "executions": 731,
    "quantity": 1052282.144900053
  },
  {
    "kind": "purchase",
    "item": "battery",
    "target": 100000,
    "cashFloor": 100000000,
    "id": "purchase:battery",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 1,
    "quantity": 100000
  },
  {
    "kind": "purchase",
    "item": "liquid-oxygen",
    "target": 100000000,
    "cashFloor": 100000000,
    "id": "purchase:liquid-oxygen",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 5,
    "quantity": 110800000
  },
  {
    "kind": "purchase",
    "item": "methane",
    "target": 30000000,
    "cashFloor": 100000000,
    "id": "purchase:methane",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 5,
    "quantity": 33000000
  },
  {
    "kind": "purchase",
    "item": "cinderburn-lox-tank",
    "target": 30000,
    "cashFloor": 100000000,
    "id": "purchase:cinderburn-lox-tank",
    "enabled": true,
    "next": 63158400,
    "blocker": "",
    "executions": 731,
    "quantity": 38404
  },
  {
    "kind": "purchase",
    "item": "cryo-vessel",
    "target": 1000,
    "cashFloor": 100000000,
    "id": "purchase:cryo-vessel",
    "enabled": true,
    "next": 63158400,
    "blocker": "Stock target satisfied",
    "executions": 3,
    "quantity": 2193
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
    "next": 63158400,
    "blocker": "",
    "executions": 731,
    "quantity": 31648320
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
    "next": 63158400,
    "blocker": "Waiting for a free transfer workshop",
    "executions": 0,
    "quantity": 0
  }
]
```
