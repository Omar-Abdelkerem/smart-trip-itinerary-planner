# Smart Trip & Itinerary Planner

An offline-first, collaborative **Smart Trip & Itinerary Planner** built with React, Vite, Tailwind CSS, and Mock Service Worker (MSW). It supports real-time budget and schedule rollups, custom drag-and-drop itinerary sequencing, URL-synced search and tag filters, optimistic UI updates with HTTP 500 rollback, HTTP 409 conflict resolution, undo/redo history, list virtualization, code-split modals, and WCAG AA accessibility.

## Project Setup

### Prerequisites
- Node.js 18+ and npm

### Installation & Scripts
```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run ESLint (zero errors)
npm run lint

# 4. Build for production (with code-split modal chunks)
npm run build

# 5. Preview the production build
npm run preview
```

## Seeding the 500+ Activity Dataset

You can load the 520-activity stress-test dataset in two ways:
1. **In-App Button (Recommended):** Click **"Seed 500+ Cards"** in the top toolbar. This immediately populates `localStorage` with 520 realistic activities across 5 day columns (104 cards per column) and activates list virtualization. Click **"Reset Demo"** anytime to return to the starter trip.
2. **CLI Script:** Run `npm run seed` (executes `scripts/seedData.js`) to generate `public/seed-data.json` with 520 activities (or pass a custom count such as `node scripts/seedData.js 600`).

## Submission Artifacts (`docs/`)
- `docs/axe-audit-report.json` & `docs/axe-audit-report.md` — axe-core WCAG AA accessibility audit report showing zero critical or serious violations.
- `docs/performance-520-cards.png` & `docs/performance-analysis.md` — 520-card virtualization test screenshot and performance bottleneck analysis.
- `docs/build-chunks.png` — `npm run build` output demonstrating code-split chunks for `ActivityDetailModal` and `ConflictModal`.

---

## Architecture & Engineering Trade-offs

### Component Hierarchy
The application is structured around a clear, unidirectional data flow inside `ErrorBoundary` and `TripProvider`. `App.jsx` coordinates local UI preferences (theme, currency), URL-synced filter state, global keyboard shortcuts, and modal visibility. Below it, `Header` displays trip-level spend versus budget rollups, online/offline status, and undo/redo controls; `Toolbar` houses search, category filters, day creation, and MSW simulation controls; and `ItineraryBoard` renders horizontal `DayColumn` lists composed of memoized `ActivityCard` items. Destructive actions pass through `ConfirmDialog`, while `ActivityDetailModal` and `ConflictModal` are lazy-loaded via `React.lazy` and `React.Suspense`.

### State and URL Synchronization
All persistent trip data—trip metadata, day columns, activity cards, undo/redo history stacks (`past`/`future`), and the offline mutation queue—lives in a single `useReducer` inside `TripProvider` (`tripReducer.js`). Every mutation uses a dedicated reducer action and stamps `version` and `lastModifiedAt` metadata, keeping state transitions predictable and easy to debug. Local transient UI state (form inputs, drag-over highlights, theme, currency, and active filters) stays in component `useState` so typing in a modal never re-renders the entire board. Search and category tag filters stay bidirectionally synchronized with `URLSearchParams` (`?q=...&tag=...`) using `window.history.replaceState` and a `popstate` listener, allowing shared or refreshed links to preserve the exact filtered view without mutating stored trip data.

### Optimistic UI Rollback & Offline Sync Flow
To keep interactions instantaneous, every mutation dispatches to `tripReducer` first—immediately updating daily time and budget rollups—before calling `syncMutation` (`services/api.js`), which is intercepted by MSW (`mocks/handlers.js`). Before dispatching, `TripProvider` captures a lightweight snapshot (`trip`, `days`, `activities`). If MSW returns HTTP 500, `ROLLBACK_SNAPSHOT` restores the exact prior state and displays an error `Toast`. If MSW returns HTTP 409, `ConflictModal` highlights differing fields so the user can choose **"Keep My Version"** or **"Use Server Version"**. When offline, mutations are saved to `localStorage` and queued in `pendingQueue`, then flushed automatically on the `window` `online` event and a 30-second periodic timer.

### Performance Optimizations
Rather than pulling in heavy third-party board or virtualization packages, we used native HTML5 Drag & Drop and a lightweight custom windowing slice inside `DayColumn` whenever a column exceeds 30 cards. On the 520-card dataset, this keeps only ~55 DOM `<article>` nodes mounted instead of 520. Combined with `React.memo` on `ActivityCard` and `DayColumn`, stable `useCallback` handlers, `useMemo` rollups, and lazy-loaded modals, both scrolling and typing remain responsive.

### UI Debugging Challenge Solved
During development, one subtle bug occurred with optimistic rollback and stale closures inside `TripProvider`: if `runOptimistic` closed over `state` directly, its `useCallback` dependency array changed on every edit, causing all memoized `DayColumn` and `ActivityCard` children to re-render unnecessarily. Storing the latest state in a `stateRef` updated via `useEffect` allowed `runOptimistic` and all action callbacks to capture accurate pre-mutation snapshots for HTTP 500 rollbacks while keeping callback references completely stable across renders.
