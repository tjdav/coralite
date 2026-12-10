# Incremental builds for worker threads

Status: proposal
Target: opt-in worker builds (`build.workers`) for one-shot production / CI builds

## Goal

Let a worker build reuse the previous build manifest so unchanged pages are
skipped instead of always rendering the full site. Output must be
byte-identical to a full build, and the feature must beat the serial
incremental path on a large site before it is implemented.

## Current behavior

- Worker mode always performs a full render. Each worker runs an isolated
  Coralite instance over its slice starting from an **empty manifest**, and
  the main thread merges the per-worker manifests afterwards
  (`lib/cli/commands/build-workers.js`).
- Worker mode bypasses the incremental machinery: per-worker cache
  directories are wiped each run and the merged manifest overwrites the main
  incremental manifest.
- `incremental` is a top-level option (default `true`,
  `config.js` / `create.js`), with `--no-incremental` on the CLI. There is no
  `build.incremental`, and no mutual-exclusion check with workers.
- The serial path decides what to skip in two layers:
  1. **Source layer** (no render): file mtime/size/xxHash and page asset
     checks against the manifest (`renderer.js` page queue). This covers
     plain pages entirely.
  2. **Cache-key layer** (after `server()`): `pageCacheKey` is computed by
     `createPageCacheKey` *after* the page `server()` runs, for dynamic pages
     and pages exporting `contentKey` / `cacheKey` / `shouldSkipRender`.
- Manifest entries are rich (page hashes, `cacheKey`, runtime/locale chunks,
  page script/style hashes, component hashes, injected assets, dependencies;
  roughly 0.5 KB per entry). `physical` is keyed by output path, `virtual`
  holds dynamic outputs, and `components` / `dependencies` describe the
  compiled component graph.

## Non-goals

- A persistent warm worker pool for `dev` / watch. That is the future-work
  direction; this proposal covers one-shot builds only.
- Changing the serial incremental path or the default build behavior.

## Design

### 1. Seed each worker with its manifest slice

After partitioning, the main thread loads the existing manifest and derives
one slice per worker from its assigned output paths. Each worker starts from
that slice instead of an empty manifest, so the renderer's existing
incremental logic applies inside the worker with no new skip rules:

- source-layer checks skip unchanged plain pages before rendering;
- cache-eligible pages compute `pageCacheKey` after `server()` and skip when
  it matches.

Only the slice is loaded, not the whole manifest, so per-worker memory stays
proportional to `manifest size / worker count` instead of multiplying by the
worker count.

### 2. Deterministic partitioning

Sort the page collection by output path before the stride split. Correctness
does not depend on it - every worker receives the slice matching the
partition of the current run - but it makes slices reproducible for tests and
debugging.

### 3. Merge with orphan pruning and deletion

Workers only add or update entries. The main thread:

1. starts from the previous manifest,
2. overlays the per-worker deltas,
3. computes the new page/output set and prunes entries that no longer exist,
4. deletes the corresponding output files (and their injected assets) for
   pruned entries,
5. writes the merged manifest once.

Workers never see the whole page set, so only the main thread can detect and
remove orphans.

### 4. Results for `onAfterBuild`

Skipped pages are surfaced as metadata summaries with status `skipped`,
exactly like the serial path, so sitemaps, feeds and image generation in
`onAfterBuild` still see every page.

### 5. Opt-in surface

No new configuration. Worker-incremental behavior follows the existing
top-level `incremental` flag (default `true`), and `--no-incremental` disables
it. Worker mode itself remains opt-in via `build.workers` / `--workers`.

### 6. Conservative fallbacks

Reuse only when the manifest is present, readable, and version-compatible.
Any doubt - manifest version mismatch, unreadable manifest, worker crash,
partially merged slice - falls back to a full render for the affected pages.
A cache-key mismatch always means rebuild.

## Acceptance criteria

Before implementation, the proposal must demonstrate:

1. **Output equivalence**: identical file tree and bytes versus a full build,
   including deleted outputs for removed pages.
2. **Measured win**: worker-incremental must beat serial incremental on:
   - the internal build-memory suite (250k rows) for memory behavior, and
   - a realistic mid-size fixture (~5k pages with components, static and
     dynamic routes) for skip rates.

If the win does not materialize, the feature is not worth its complexity.

## Risks and open questions

- Which manifest sections must be seeded beyond per-page entries
  (`components`, `dependencies`) for the renderer's checks to behave exactly
  as in a serial build.
- Dynamic pages are shared by every worker while their enumerated parameters
  are strided; the slice must follow the same dedupe rules as the partition.
- Per-worker cache-directory wiping and the merged-manifest overwrite need to
  be reconciled with seeding.
- `server()` and per-worker discovery still run in every worker, so the win
  comes from skipped rendering, not skipped startup.

## Future work

A persistent warm pool for `dev` / watch: keep workers alive across rebuilds,
seed them once, and let file watching dispatch only changed pages. That is the
only way incremental workers help small deltas, where per-worker startup
currently dominates.

## References

- `lib/cli/commands/build-workers.js` - partitioning, merge, manifest write
- `lib/server/utils/manifest-store.js`, `manifest-merge.js` - manifest shape
- `lib/server/utils/cache-key.js` - cache-key inputs
- `lib/server/renderer.js` - source-layer and cache-key skip decisions
- `docs/build-workers-design-spike.md` - original worker design
