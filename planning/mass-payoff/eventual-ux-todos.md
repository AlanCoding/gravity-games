# Eventual UX tasks

These are follow-up candidates for issues, not requirements to expand the current process refactor.

## Explain automatic restart after cancelling work

When cancelling a concrete process or a location's current batches, optionally show a small notice if relevant automatic processes remain enabled: “Automatic production is still on; this work may start again.” Link to that `LocationItem`'s ordered process list.

Acceptance:

- Cancellation still immediately cancels the selected whole batches and returns their inputs.
- The notice never disables automation, changes process order or requires confirmation.
- Turning Auto off remains a separate control affecting future starts.
- Avoid repetitive modal interruptions; this is explanatory UI, not a new game rule.

Waiting construction projects and passenger layover redesign are explicitly deferred, possibly indefinitely; do not treat them as approved follow-up implementation.
