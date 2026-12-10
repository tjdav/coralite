# Coralite Performance Benchmarks

Last updated: 2026-12-09T19:52:47.761Z

**Environment:** Node v24.16.0 (linux x64)

### bundle-hydration

| Framework | Raw JS (KB) | Gzip JS (KB) | Hydration (ms) | TTI (ms) |
| --- | --- | --- | --- | --- |
| coraliteDynamic | 85.5 | 23.1 | 3.6 | 82.22 |
| coraliteStatic | 0 | 0 | 0 | 0 |
| react | 190.3 | 59.4 | 1 | 104.62 |
| vue | 76.7 | 30.7 | 4.5 | 82.29 |
| svelte | 48.1 | 18.2 | 2.2 | 83.38 |

#### Relative Comparison vs coraliteDynamic

| Framework | Gzip Size vs Coralite | TTI vs Coralite |
| --- | --- | --- |
| coraliteDynamic | 1.00x (baseline) | 1.00x (baseline) |
| react | 2.57x | 1.27x |
| vue | 1.33x | 1.00x |
| svelte | 0.79x | 1.01x |


### internal

| Benchmark | Ops/Sec | Avg Latency (ns) | Speedup |
| --- | --- | --- | --- |
| Coralite Token Replace (textNode) | 10482976 | 95.4 | 1 |
| Native String.prototype.replace (regex) | 8376372 | 119.4 | 0.8 |
| Coralite Token Replace (attribute) | 9427519 | 106.1 | 0.9 |
| Coralite Read-Only Proxy (Deep Read) | 3221880 | 310.4 | 1 |
| Standard Flat Object Read (Deep Read) | 1735426593 | 0.6 | 538.64 |
| Eager Recursive Proxy (Deep Read) | 3954315 | 252.9 | 1.23 |
| Optimized Object.setPrototypeOf AST Element Creation | 2095824 | 477.1 | 1 |
| Legacy Object.defineProperties AST Element Creation | 726496 | 1376.5 | 0.35 |


### Stress & Lifecycle: Selective Hydration & Island Scaling

| Framework | Raw JS (KB) | Gzip JS (KB) | Hydration (ms) |
| --- | --- | --- | --- |
| coralite-selective | 84.9 | 22.9 | 0 |
| coralite-dynamic | 84.9 | 22.9 | 0 |
| react | 189.5 | 59.1 | 1 |
| vue | 76 | 30.4 | 5 |
| svelte | 49.6 | 18.7 | 2.3 |


### Stress & Lifecycle: High-Frequency State Streaming (100 updates/sec)

| Total Updates | Avg Batch Latency (ms) | Dropped Frames | Peak CPU Time (ms) |
| --- | --- | --- | --- |
| 300 | 0.053 | 105 | 3041.9 |


### Stress & Lifecycle: Mount/Unmount Memory Retention

| Cycles | Components / Cycle | Initial Heap (MB) | Final Heap (MB) | Net Retention (MB) | Status |
| --- | --- | --- | --- | --- | --- |
| 50 | 1000 | 1.1 | 1.43 | 0.33 | ✅ Passed (<0.5 MB) |

### hydration-payload

| Framework | Raw HTML (KB) | Gzip HTML (KB) | Hydration (KB) | Gzip Hydration (KB) | Raw JS (KB) | Gzip JS (KB) | Instances | Bytes / Instance |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dynamic | 41.6 | 5.5 | 8.1 | 0.7 | 456.2 | 53.2 | 63 | 131 |
| static | 23 | 3.5 | 0 | 0 | 455.5 | 53.1 | 0 | 0 |


### build-memory

| Framework | Rows | Heap Cap (MB) | Concurrency | workers | Runs | OOM Runs | Wall (ms) | Rendered Pages | Peak RSS (MB) | Peak Heap Used (MB) | Heap After Build (MB) | afterBuildRssMb | Heap After GC (MB) | afterGcRssMb | Manifest (MB) | External (MB) | ArrayBuffers (MB) | rssBudgetMb | withinRssBudget |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| rows250000w4 | 250000 | 2048 | default | 4 | 1 | 0 | 20507 | 250001 | 3381 | 253.6 | 253.6 | 3285 | 56 | 3164.6 | 51.4 | 54.9 | 52.5 | 2048 | false |


## Reproduction Instructions

To reproduce these benchmarks on your machine:

```bash
# 1. Install dependencies
pnpm install

# 2. Run all benchmark suites
pnpm bench:internal
```
