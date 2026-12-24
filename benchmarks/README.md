# Coralite Benchmarks

Coralite has two benchmark tracks: **internal** (fast local regression checks) and **external** (canonical harness runs used for release validation).

## Internal — `pnpm bench:internal`

Fast local checks (~30–60s) for regressions during development. Runs the surviving suites in `packages/coralite/benchmarks/`:

- **`02-bundle-hydration`** — bundle size (raw + gzipped) and client hydration time
- **`06-hydration-payload`** — client HTML, hydration payload, and generated JS sizes across dynamic and static component-heavy pages
- **`04-internal`** — micro-benchmarks via mitata (AST interpolation, Lazy Proxy, AST DOM creation)
- **`05-stress-lifecycle`** — selective hydration island scaling, state streaming, mount/unmount lifecycle
- **`07-build-performance`** — cold, warm and one-record-change production builds of a synthetic `paths()` site, including `server()` call counts and manifest size. Explicit `--suite=build-performance` only; it is not part of `all`.
- **`08-manifest-store`** — load/save cost of legacy pretty-printed, compact and sharded manifests at 45,000 entries. Use `--store=legacy|compact|sharded|all`; explicit suite only.
- **`09-locale-chunks`** — warm build and one-locale dictionary edit with and without locale chunks. Use `--mode=plain|locales|all`; explicit suite only.
- **`11-build-memory`** — peak RSS/heap of a production build on a synthetic site at a given page count. Each build runs in a child process with a heap cap (`--heap-cap`, default 4096 MB), so exceeding it is recorded as an OOM result instead of crashing the runner. Use `--rows=<n>`, optionally `--concurrency=<n>`, and `--workers=<n>` to measure the worker pool (worker scenarios record `rssBudgetMb` and `withinRssBudget` against a 2048 MB process RSS budget); explicit suite only.
- **`12-public-sync`** — clean, warm unchanged, and one-file-change synchronization of a synthetic `public/` tree. Reports wall time, copied/unchanged counts, and bytes copied. Use `--files=<n>` (default 10000); explicit suite only.

Run only the payload suite:

```sh
pnpm bench:internal --suite=hydration-payload --task-id hydration-payload --phase after --save
```

Used per Phase 3 tasks (see `AGENTS.md`). Writes results to `benchmarks/results/<task-id>.json` when run with `--task-id` and `--save`.

Build performance example (use distinct task-ids for before/after — `--phase` is metadata only and the same task-id overwrites its file):

```sh
pnpm bench:internal --suite=build-performance --rows=2000 --task-id=bench-01-build-performance-before --phase=before --save
```

Manifest storage comparison (the `legacy` strategy reproduces the previous pretty-printed single file):

```sh
pnpm bench:internal --suite=manifest-store --store=all --task-id=bench-03-manifest-store-after --phase=after --save
```

Public sync example (use distinct task-ids for before/after):

```sh
pnpm bench:internal --suite=public-sync --files=10000 --task-id=public-sync-before --phase=before --save
```

### Suites removed in rc.6

Two suites were removed because their coverage is now provided by external harnesses:

- ~~`01-dom-reactivity`~~ — replaced by `benchmarks/js-framework-benchmark/` (external harness)
- ~~`03-ssr-throughput`~~ — partially covered by `benchmarks/lumeland-benchmark/` (external harness)

