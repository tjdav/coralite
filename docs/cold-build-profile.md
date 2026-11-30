# Cold build: single-process profile

This report records a profile of a 2,000-page cold build on the current framework (commit `a5d951f2`, clean tree, suite/script fingerprint `76734466605d`). Raw data: `benchmarks/results/cold-build-profile.json`. Reproduce with:

```sh
node --conditions=development --experimental-vm-modules ./packages/coralite/benchmarks/scripts/profile-cold.js
```

## Phase timings

| Phase | Time | Share |
| --- | ---: | ---: |
| `createCoralite()` — component base evaluation, page discovery, `paths()` | 63.0 ms | 9% |
| `app.build()` — compileComponents, rendering, manifest | 633.0 ms | 91% |
| CLI-style asset/page writes | 0.6 ms | negligible |
| **Total** | **696.5 ms** | 100% |

The cold build is overwhelmingly inside `app.build()`. Page discovery and `paths()` evaluation are not the bottleneck in a single process — that cost only multiplies when each child process repeats it.

## CPU profile hotspots (self time, sampled)

| Symbol | Approx. ms |
| --- | ---: |
| `_renderSinglePage` | 49.9 |
| `(program)` | 32.3 |
| `compileSourceTextModule` | 26.4 |
| `(idle)` | 26.4 |
| `(garbage collector)` | 22.5 |
| `wrapSafe` / module loader | 17.6 |
| `wrapped` (plugin hooks) | 17.6 |
| `#getOrCreateModuleJobAfterResolve` | 10.8 |
| AST walk (`visitNode`, `c`, `skipThrough`) | ~29 |
| `stableSerialize` | 8.8 |

Caveats: the CPU profile adds overhead and its sampled times are not additive with the phase timings; `(program)`, `(idle)` and GC account for roughly 80 ms of the ~690 ms profile. One run, no repeated sampling, so differences under ~10 ms are not meaningful.

## Interpretation

There is no single dominant avoidable phase. The largest actionable self-time is the page renderer itself, which is the work the build exists to do. The rest is spread across:

- module compilation and loading (~65 ms) — per module source, not per output;
- plugin hook dispatch (~18 ms);
- AST traversal (~29 ms) and state serialization (~9 ms);
- GC and runtime overhead (~80 ms).

This explains why the four-process prototype only reached **1.32×** on this workload: sharding parallelises the render work but duplicates module loading, discovery and GC in every child. It also explains why a single-process micro-optimisation is unlikely to be a large win.

## Recommendation

1. **Do not implement the full CLI process-sharding orchestrator.** The prototype result (#292) is a best-case, dynamic-only measurement; the framework changes required — parent-owned hooks, manifest merge, dist lifecycle, deterministic page tokens — are large relative to a 1.32× cold-build gain.
2. **Treat cold build as an accepted cost** for now. The high-return work has already landed: warm builds are ~4× faster, manifest writes ~1.5× faster, and the client `processHTML` fast path cut JFB script time by ~2.5×.
3. If further cold-build work is wanted, the only plausible low-risk targets are micro-costs with small expected payoff:
   - verify whether the testing plugin traverses ASTs in production when no `data-testid` attributes exist (`traverseAndAddTestId` appeared in an earlier sample but not the clean top 15);
   - reduce allocations in `stableSerialize` / state snapshots for large page state;
   - collapse duplicate AST walks in the render path.
   None of these is expected to exceed ~10% on this fixture; each needs its own measurement before adoption.

No framework code was changed for this investigation.
