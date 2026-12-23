# FSS Industrial Operations Workspace Implementation Plan

> **For agentic workers:** Use `executing-plans`. Check off each deliverable after verification. Keep all changes local and uncommitted.

**Goal:** Give the seven FSS screens a consistent, readable industrial work surface without changing their existing workflows.

**Architecture:** Keep the existing React page lifecycle, shell, and card design, including tilt and spotlight. Use shared CSS tokens and native, accessible markup. Reuse the existing task store for presentation only.

**Tech Stack:** React 19, TypeScript, Vite, plain CSS, Lucide, and the Node test runner.

**Spec:** The user’s Industrial Operations Workspace brief, including the unchanged sidebar and topbar.

## Global Constraints

- Preserve shell component source, selectors, dimensions, menu order, breadcrumb, and connection indicator.
- Follow the revised direction for shell color only: graphite `#3d4857`, with pale blue-gray text and the existing Welding orange accent.
- Use translucent surfaces on all seven pages. Limit backdrop blur to the sidebar and topbar; keep data and status surfaces legible.
- Preserve handlers, request bodies, validation, process gates, downloads, visited-page mounting, task store, and settings persistence behavior.
- Keep the prior warm-white card surfaces, radius, shadow, tilt, and spotlight. Use a cool-gray canvas, graphite text, and Welding orange. Add no dependencies.
- No new mockup assets. Follow the supplied written direction where a separate mockup is unavailable.

## Review Focus

1. Selected files and in-flight work must survive page switches.
2. Long workbook names and wide data must fit or scroll within their own panel.
3. Keyboard users must be able to invoke schedule file inputs and scroll wide tables.
4. Running tasks must not appear as failed or be written into completed history.
5. Disabled actions and `ready`, `review`, and `blocked` decisions must retain their meaning.

### 1. Shared workspace and Dashboard

- [x] Keep tilt and spotlight tests. Add guards for the preserved shell, workflow lifecycle, and accessible presentation.
- [x] Update `fe/src/index.css` and `fe/src/App.css`: shared palette, glass surfaces, controls, and tables. Keep shell layout and behavior.
- [x] Update `fe/src/App.tsx` and `SummaryCard.tsx`: compact application status, three real workflow shortcuts, and recent activity using existing history. Keep `GlobalTaskList` mounted.

### 2. Excel workflows

- [x] Update `BuildFSSPage.tsx`: retain the two-step flow, clarify file status and release date, and keep preview tables keyboard-scrollable.
- [x] Update `UpdateSCHDataPage.tsx` and CSS: make existing pickers keyboard-accessible; retain validation and reconciliation outputs, status labels, and update gate.
- [x] Update `TanpaRumusPage.tsx` and CSS: make source, output, receiving setup, review, and result hierarchy explicit without changing sequence or options.

### 3. Supporting pages

- [x] Update `HistoryPage.tsx`: show live tasks above saved results. Keep saved entries and their durations.
- [x] Refine `SettingsPage.tsx` and `AboutPage.tsx` using shared visual patterns and their existing facts and controls.

### 4. Verification

- [x] Verify compact inline notifications with sample markup in the browser. Keep triggers, display conditions, and task timing intact.
- [x] Run `node --experimental-strip-types --test test/*.test.ts`, `npm run build`, and `npm run lint` from `fe`.
- [x] Review diff against baseline for unchanged shell component source, backend, API, storage, and workflow handlers.
- [x] Check all seven pages at 1440, 1366, 1280, 800, and 375 px. Check keyboard focus and capture desktop and laptop screenshots.
- [x] Review workflow preservation from the diff and existing tests. After user clarification, do not execute business workflows for verification.