Historical results for these suites remain in `benchmarks/results/` (see [Historical results](#historical-results)).

## External — `pnpm bench:external`

Canonical harness runs against external benchmark repos. Clones each harness into `.bench-cache/` (gitignored) on first run, then caches across subsequent runs.

```sh
pnpm bench:external              # run all registered adapters
pnpm bench:external jfb          # run only js-framework-benchmark
pnpm bench:external lumeland     # run only lumeland-benchmark
pnpm bench:external --compare    # compare Coralite against competitor frameworks and SSGs
pnpm bench:external jfb --compare --full --save # full comparative JFB run saved to results
pnpm bench:external jfb --frameworks keyed/vue keyed/solid # custom framework selection
pnpm bench:external --clean      # wipe .bench-cache/ and re-clone
pnpm bench:external lumeland --repeat 3  # median of N harness invocations (default 3)
pnpm bench:external --save       # write results to benchmarks/results/external/
```

### Framework Comparison Presets

- **`jfb --compare`**: Benchmarks Coralite (`keyed/coralite`, `keyed/coralite-opt`) alongside **`keyed/vanillajs`** (baseline), **`keyed/lit`** (peer Web Component), **`keyed/react-hooks`**, and **`keyed/svelte`**. Custom targets can also be specified via `--frameworks <targets...>`. Use `--full` to record full numerical metrics (default is fast `--smoketest true`).
- **`lumeland --compare`**: Benchmarks Coralite against static site generators **`eleventy`** (Node) and **`lume`** (Deno), plus **`hugo`** (Go) if detected in system PATH.
- **`bench:internal --frameworks`**: Allows filtering internal hydration benchmark targets (e.g. `--frameworks=coraliteDynamic,react,svelte`). Displays relative delta comparison (vs Coralite baseline) in console and markdown.

**First run is slow** (clone + install ~2–5 min). Subsequent runs are ~1 min (cache hit). `.bench-cache/` is gitignored — not committed.

### Registered adapters

- **`jfb`** — js-framework-benchmark. Runs the canonical js-framework-benchmark harness in `krausest/js-framework-benchmark`.
- **`lumeland`** — lumeland-benchmark. Runs the Deno-based SSG build-time harness in `lumeland/benchmark`.

### jsbenchmarks submission status

`jsbenchmarks` runs as a submission-only adapter: `pnpm bench:external jsbenchmarks` validates the local submission copy at `benchmarks/jsbenchmarks/coralite/` and prints submission instructions. It does not run an external harness (jsbenchmarks.com has no local runner).

## Coverage matrix

Which internal suite is covered by which external harness:

#### Registered External Adapters
- **js-framework-benchmark** (`jfb`) — DOM reactivity comparison using Playwright.
- **lumeland-benchmark** (`lumeland`) — SSG build-time comparison against other static site generators. Runs Deno harness. Requires Deno installed. CI cost: 1–5 min.
- **jsbenchmarks.com** (`jsbenchmarks`) — Submission-prep validator only. Validates structure of local submission copy at `benchmarks/jsbenchmarks/coralite/` and outputs submission instructions; does not run an external harness directly.

**Bundle size, hydration time, micro-benchmark cost, and lifecycle memory** are only measurable via `pnpm bench:internal`. `06-hydration-payload` additionally measures raw/gzipped HTML and the serialized component hydration payload. The external harnesses measure DOM reactivity and SSG build time, not these.

## Historical results

**`benchmarks/results/`** — task-scoped results per the Phase 3 protocol in `AGENTS.md`. Contains `baseline.json` (canonical reference) and `p3-04` through `p3-07` before/after result files from the rc.6 development cycle.

**`benchmarks/results/external/`** — external harness runs. Files named `<adapter>-<YYYY-MM-DD>.json`. Produced by `pnpm bench:external --save`.

## Submission copies

The following directories contain submission-ready copies for external benchmark repos. They are structured to be dropped into the external harness's expected paths.

- **`js-framework-benchmark/coralite/`** — drop into `frameworks/keyed/coralite/` in `krausest/js-framework-benchmark`
- **`js-framework-benchmark/coralite-opt/`** — drop into `frameworks/keyed/coralite-opt/`
- **`lumeland-benchmark/coralite/`** — drop into `ssg/coralite/` in `lumeland/benchmark`
- **`jsbenchmarks/coralite/`** — drop into `benchmarks/coralite/` for `jsbenchmarks.com`

See each copy's `README.md` (if present) or the adapter's `submissionInstructions` for the full submission flow.

Recorded build-memory results (2026-12-08/09, 24-core AMD Ryzen 9 5900X):

| pages | heap cap | peak RSS | peak heap | heap after GC | wall | result |
|---:|---:|---:|---:|---:|---:|---|
| 100,000 | 4096 MB | 944.8 MB | 712.8 MB | 23.9 MB | 25.6 s | completed |
| 100,000 | 1024 MB | 530.0 MB | 309.0 MB | 23.3 MB | 22.8 s | completed |
| 100,000 (concurrency 2) | 4096 MB | 934.0 MB | 694.9 MB | 23.8 MB | 25.4 s | completed |
| 250,000 | 4096 MB | 1902.4 MB | 1555.0 MB | 34.8 MB | 56.5 s | completed |
| 250,000 | 2048 MB | 1510.1 MB | 1181.2 MB | 34.2 MB | 54.5 s | completed |

Notes:

- The parsed-template and AST caches are LRU-bounded. At 250,000 pages the pre-GC heap at the end of the build dropped from ~917 MB to ~255 MB, while peak RSS (1516 → 1513 MB) and wall time (56.5 → 55.6 s) were unchanged.
- The 250,000-page build first failed with `RangeError: Maximum call stack size exceeded` because all page render tasks were spread into an array; that is fixed and the build now completes.
- Peak memory is dominated by not-yet-collected garbage: only ~24-35 MB survives a GC at 100K-250K pages. Tightening the heap cap lowers the peak without slowing the build, so the cap is the main lever.
- Lowering page concurrency from the default to 2 did not lower the peak.
