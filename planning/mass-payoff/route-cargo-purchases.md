# Paid route cargo and Mars import buffers

Implemented December 8, 2026.

Polymer, native copper and electronics already had Earth market offers and were present in the Mars starter pack. Their former bulk destination targets were 80 t, 20 t and 350 t. The offers' existing annual allowances cover the increased buffers; no new resource grant or free production is introduced.

The fixed starter prefill now targets **1,000 t polymer, 250 t copper and 1,000 t electronics**, after the small bootstrap/refueling kit and before the larger robot seed. The existing Earth–LEO and LEO–Mars routes maintain these destination inventories, counting existing inventory and inbound cargo. Consumption reopens the deficit.

`Schedule.buyCargo` permits just-in-time purchases of offered solid cargo on Earth. Loading previews are pure: they propose a mass-limited manifest and purchases, considering cargo priority, existing free stock, retained origin stock, cash and annual market allowances. Actual purchases and launch occur within one transaction. A failed launch rolls back cash, source, offer-use and inventory changes. The purchased manifest cannot be consumed by another operation between purchase and launch.

The Mars service enables cargo purchasing on its Earth leg. LEO and Mars still use physically delivered local inventory. Propellant purchasing remains a separate option. Gas/cryogenic cargo still requires actual tanks and the existing filling policies; the new setting does not fabricate tanked gas or perform free filling.

The route editor exposes **Buy missing cargo on Earth**, including market offers in the cargo selector while it is enabled. New Earth routes default it on; existing routes retain their saved setting until edited or the service is reapplied. The route list labels buying services. The predefined starter pack still just fills configuration; the player can edit the resulting form.

## Executed check

[Saved-city import continuation](playthroughs/mars-imports/README.md) reapplies the service once at year 25. By year 26.5, the observed Mars arrivals deliver 999.35 t polymer, 250 t copper and 773.65 t electronics. Stocks remain substantial after construction consumes part of those deliveries. The different delivered quantities reflect starting/inbound inventories, priorities and consumption, rather than a promise to send the target quantity exactly once.

386 tests across 58 files pass, including end-to-end paid cargo delivery through LEO, inbound-target stopping, source/cash accounting, failed-launch rollback, annual offer limits, retained stock, payload limits, persistence, and absence of off-Earth sellers. Production build passes with the existing bundle-size advisory. No server, commit, push or browser QA. This change does not establish Planet B completion.
