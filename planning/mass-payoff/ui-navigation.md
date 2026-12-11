# Play, Backstory and Library scaffold

Implemented December 8, 2026. Existing SVG assets are retained.

- Backstory: four illustrated pages; opt-in original square-wave music, stopped when leaving the story or hiding the page.
- Play: solar overview → system (including cislunar) → location. The existing delta-v chart remains available, including moving selectable flights.
- Location: large location art only here; present non-natural objects shown as pictured cards on a surface. Toggle natural deposits. Active batches animate their machinery/workers; simulation pause and reduced-motion preferences stop motion. Incoming/outgoing counts link to routes.
- Global Routes and Processes tables show locations as columns. Cargo and machinery recipe selectors filter to stock here. Robots remain transportable despite supplying services directly. Suppliers and build planning can deliberately offer things not yet owned.
- Library: catalog items, locations, processes and future concepts, independent of save stock. Expand recipes and intermediate dependencies; locations show authored natural starting inventories.

This is scaffolding for the next playtest, not a finished art direction. Maps are schematic card layouts, not orbital-scale scenes. Surface object placement is decorative; no new ground-location simulation. Recipe expansion is bounded to three nested levels; ingredient links allow continuing exploration. More tailored machinery animation, illustrated operating controls, richer route overlays and fewer configuration fields remain candidates for playtest-driven work.

Automated filtering tests and production build validate the implementation. No connected browser tab was available to visually inspect the user's running server; no server was started. Browser interaction, mobile layout and the music still require direct playtesting.

## Playtest revision

Play headings are now descriptive. Routes and Processes open as lists; creation is explicit. Recurring routes choose priorities versus destination targets before departure settings. Presets fill only the target form. Item clicks navigate to a dedicated page with a back button. Solar and local delta-v charts have distinct scopes. Earth landfill trash is hidden as natural/background inventory by default. See [implementation details](shared-storage-and-mars-service.md).

## Global lists and local payoff missions

Routes and Processes have no selected working-location context. Routes uses Origin and Destination columns. Processes lists running/queued batches with Location, quantity, status, remaining time and cancellation. A separate automatic-process table shows standing instructions and recipes of actors actually present, with location, actor and running/waiting/disabled status. Location selection occurs inside creation forms. Actor controls navigate to the correct local Item page.

Play defaults to Run. Leaving Play suspends active-play time without changing the player's Run/Pause choice; returning resumes it. Hidden/offline time still does not advance.

“Payoff missions” replaces “Dispatch desk.” Each mission states its reward and delivery or operating requirement. A location sees missions only when it is their destination, has their supplied package, or is an endpoint of a package's current flight. An unrelated Mars-orbit screen no longer lists lunar/Saturn offers. No new mission or payout rules were added.
