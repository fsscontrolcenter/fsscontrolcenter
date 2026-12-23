# FSS Visual Refresh Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task-by-task after approval. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the seven FSS pages around an orange-accent workspace, a reference-inspired sidebar and top bar, and spotlight and tilt on every standalone card.

**Architecture:** Update existing shell, navigation, page styles, and card markup in place. Use one opt-in card effect shared across pages, with a stable pointer target and a separate visual layer.

**Tech Stack:** React, TypeScript, CSS, Vite, existing Lucide icons.

**Spec:** [`2026-12-23-fss-visual-refresh-design.md`](../specs/2026-12-23-fss-visual-refresh-design.md)

## Global Constraints

- Orange stays the primary FSS color; indigo is a secondary accent only.
- Changes are limited to frontend presentation; keep navigation, task state, API requests, upload and download, validation, and workbook behavior intact.
- Use existing React, CSS, system fonts, logo assets, and icons. Add no runtime dependencies or external assets.
- Keep all work local and uncommitted in the current workspace.

## Review Focus

1. At compact widths, long titles, the sidebar toggle, and backend status remain visible without horizontal overflow.
2. An icon-only sidebar still exposes each menu's accessible name and shows which page is active.
3. Hovering a nested card moves only that card's visual layer, and leaving it resets the effect.
4. The decorative layer does not intercept clicks, file drops, or keyboard focus, including over nested controls.
5. Touch, reduced motion, viewport resizing, and browser zoom must not leave a stuck effect or hide content.

### Task 1: Restyle the app shell, sidebar, and top bar

**Files:** `fe/src/index.css`, `fe/src/App.css`, `fe/src/components/Sidebar.tsx`, `fe/src/components/Topbar.tsx`.

**Interfaces:** Preserve `Sidebar` and `Topbar` props, menu targets, and the existing toggle state in `App.tsx`. Provide shared CSS variables for canvas, surface, border, primary accent, secondary accent, radius, and shadow.

- [ ] Capture the current desktop and compact layouts. Check the longest breadcrumb and both backend states so the comparison includes real content.
- [ ] Add warm neutral canvas and shared surface styles. Restyle the sidebar as a rounded inset panel with an orange active pill. Preserve logo, menu order, backend status, and version.
- [ ] Restyle the top bar as a matching inset strip. Keep toggle and breadcrumb together, and set the existing status text inside a pill. At compact widths, give the page title priority over the `Workspace` prefix.
- [ ] Check at 1440px, 800px, and 375px. Verify both sidebar visibility states, keyboard navigation, active-page indication, accessible names on the icon rail, and no shell overflow. Keep metadata covered by `fe/test/typography.test.ts` at 11px or larger.

### Task 2: Build and verify card motion on Dashboard

**Files:** `fe/src/components/CardEffects.tsx` (new shared presentation code), `fe/src/App.tsx`, `fe/src/App.css`, `fe/src/components/SummaryCard.tsx`.

**Interfaces:** Existing button, label, and card semantics stay intact. Expose one opt-in card marker for shared pointer bindings. Keep the pointer target stationary and use the visual layer to paint a spotlight and rotate.

- [ ] Check the current Dashboard banner, status cards, action cards, and activity card. Moving the pointer across them now shows no shared pointer-following effect; this is the baseline.
- [ ] Apply shared surfaces and an orange gradient to the welcome banner. Add the card effect to the banner, status cards, workflow shortcuts, and activity card.
- [ ] Use local pointer coordinates for the radial highlight; cap `rotateX` and `rotateY` at 3° each. Reset on pointer leave or cancel. Process at most one update per animation frame for the active card and avoid React state updates for pointer motion.
- [ ] Keep the overlay non-interactive with `pointer-events: none`. Enable motion only for hover-capable fine pointers with no reduced-motion preference. Keep existing focus rings visible and avoid conflicts with `.action-card:hover`.
- [ ] In the browser, move from one corner to the opposite corner and confirm both the highlight position and tilt change. Verify reset, no jitter at card edges, and unchanged click and keyboard activation. Repeat with touch and reduced motion; expect static cards.

### Task 3: Extend card styling to the remaining pages

**Files:** `fe/src/pages/BuildFSSPage.tsx`, `fe/src/pages/UpdateSCHDataPage.tsx`, `fe/src/pages/UpdateSCHDataPage.css`, `fe/src/pages/TanpaRumusPage.tsx`, `fe/src/pages/TanpaRumusPage.css`, `fe/src/pages/HistoryPage.tsx`, `fe/src/pages/SettingsPage.tsx`, `fe/src/pages/AboutPage.tsx`, `fe/src/App.css`.

**Interfaces:** Consume Task 1's surface variables and Task 2's opt-in card effect. Keep existing conditionals, action handlers, upload labels, and tab sequence.

- [ ] Inventory visible and conditional cards: upload, preview, summary, result, reconciliation, receiving area, activity and history, settings system cards, and About feature/developer/footer cards. Mark each existing standalone surface once, including standalone section panels.
- [ ] Reuse the shared treatment on all six pages. For upload, form, and dense preview/history panels, tilt only the decorative surface; preserve selected, error, disabled, and focus styles. Leave rows and controls outside the effect and give nested cards precedence over their parent.
- [ ] Walk the seven pages with the mouse and keyboard. Check an upload label, drag-and-drop area, nested result card, long table or history, and settings inputs. Verify click/drop still reach the correct control, only the innermost card responds, and switching pages retains existing form state.

### Task 4: Verify across sizes and workflows

- [ ] Check the seven pages at desktop and compact widths, with sidebar shown and hidden. At 200% zoom, titles, controls, and focus rings remain visible. At 400% zoom from 1280px, check that the shell reflows and only inherently wide tables scroll within their own areas.
- [ ] Check mouse, simulated touch, and `prefers-reduced-motion`. Verify resizing while hovering and moving from a child card to its parent do not leave a stuck spotlight or tilt.
- [ ] Smoke-test menu navigation, sidebar toggle, file picker, drag-and-drop, preview, and download with safe fixtures through the existing paths. Report anything that could not be exercised.
- [ ] From `fe`, run `node --experimental-strip-types --test test/*.test.ts`, `npm run build`, and `npm run lint`. Expect all to pass. Review the diff for frontend-only presentation changes and leave the batch uncommitted.
