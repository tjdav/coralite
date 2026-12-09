# js-framework-benchmark — Coralite (Direct DOM fast paths)

This entry shares the canonical Coralite authoring patterns with `coralite/`, but bypasses the reactive store for the "Update every 10th row" and "Swap rows" operations with direct DOM manipulation. It illustrates the imperative escape hatch; `coralite/` is the idiomatic baseline.

## Specific optimizations

1. "Update every 10th row" mutates the stored item and writes the label straight to the row's DOM node instead of routing each change through `store.update()`.
2. "Swap rows" moves the two DOM nodes directly instead of letting the keyed store reconciliation reorder them.

There is no separate compiler or runtime configuration: both entries build with Coralite's defaults.
