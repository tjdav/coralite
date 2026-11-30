# Cold build: single-process profile

This report profiles a 2,000-page cold build and records the single-process optimisation that came out of it. Raw data: `benchmarks/results/cold-build-profile.json`. Reproduce with:

```sh
node --conditions=development --experimental-vm-modules ./packages/coralite/benchmarks/scripts/profile-cold.js
```

The final run was captured from a clean checkout at commit `68f74d1f` (`dirty: false`, script fingerprint `76734466605d`).

## Phase timings, before and after

| Phase | Before | After |
| --- | ---: | ---: |
| `createCoralite()` — base evaluation, discovery, `paths()` | 63.0 ms | 59.5 ms |
| `app.build()` — compileComponents, rendering, manifest | 633.0 ms | **539.0 ms** |
| CLI-style asset/page writes | 0.6 ms | 0.6 ms |
| **Total** | **696.5 ms** | **599.0 ms** |

The cold build is overwhelmingly inside `app.build()`. Page discovery and `paths()` evaluation are not the bottleneck in a single process — that cost only multiplies when each child process repeats it.

## Measuring the candidates

Temporary counters were added to the three plausible costs and then removed. On the same 2,000-page fixture:

| Candidate | Calls before | Time before | After the fix |
| --- | ---: | ---: | ---: |
| `parseHTML` | 2,002 | 66.4 ms | **3 calls / 0.4 ms** |
| `createPageCacheKey` (incl. `stableSerialize`) | 2,000 | 26.8 ms | ~26 ms (unchanged) |
| testing-plugin `traverseAndAddTestId` | 2,005 | 8.6 ms | unchanged |

`parseHTML` was clearly the largest single avoidable cost.

## The fix

Production builds deliberately null the parsed page root so `onPageSet` can run for every enumerated output. That also forced `parseHTML` to re-parse the same page source for every output. The renderer now caches a **pristine deep clone** of the parsed template on the page item, and clones it per render before `onPageSet` and token interpolation run.

Caching a live tree is incorrect: the first render mutates it (script extraction, token markers), so the second render would see stale state. The pristine clone avoids that; the existing incremental and locale tests pin the per-output isolation.

After the fix, the remaining CPU hotspots are distributed: `(program)` 30.8 ms, `_renderSinglePage` 28.9 ms, module compilation 25.1 ms, `cloneNode` 19.3 ms, GC/idle ~36 ms. No single remaining phase dominates.

## Recommendation

- **Do not implement the full CLI process-sharding orchestrator.** The prototype measured 1.32× on a best-case dynamic-only fixture, while parent-owned hooks, manifest merge and dist lifecycle are large changes. This single-process fix delivered a similar ~15% cold-build reduction without those risks.
- Cold build remains the least optimised path, but the high-return work is already landed: warm builds ~4× faster, compact manifest writes ~1.5× faster, and the client `processHTML` fast path cut JFB script time by ~2.5×.
- If further cold-build work is wanted, measure again before acting. The next candidates are module compilation/loading and `cloneNode` cost, both smaller than the parse cost removed here.

No temporary instrumentation remains in the shipped code.
