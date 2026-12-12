# Play and Library boundary

Play starts from the visual map. Location scenes and Item artwork remain the primary way to inspect local stock. Routes, Processes and Automations are global views; local inventory is reached through the map.

This pass deletes duplicated reference material from the local Item screen: fixed construction bills, elemental percentages and the all-recipes list. Those belong to the Library. The local screen retains quantities, availability, tank contents, actions and automatic processing controls. Its type link opens the Library and preserves a return link to the same local Item. Library now also contains the robot battery/drive specification.

Also removed: redundant Library/Field Notes buttons on location scenes, global flight and batch lists repeated under local inventory, and the extra local-location selector on an Item detail page. Save transfer controls are grouped under Save. Tank/supply configuration and workflow templates are collapsed until requested. This reduces competing controls while preserving the map, scenes, assets and workflow graph.

Future, not implemented: put Item type import/export in Library. Players should eventually be able to ask an AI to author a type definition, load it, inspect its composition/recipes and use it in a simulation. This needs an explicit validated data format, identifier/reference checks and mass/recipe validation. It is distinct from importing a whole game save. Do not add disabled or speculative controls to the current UI.

No browser/server was started for this pass. Validate in the next manual playtest: map → location → Item → type in Library → return to the same Item; new users should see artwork and local state before reference tables or configuration forms.

The obsolete per-robot construction setup panel and its event handlers were also deleted from Processes. Location-wide Targets under Automations remain the configuration path. Committed material/solution details and cancel-by-location controls are retained in the global Processes list rather than duplicated under inventory. Human capacity inspection moved off global Goals into local Activities.
