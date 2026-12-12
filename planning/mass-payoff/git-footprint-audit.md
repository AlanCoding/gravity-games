# Mass Payoff Git footprint audit

## Cleanup completed

At the user's request, the removal commit and four unpublished snapshots were squashed into `1991cbc`, whose parent is `f46637d` (the locally recorded `origin/devel`). All **549** ignored tracked artifacts were removed from the index and remain on disk. No ignored files remain tracked. Newly reachable history now contains **461 blobs / 10,561,322 bytes**, versus about 230 MB before cleanup. The largest remaining blob is the intentional construction-browser PNG (1,083,331 bytes); the remainder are source, tests, assets, tools, reports and selected figures. Nothing was pushed.

Old commits may remain in local Git reflogs/object storage for recovery; they are not ancestors of the squashed branch and will not be included by a normal push of that branch. No garbage collection or reflog purge is needed to achieve the requested publication cleanup. Subsequent repair-priority and strategy work remains uncommitted.

The original audit below is a historical pre-cleanup snapshot; its proposed cleanup steps have now been superseded by the authorized squash.

December 10, 2026. Snapshot while the workflow campaign was running; generated-file counts can grow. Sizes are decimal uncompressed bytes. Line counts include prose/JSON/SVG, not just executable code. Binary files do not contribute text lines.

## Working tree breakdown

| Category | Files | Text lines | Size |
|---|---:|---:|---:|
| Playthrough generated data | 630 | 3,941,930 | 280.08 MB |
| Playthrough reports and figures | 71 | 18,795 | 2.19 MB |
| Mass Payoff tools | 91 | 5,597 | 0.64 MB |
| Other Mass Payoff planning | 148 | 41,990 | 9.84 MB |
| Mass Payoff source/assets | 177 | 9,550 | 1.01 MB |
| Crash dumps | 3 | 0 | 22.38 MB |

The roughly four million lines are overwhelmingly generated JSON, not four million lines of implementation. The source/assets category itself includes SVG assets and tests. These counts cover relevant tracked and untracked files, not only this turn's diff.

## Already in local history

The locally recorded `origin/devel` is behind `devel` by four commits:

- `e70441a` — initial Mass Payoff snapshot.
- `955a2b8` — continuous growth and campaign evidence.
- `46ac969` — mixed cargo and baseline.
- `0e39661` — doubling comparison.

Their newly reachable blobs total **230.10 MB uncompressed** across 949 blobs, including multiple versions. This is not the compressed network-transfer size. The remote reference was not fetched during this audit.

Largest offending blobs:

- `planning/mass-payoff/playthroughs/century/42/commands.json` — 20.72 MB
- `planning/mass-payoff/playthroughs/growth-century/42/commands.json` — 20.52 MB
- `planning/mass-payoff/playthroughs/mars-long-run/commands.json` — 12.81 MB
- `planning/mass-payoff/playthroughs/mars-parallel/commands.json` — 11.12 MB
- `planning/mass-payoff/playthroughs/mars-growth-balanced/commands.json` — 8.86 MB
- `planning/mass-payoff/playthroughs/mars-growth/commands.json` — 7.21 MB

`.gitignore` does not remove tracked files and does not remove their ancestors. A later deletion commit would still push these blobs. **Do not push the current four-commit ancestry as-is.** No history or index was rewritten in this task.

## Ignore policy applied

Added scoped ignores for playthrough JSON/JSONL/CSV/TSV/log/profile data, generated performance and support sizing outputs, the generated build-tree ZIP, and root `core`/`core.*` crash dumps. Existing ignored caches/dependencies/build output remain unchanged. Files remain on disk for investigation. There are 512 already-tracked generated playthrough files in the audit snapshot; ignores do not untrack those.

Keep in Git:

- Runtime and UI TypeScript/CSS, tests, authored catalog and workflow presets.
- Existing authored SVG/art assets; do not discard them as telemetry.
- Reproduction tools and compact Markdown reports.
- A small selected set of useful figures. The generated ZIP duplicates shareable build-tree examples and does not need history.
- Small intentional test fixtures only when required by tests, reviewed individually. No blanket inclusion of saved campaigns.

Keep local or publish separately as downloadable release artifacts:

- Full saves, command traces, time-series JSON, partial/aborted campaigns and CPU profiles.
- The eventual completed Planet B save, if too large for a curated lightweight game asset. Do not put every investigative checkpoint in the browser bundle.

## Proposed ultimate commit/push path

The cleanest option is a **new clean branch based on `origin/devel`**, importing the final curated source tree, tests, assets, tools and documentation. It must not descend from these four local snapshot commits. Preserve the current local branch and raw artifacts as a private investigation archive. This avoids rewriting the current working branch while ensuring the old JSON blobs are not ancestors of the branch intended for publication.

An alternative is rewriting the four unpushed commits to remove generated artifacts from every revision. That is more work and easier to get wrong with the current dirty tree. Neither option is performed without user approval.

Suggested reviewable commits on the clean branch:

1. Playable Mass Payoff models, catalog, assets and existing UI, with tests.
2. Location Targets, mixed cargo, Reduce and performance work.
3. Workflow model/editor/preset and its campaign report; scoped ignores and reproducibility tools.

If separating the accumulated code safely is impractical, one reviewed final implementation snapshot is preferable to carrying generated-data history for cosmetic commit separation. Every new commit must have the required Assisted-By trailer. Any branch intended for origin should use the user's `alancoding/` prefix. No push to the shared `devel` branch.

Before approving a push, inspect **all reachable new blobs**, not just the final tree: flag every blob above 1 MB, reject raw campaign artifacts regardless of size, run tests/build, and inspect the branch diff against the freshly fetched base. A clean-looking final checkout is insufficient evidence of clean history.
