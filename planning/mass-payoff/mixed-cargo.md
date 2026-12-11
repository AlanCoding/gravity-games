# Mixed cargo checkpoint

December 10, 2026. Implemented before the simplified production-model experiment, at the user's requested commit boundary.

- A route Grow Target is a repeating cargo composition, not one tiny composition quota followed by a wait for arrival. A 2:1 electronics/polymer mix fills a 100-tonne hold with approximately 66.667 and 33.333 tonnes. Subsequent flights may leave while earlier flights are in transit. Delivered complete composition multiples are counted for history.
- Once and Maintain mix the remaining requested quantities, accounting for delivered/incoming cargo as appropriate. A satisfied component is not shipped again merely to preserve a historical ratio.
- Explicit priority tiers remain ordered. Finite rows within the same tier share payload capacity; legacy uncapped priority lists retain their existing ordering.
- Cargo allocation includes shell mass, retains whole tanks and discrete equipment, respects reserved/queued input holds, and bounds Earth purchases by seller availability and cash. Unavailable or oversized components yield space to feasible cargo. Exact ratios may be impossible with discrete cargo or insufficient source stock.
- The allocation loops over item types, not the number of physical items. A quadrillion-unit order is covered by a regression check.

Validation: **452 tests in 63 files pass**, including mixed Earth purchases, actual Earth–LEO–Mars delivery, repeating departures before prior arrivals, finite and maintained targets, inbound stock, gas-vessel mass and integrity, missing materials, explicit priority tiers, and very large orders. Production build passes with the existing bundle-size warning. No new 25-year campaign or Planet B victory is claimed.

The checkpoint also captures the previously uncommitted Mass Payoff Target/route implementation and its diagnostic evidence, needed to make the mixed-cargo change runnable. Unrelated crash dumps are excluded. No push or server.

## Next stage: corrected production interpretation

The user rejected recursive upstream production requests. The Location Target composition itself explicitly includes desired finished goods and intermediate materials. An item/actor considers its own available processes, compares their outputs with all active Targets, and runs the most deficient feasible option. If its preferred process lacks inputs/services/capacity, it tries another demanded process. It does not recursively request ingredients, build missing actors, edit import routes, or retain historical ingredient demands.

The current recursive construction planner is still present in this commit. The following experiment must replace that behavior for LocationPlan production, test import response and feasible fallback, and author explicit intermediate entries in the Mars composition. Do not describe the prior stale-request diagnosis as the user's desired upstream-planning model. Passenger work and the completed-state UI remain deferred.
