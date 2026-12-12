# axe-core Accessibility Audit Report (WCAG 2.0 A & AA)

- **Audited URL:** `http://localhost:5173/`
- **Rule Sets:** `wcag2a`, `wcag2aa`, `best-practice`
- **Passed Rules:** `34`
- **Violations:** `0` (`0` Critical, `0` Serious, `0` Moderate, `0` Minor)
- **Full Raw JSON:** [`axe-audit-report.json`](./axe-audit-report.json)

## Verified Accessibility Features
- **Keyboard Navigation:** Full keyboard workflow for adding, editing, reordering (`↑`/`↓`), and moving activities across day columns (`<select>`), plus global shortcuts (`Ctrl/Cmd + Z`, `Ctrl/Cmd + Y`, `Ctrl/Cmd + N`) that safely ignore active form inputs.
- **Focus Management & ARIA:** Focus trapping and `ESC` dismissal inside `ActivityDetailModal`, `ConflictModal`, and `ConfirmDialog`; semantic landmarks (`<header>`, `<main>`, `<section>`, `<article>`); `role="dialog"` with `aria-modal="true"`; and `aria-live="polite"` announcements for budget warnings, filter updates, and drag-and-drop moves.
- **Color Contrast:** All text, buttons, badges, and alert banners meet WCAG AA contrast ratios in both Light and Dark modes.
