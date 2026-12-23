# FSS Shell Tone and Icon Rail Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Soften the FSS shell palette and keep a useful icon rail when the sidebar is compact.

**Architecture:** Replace only shell color tokens, then keep `Sidebar` mounted and switch its presentation with a collapsed state. Reuse existing icons, CSS, and sidebar state.

**Tech Stack:** React, TypeScript, CSS, Node.js test runner, Vite.

**Spec:** [`2026-12-23-fss-premium-shell-design.md`](../specs/2026-12-23-fss-premium-shell-design.md)

## Global Constraints

- FSS orange remains the primary color; indigo remains secondary.
- Keep card surface `#fffdfa` and FSS orange `#f47721`.
- Keep page destinations, task state, API requests, uploads, downloads, and validation unchanged.
- Add no dependencies or external assets.
- Keep all work local and uncommitted in the current workspace.

## Review Focus

1. Compact navigation icons retain visible current-page and keyboard-focus states.
2. Icon-only controls keep accessible names and useful native tooltips.
3. The Welding logo and backend status icon remain visible in compact mode.
4. The existing mobile icon rail remains usable without a dead toggle.
5. Cards, page content, workflow state, and status colors remain unchanged.

---

### Task 1: Soften the shell palette

**Files:**
- Modify: `fe/src/index.css`
- Test: `fe/test/visualRefresh.test.ts`

**Interfaces:**
- Keep the current semantic shell tokens and consumers.
- Set canvas `#d8d5cf`, shell `#514d48`, border `#716b64`, primary shell text `#f6f1eb`, and muted shell text `#ded8d0`.
- Keep soft fill `rgba(255, 255, 255, 0.08)` and active fill `rgba(0, 0, 0, 0.08)`.

- [x] **Step 1: Update the palette regression test**

Update `premium shell separates espresso navigation from light cards` to expect the token values above. Keep assertions for the unchanged card surface, shell selectors, focus indicators, and status colors.

- [x] **Step 2: Run the test and verify the expected failure**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: the premium-shell test fails on the old canvas token `#e8e8e4`.

- [x] **Step 3: Update only the shell token values**

Set the exact values from this task's Interfaces section in `fe/src/index.css`. Do not change card styles or interactions.

- [x] **Step 4: Run the visual regression test**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: all tests pass.

### Task 2: Keep an icon rail when the sidebar is compact

**Files:**
- Modify: `fe/src/App.tsx`
- Modify: `fe/src/components/Sidebar.tsx`
- Modify: `fe/src/components/Topbar.tsx`
- Modify: `fe/src/App.css`
- Test: `fe/test/visualRefresh.test.ts`

**Interfaces:**
- `App` passes `isSidebarExpanded: boolean` to `Topbar`.
- `App` passes `isCollapsed: boolean` to `Sidebar`; the sidebar remains mounted.
- `Sidebar` keeps the Welding logo, all seven menu icons, and the backend status icon visible when collapsed.

- [x] **Step 1: Add a failing compact-rail regression test**

Add a test that asserts the sidebar is always rendered with a collapsed class, compact menu buttons keep `aria-label` and `title`, the logo and backend icon remain present with titles, and the topbar toggle exposes `aria-expanded` and `aria-controls`.

- [x] **Step 2: Run the test and verify the expected failure**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: the compact-rail test fails because the app unmounts the sidebar and has no collapsed state.

- [x] **Step 3: Implement the compact state**

Keep `Sidebar` mounted in `fe/src/App.tsx`. Pass `isCollapsed={!isSidebarExpanded}`. Add `id="primary-sidebar"` to the sidebar, give menu buttons, logo, and status icon native titles, and expose expanded/collapsed text on the topbar control. Hide only labels, status copy/dot, and version text in the desktop compact state; center the retained icons.

- [x] **Step 4: Keep the responsive rail usable**

Retain the current icon-only behavior at widths `800px` and below. Hide the topbar toggle at those widths because responsive CSS already keeps the rail compact.

- [x] **Step 5: Run the visual regression test**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: all tests pass.

### Task 3: Verify the final change

**Files:** No additional product files.

**Interfaces:**
- Consumes the updated palette and compact sidebar.
- Produces test, build, lint, responsive, and interaction evidence.

- [x] **Step 1: Run all frontend checks**

From `fe`, run:

```bash
node --experimental-strip-types --test test/*.test.ts
npm run build
npm run lint
```

Expected: tests pass, build exits successfully, and lint reports no errors.

- [x] **Step 2: Check the sidebar at desktop and compact widths**

At `1440px`, `800px`, and `375px`, verify expanded and compact states, all retained icons, tooltips, page navigation, current-page marker, keyboard focus, backend status, and no horizontal overflow.

- [x] **Step 3: Review the final diff**

Confirm changes affect only shell appearance, sidebar presentation, regression tests, and this plan/spec. Leave all changes uncommitted.
