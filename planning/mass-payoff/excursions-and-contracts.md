# Excursions and NASA contracts

## Excursions

An **Excursion** sends one available craft to one destination without adding a persistent service row. Select the craft, destination and exact cargo quantities, then review the same leg, fuel, mass, timing and arrival checks used by services.

An excursion is one-way unless the player separately plans a return. The craft and its contents remain at the destination afterward. The flight stays visible under active flights until arrival. It consumes and reserves the same real inventory as any service flight; it is not a teleport or free return trip.

Internally, a temporary service definition can create the dispatch request and disappear immediately after successful launch. The physical mission and its cargo survive independently. A failed validation leaves the craft and cargo where they were. User-facing labels say **Excursion**, not “temporary service.”

## Exploration contracts

NASA offers one-time paid exploration missions with fixed requirements and a fixed reward. These are customer orders, not achievements or technology unlocks. The payload for each initial delivery contract is already available at Earth, supplied by the customer; the player does not buy or manufacture it. Contract tags reference those real Items, never duplicate them. Base grants still require the player to supply the base machinery. A contract may specify “deliver this 1-tonne science package into Saturn orbit.” Payment requires the specified delivery state, not merely reaching LEO, entering Saturn's sphere of influence or flying past the planet.

Rewards are calibrated to roughly **three times the cost of a competent reference mission**. That means a reference investment of $150 million suggests $450 million payment, not $450 million profit. The reward does not grow with the player's actual spending. Poor payload packing, inefficient transfers, unnecessary hardware or failed capture can make the mission lose money.

A paid contract cannot pay again. Failed attempts receive no payment and consume whatever physical resources were spent. A retry can still pursue the original unpaid contract. Fulfilled science payloads transfer to the customer's inventory/accounting boundary; they cannot be reused to claim another delivery. Destroyed payloads leave accounted debris or external loss, not a refunded order.

## Ridesharing and transfer hardware

A flight manifest can contain private cargo and tagged payloads for several contracts. All count toward payload mass and acceleration limits. Contract identity follows each payload through storage, rideshare launches, unloading, staging and subsequent propulsion.

Example: a StarBarge launches the Saturn probe alongside satellites and lunar freight. The Saturn probe waits in LEO until the player supplies its transfer stage or tug, propellant, and final capture capability. Those are real recipe outputs, initially available through cash-purchase shortcuts. A single initial launch does not include free interplanetary propulsion.

The complete player-funded mission budget includes allocated launch capacity, transfer hardware, fuel, capture hardware, refurbishment and any expendable parts; it excludes the initial NASA-supplied science package. Recalibrate the provisional reference costs/rewards on that basis. Compare standalone and rideshare plans against the same fixed reward. A craft may deploy several different payloads; each contract checks its own final delivery rather than claiming success for the whole manifest.

## Lunar-base contracts

NASA also pays for establishing useful lunar infrastructure. A landed science station and an operating industrial installation can be separate, one-time contracts. Base requirements describe real delivered equipment and working capability at the specified lunar site. They do not unlock the next stage of the game.

A base contract checks operational equipment, not merely purchased items still on Earth or hardware in transit. The equipment remains real inventory after completion; its ownership and availability must be explicit in the contract. The default industrial-base grant funds player-owned infrastructure, while delivered NASA science probes transfer to the customer.

## Initial contract sheet

Amounts below are provisional fixed offers to review, not actual NASA procurement commitments.

| Contract | Required outcome | Reference cost | Fixed payout |
|---|---|---:|---:|
| Lunar orbital science | One 1-tonne probe captured in LLO | $15 million | $45 million |
| Saturn orbital science | One 1-tonne probe captured in Saturn orbit | $150 million | $450 million |
| Lunar research station | One 1-tonne probe landed at the lunar equator | $40 million | $120 million |
| Lunar industrial base | One factory, one refinery and one robot operating at the lunar equator, with working support systems | $300 million | $900 million |

The Saturn reference mission needs an explicit arrival orbit and physically feasible transfer/capture design before its cost estimate can be trusted. A contract's reward is a game-design estimate; propulsion and equipment assumptions determine whether it is profitable.

## Interface

Select a transport-capable Item at its location to open the shared **Excursion / Create schedule** journey editor. The global Transport screen offers the same entry after selecting origin equipment. [Item-first transport](transport-flow.md) specifies the steps, fuel/load preview and proposed schedule defaults. A **NASA contracts** view lists available requirements, payloads, fixed payment and completed contracts. “Plan delivery” opens the ordinary excursion/service manifest with the tagged payload; it does not invent a new mission-control subsystem. Progress shows the payload's actual location and delivery state.

For lunar-base grants, show each required operating asset and missing support. Payment is recorded once when the physical condition is satisfied. There are no achievement points, intermediate victory banners or destination unlock rewards.
