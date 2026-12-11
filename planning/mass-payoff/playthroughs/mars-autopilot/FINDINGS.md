# Findings — five-action Mars autopilot

The priority model and direct Starhauler route work. Planet B does not complete in 25 years. The normal-start trace contains five successful configuration submissions, no failed submissions and 305 clock advances. Navigation/form edits are not counted; this is not a claim of five literal mouse clicks.

## What blocks settlement now

At year 25, even one independently supported resident is rejected for:

- Two free refineries and one free water-electrolysis unit.
- 98 kg polymer and 18.45 kg red phosphorus.

The site **owns 265 refineries**. Those are occupied by industrial pipelines; the query is reporting available capacity, not absent hardware. Phosphorus recovery is configured, but its status is `No free online actor`: copper recovery precedes it and continues occupying refinery capacity. The water-electrolysis pipeline is also occupied. For 1,000 residents the query needs 12 free refineries, one free water-electrolysis unit, 647.9 kg polymer and 73.4 kg phosphorus.

This is unfinished priority coordination between industrial growth and settlement. Increasing the total refinery count does not by itself fix a policy that immediately fills the new capacity with industrial work. The next policy correction should let competing pipelines drain and prioritize the small nutrient/support requirements before admitting passengers, using the same Items and ProcessBatches. This run does not demonstrate that handoff or prove the million-person objective reachable in 25 years.

## What limited workforce growth

The 1,000 paid robots arrive by year 2.87. Reaching 2,000 takes until 11.42: most of that interval builds and supplies the first complete industrial tier, including its first fab. Years 7–11 record electronics shortages and departure-window waits. The next doubling, to 4,000 by 14.37, again waits on electronics/aluminum for additional fabs and the expanded equipment mix. Reaching 8,000 by 20.29 includes polymer/battery shortages in year 17, then electronics/aluminum shortages in year 19. These are observed annual blocker records, not an exact causal decomposition of every day.

The default policy waits for a complete composition tier before requesting the next 25% expansion. Large whole Items can therefore hold up robot replication. Support construction also consumes feed while the next industrial tier is incomplete. Material imports continue after local processors exist, but route targets react to current shortages; they do not forecast several Mars windows ahead. The next window is still 228 days away at the final snapshot. These are policy/catalog limitations, not a demonstrated physical growth ceiling.

The final workforce is 11,571, with 931 factories, 265 refineries, 11 fabs and no residents. Working robots peaked at 11,641 in the observations; wear/repair cause small fluctuations. The million-person reference program contains about 9.58 million tonnes of equipment and reserves. Its remaining mass is dominated by solar equipment, habitats and civil services. That is a provisional game-model requirement.

## Money and spacecraft

Final cash is $669.69 trillion; orbital income is $89.19 trillion/year. Financing is not the binding constraint in this deliberately generous MVP economy.

The source ledger records 7,099 purchased Starhaulers. At the final instant there are 2,984 at Earth, 2,329 in LEO, 1,377 on Mars and 182 flying; other states include refurbishment. Both Mars service legs use Starhauler. LEO departure refuels from real contained local propellant. The current strategy delivers ships to Mars one-way; it does not demonstrate a Mars-refueled return service or fewer total spacecraft than historical, much smaller campaigns. Each supply leg's concurrent fleet limit grows to 2,315; that is a cap, not the number flying at that instant.

## Validation and remaining usability limits

All 371 tests across 55 files and the production build pass. Save/reload and a one-day continuation are identical; the mass audit reports zero relative error. Full independent command replay was not run. The normal-start trace resumes checkpoints only for a state-equivalent transaction optimization and a larger save-loader allowance, with no additional player commands or changed production rates. A same-state seven-day comparison before/after optimization was byte-identical and improved from 9.975 s to 4.145 s.

The 4.12 MB final save compresses to roughly 312 KB base64, exceeding the previous 270 KB cookie allowance. Browser saves now use atomic IndexedDB snapshots when available, retaining cookie fallback and JSON backup support. IndexedDB's browser integration has not been visually/manual-browser tested; snapshot round-trip and failure handling are tested. There is no old-model save migration.

The UI exposes the five controls in Processes, but this is an engine playthrough, not a browser usability certification. No server was started, and nothing was committed or pushed.
