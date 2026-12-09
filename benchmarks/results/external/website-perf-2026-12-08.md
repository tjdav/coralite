# Website Lighthouse audit - 2026-12-08

Command: `pnpm website:perf` (build + Lighthouse, mobile emulation unless noted)
Budgets (`website/scripts/perf.js`): mobile score >= 95, desktop >= 99, LCP <= 2500 ms, CLS <= 0.1.

| route | mode | score | FCP | LCP | TBT | CLS |
|---|---|---:|---:|---:|---:|---:|
| / | mobile | 99 | 1.6 s | 2.0 s | 0 ms | 0 |
| /docs/guide/getting-started/ | mobile | 99 | 1.5 s | 1.7 s | 0 ms | 0 |
| /learn/01-the-document/ | mobile | 99 | 1.5 s | 1.7 s | 0 ms | 0.016 |
| /blog/coralite-v0-11-1/ | mobile | 99 | 1.5 s | 1.7 s | 0 ms | 0.047 |
| / | desktop | 100 | 0.4 s | 0.6 s | 0 ms | 0 |

All budgets hold. Remaining Lighthouse opportunities:

- `render-blocking-resources` (est. 560-740 ms) - the main stylesheet blocks first render.
- `unminified-css` (est. 3 KiB) - the emitted CSS is not minified.
- `uses-responsive-images` (est. 8 KiB, desktop home).

Machine-readable output is not produced by the script yet; this file is the captured report.
