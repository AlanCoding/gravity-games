# Runtime sample

A 30-day continuation from the pre-buffer-accounting-correction normal-start year-17.002 checkpoint took **4.529 seconds**, measured around `advance` only. CPU profiling was enabled, and the main campaign was running concurrently, so this is a diagnostic sample, not a controlled before/after benchmark.

At the end of that sample: 58 batches, 4,018 wear cohorts, one automatic reservation. The source save was about 432 KiB. Large inventory quantities are aggregated; repeated scheduling/query work and the number of distinct records are the relevant costs.

Largest sampled self times (the CPU profile includes startup as well):

| Function | Sampled time |
|---|---:|
| `recipeTarget` | 938 ms |
| `available` | 386 ms |
| Garbage collection | 293 ms |
| `reserved` | 227 ms |
| `runAutomaticProductionPass` | 181 ms |
| `tankInfo` | 172 ms |
| `normalizePools` | 164 ms |
| `subtractAutomaticReservations` | 150 ms |
| `allTargets` | 125 ms |

This iteration caches the recipe indexes and skips locations with no actor admission due. It does not claim a measured speedup from those changes. The next useful optimization is a shared per-location/per-admission demand and availability calculation, invalidated after actual changes, rather than repeating Target matching and stock scans for each candidate recipe. Coalescing equivalent wear cohorts is another candidate.

TypeScript annotations are erased, so changing their spelling or replacing TypeScript with JavaScript cannot remove this work. A Web Worker can isolate the simulation from the browser UI; that alone does not reduce simulation CPU time. Consider a WebAssembly kernel only after profiling identifies a stable numeric workload worth porting. The current profile points first to scheduler/query structure.

References: [TypeScript basics](https://www.typescriptlang.org/docs/handbook/2/basic-types.html), [Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).

Raw CPU profiles and checkpoint telemetry remain local and excluded from Git.
