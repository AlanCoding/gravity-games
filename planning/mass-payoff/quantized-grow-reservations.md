# Automatic reservations for whole outputs

Implemented. The fab-specific Reserve/Once workflow ladder has been removed.

Grow and Maintain use the same automatic reservation mechanism. A whole output is eligible only when its Target covers the inventory already present, output already committed to batches, and the next complete recipe output. For Grow, three fabs and a ratio target of 3.8 do not authorize a fourth. Maintain keeps its existing minimum-stock rounding: a discrete minimum rounds up to a whole unit.

After an eligible recipe fails admission because local inputs are insufficient, create an `AutomaticReservation`. It contains an ID, location, owning Target ID, recipe ID, one batch, the direct input bill, actual held inventory, and creation time. There is at most one claim for each location/Target/recipe. It is a saved world object, displayed in the reservation list, but absent from the workflow graph. Requested and held quantities are distinct.

Held material stays in Location inventory; the claim restricts availability. Production buffer satisfaction excludes these held inputs, so stock set aside for a fab cannot falsely satisfy the ordinary electronics buffer and stop replenishment. Actual inventory gates, mass accounting, and whole-output eligibility still count physical stock. Once orders retain their finite output counts. It adds no mass. Robots used as construction workers and service capacity are not reserved while saving. A robot consumed as a component of another item can be a material input, like any other component.

For example: a location has 10,000 kg of electronics, all held for a fab, and an authored electronics buffer target of 1,000 kg. The physical inventory still shows 10,000 kg; the production buffer has zero available, so electronics production continues. No new Target or upstream request is created.

## Allocation

Each admission roll-call first runs living processes, preventive upkeep, and Reduce work. These can spend unstarted claims, but cannot take materials or actors already committed to active batches. Claims are reconciled afterward.

The ordinary pass shares each input equally, capped by remaining demand, across eligible direct production requests and pending automatic reservations. Jobs within a single Target participate independently. Affordable continuous work spends its share; reservations retain theirs across ticks. Unused allocations become available to subsequent requests. Whole tank and discrete input constraints remain in force.

A funded reservation authorizes only its owning Target and recipe to spend that stock. When admission succeeds it becomes an ordinary `ProcessBatch`, consumes inputs, and removes the reservation. A disabled/canceled/completed owner or a fulfilled/edited output demand releases the claim. Priority consumption and wear reduce the displayed held quantities rather than leaving fictitious inventory claims.

## Deliberate limits

There is no dependency traversal, synthesized upstream request, route editing, or special fab logic. Missing actors, services, and intermediate production remain real blockers. Equal sharing does not guarantee bootstrap: a site can spread finite seed material across several incomplete machines before establishing replenishment. The campaign must test this, not infer success from unit tests.

The current catalog uses one recipe batch as the whole-output saving unit. This is not a general fractional-recipe optimizer. Saved fields use floating-point quantities and existing physical tank allocation.

## Validation

Tests cover the whole-output threshold, duplicate suppression, eventual funded admission, input conservation, two competing Grow owners, electronics production alongside fab savings, repair/upkeep precedence, busy actors, persistence, visibility, and release after cancellation or satisfaction. The normal-start campaign report records whether the authored workflow actually bootstraps and grows.

## Maintain extension

Automatic whole-unit reservations now apply to eligible Maintain output deficits as well as Grow. Whole-unit funding, repair precedence, visible reservation records and release upon satisfaction/disabling are shared; no separate settlement-specific savings mechanism was introduced. The support continuation uses this to fund large civil-service and habitat batches.
