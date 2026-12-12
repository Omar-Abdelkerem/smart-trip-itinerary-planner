# Performance Analysis (500+ Activity Dataset)

![Virtualized 520-Card Itinerary Board](./performance-520-cards.png)

## Render Bottlenecks & Applied Optimizations

When stress-testing the itinerary planner with the seeded dataset of **520 activities** distributed across **5 day columns** (104 cards per column), rendering every card simultaneously creates over 520 `<article>` nodes and thousands of nested buttons, badges, and `<select>` controls. Without optimization, typing in the search bar or editing a single card forces React to reconcile all 520 cards and re-layout every column, causing noticeable input lag and slow scroll frame times.

To eliminate these bottlenecks, we applied four targeted optimizations:

1. **Custom List Virtualization (`DayColumn.jsx`)**: Whenever a column holds more than 30 cards, it switches to a fixed-height scrollable window (`560px` viewport, `188px` card height, `4`-card overscan) with top and bottom padding spacers. On the 520-card dataset, this reduced active DOM `<article>` nodes from **520 down to 55** (an 89.4% reduction), keeping wheel-scroll updates at **8–13 ms**.
2. **Component Memoization (`React.memo`)**: Wrapping `ActivityCard` and `DayColumn` in `React.memo` prevents unchanged cards and sibling columns from re-rendering during single-card edits.
3. **Stable Callbacks & Derived Rollups (`useCallback` / `useMemo`)**: Grouping activities by day, filtering, and computing daily/trip budget rollups are memoized so work only runs when inputs actually change.
4. **Route/Modal Code Splitting (`React.lazy` + `Suspense`)**: `ActivityDetailModal` (`6.33 kB`) and `ConflictModal` (`3.83 kB`) are split into separate production chunks and loaded on demand.
