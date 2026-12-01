# Conservative playability polish

## Implemented

- Fixed location selectors: 1 Civic Prime, 2–7 the physical A/B endpoints of stages 1–3, and 8 Fleet Central. Numbers remain attached to the same endpoint even when its radial ordering flips. Separate blue upmass and amber downmass selectors preview the choice; a release/move button commits it. Number keys select upmass, Shift+number selects downmass; arrow navigation remains available.
- Dotted cargo trajectory, gold dashed destination CM trajectory through the encounter, and a gold ghost tether at arrival. The marker says “Meet here in … s” (or “Impact” for disposal).
- Explicit pre-release tangential delta-v, inertial release speed, relative catch speed, time to catch, and total cost/net revenue. The cost is saved with the flight and booked unchanged at arrival. No binary timing/power bar.
- Independent concurrent flights, unique payload identities, and per-flight accounting. Source and destination tethers remain reserved until catch. This includes the vacated slot and the opposite endpoint: changing either endpoint's load would change the whole rigid body's trajectory. Other tethers remain operable, including cross-tether shifts. Fixed infrastructure has no recoil and is not globally locked.
- Each active flight retains its committed tether forecast. Unrelated launches/catches cannot overwrite those trajectories or restore an older global world state. Events resolve in arrival order, preserving other payloads and changes to unrelated tethers.
- Browser testing exposed a negative initial animation-frame delta; clamping it prevents sampling before the forecast begins.

## Automatic mode — later, not part of this shipment

An opt-in “autopilot / idle demonstration” could choose among the same solved opportunities and use the same reservations, quoted costs, and commit path as manual play. It should visibly identify itself, be interruptible, and avoid hidden impulses or physics exceptions.

The research version should use deterministic seeds, log each candidate/rejected action and committed transfer, and compare policies: minimum throw correction, minimum total catch/release cost, throughput, and orbital stability. Separate the decision policy from the existing physics rather than maintaining a second simulation. First define what counts as a sustainable operating schedule and how to balance upmass against downmass.
