# FSS Premium Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Give the FSS workspace a premium champagne-and-espresso shell while keeping existing cards and workflows intact.

**Architecture:** Add shell-specific CSS tokens and apply them to the canvas, sidebar, top bar, and menu states. Keep card surface tokens and card effects unchanged.

**Tech Stack:** React, TypeScript, CSS, Node.js test runner, Vite.

**Spec:** [`2026-12-23-fss-premium-shell-design.md`](../specs/2026-12-23-fss-premium-shell-design.md)

## Global Constraints

- FSS orange remains the primary color; indigo remains secondary.
- Existing cards, motion, navigation, task state, API requests, uploads, downloads, and validation stay unchanged.
- Use existing React, CSS, system fonts, logo assets, and icons. Add no dependencies or external assets.
- Keep all work local and uncommitted in the current workspace.

## Review Focus

1. Backend online and offline states stay distinguishable against the dark shell.
2. Keyboard focus remains visible on active and inactive menu items.
3. The icon-only sidebar keeps accessible labels and visible current-page state.
4. Long page titles and backend status remain visible at compact widths.
5. Light cards and their hover, touch, and reduced-motion behavior remain unchanged.

---

### Task 1: Apply the premium shell palette

**Files:**
- Modify: `fe/src/index.css`
- Modify: `fe/src/App.css`
- Test: `fe/test/visualRefresh.test.ts`

**Interfaces:**
- Consumes existing `--color-primary`, `--color-surface`, `--color-border`, and shell selectors.
- Produces `--color-canvas: #eee9e0`, `--color-shell: #29231f`, `--color-shell-border: #413832`, `--color-shell-text: #f4eee6`, `--color-shell-muted: #b8aea2`, `--color-shell-soft: rgba(255, 255, 255, 0.06)`, and `--color-shell-active: rgba(244, 119, 33, 0.12)`.
- Keeps card surface `#fffdfa` and FSS orange `#f47721`.

- [ ] **Step 1: Write a failing visual regression test**

Add this test to `fe/test/visualRefresh.test.ts`:

```typescript
test('premium shell separates espresso navigation from light cards', () => {
  for (const token of [
    '--color-canvas: #eee9e0;',
    '--color-shell: #29231f;',
    '--color-shell-border: #413832;',
    '--color-shell-text: #f4eee6;',
    '--color-shell-muted: #b8aea2;',
    '--color-shell-soft: rgba(255, 255, 255, 0.06);',
    '--color-shell-active: rgba(244, 119, 33, 0.12);',
    '--color-surface: #fffdfa;',
  ]) {
    assert.ok(globalCss.includes(token), `Missing premium shell token: ${token}`)
  }

  expectSourceMatch(appCss, /\.sidebar\s*\{[^}]*background:\s*var\(--color-shell\)/s, 'Sidebar is not espresso')
  expectSourceMatch(appCss, /\.topbar\s*\{[^}]*background:\s*var\(--color-shell\)/s, 'Top bar is not espresso')
  expectSourceMatch(appCss, /\.nav-item\.active\s*\{[^}]*background:\s*var\(--color-shell-active\)/s, 'Active menu surface is missing')
  expectSourceMatch(appCss, /\.nav-item\.active::before\s*\{[^}]*background:\s*var\(--color-primary\)/s, 'Active menu lost FSS orange')
  expectSourceMatch(appCss, /\.nav-item:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-primary\)/s, 'Menu focus indicator is missing')
  expectSourceMatch(appCss, /\.nav-item:hover\s*\{[^}]*background:\s*var\(--color-shell-soft\)/s, 'Menu hover surface is missing')
  expectSourceMatch(appCss, /\.sidebar-toggle\s*\{[^}]*background:\s*var\(--color-shell-soft\)/s, 'Sidebar toggle surface is missing')
  expectSourceMatch(appCss, /\.sidebar-toggle:focus-visible\s*\{[^}]*outline:\s*2px solid var\(--color-primary\)/s, 'Sidebar toggle focus indicator is missing')
  expectSourceMatch(appCss, /\.status-indicator\s*\{[^}]*background:\s*var\(--color-shell-soft\)/s, 'Status surface is missing')
  expectSourceMatch(appCss, /\.status-dot\.online\s*\{[^}]*background:\s*#28a745/s, 'Online state is missing')
  expectSourceMatch(appCss, /\.status-dot\.offline\s*\{[^}]*background:\s*#dc3545/s, 'Offline state is missing')
  expectSourceMatch(appCss, /\.build-upload-panel\s*\{[^}]*background:\s*var\(--color-surface\)/s, 'Card surface changed')
})
```

- [ ] **Step 2: Run the test and verify the expected failure**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: the new premium-shell test fails because the shell tokens and styles are absent.

- [ ] **Step 3: Apply shell tokens and styles**

Set the canvas token on the app background. Apply espresso and shell-border tokens to the sidebar and top bar. Use ivory/muted tokens for shell text. Use `rgba(255, 255, 255, 0.06)` for menu hover, sidebar toggle, and status surfaces; use the approved active fill for the active menu and toggle hover. Keep the active menu text ivory and its marker FSS orange. Preserve green/red status colors and visible orange focus rings. Keep card styles, shell geometry, motion, labels, and status meanings unchanged.

- [ ] **Step 4: Run the visual regression test**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: all tests pass.

### Task 2: Rebalance the shell palette after visual review

**Files:**
- Modify: `fe/src/index.css`
- Test: `fe/test/visualRefresh.test.ts`

**Interfaces:**
- Consumes the existing shell CSS variables used by `fe/src/App.css`.
- Produces canvas `#e8e8e4`, shell `#34312e`, border `#4b4742`, primary text `#f6f3ee`, muted text `#bcb6ad`, soft fill `rgba(255, 255, 255, 0.08)`, and active fill `rgba(244, 119, 33, 0.14)`.
- Keeps card surface `#fffdfa` and FSS orange `#f47721`.

- [ ] **Step 1: Update the palette regression test**

Update `premium shell separates espresso navigation from light cards` in `fe/test/visualRefresh.test.ts` to expect the revised token values. Keep assertions for unchanged card surface, shell selectors, focus indicators, and status colors.

- [ ] **Step 2: Run the test and verify the expected failure**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: the premium-shell test fails on the old canvas token `#eee9e0`.

- [ ] **Step 3: Update the shell token values**

Change only the shell and canvas token values in `fe/src/index.css`. Keep the card surface, card styles, and interactions unchanged.

- [ ] **Step 4: Run the visual regression test**

Run from `fe`: `node --experimental-strip-types --test test/visualRefresh.test.ts`

Expected: all tests pass.

### Task 3: Finish visual-refresh acceptance checks

**Files:** No additional product files.

**Interfaces:**
- Consumes the revised shell tokens and existing page/card behavior.
- Produces final browser and test evidence for the full visual refresh.

- [ ] **Step 1: Check all seven pages**

At 1440px, 800px, and 375px, verify sidebar shown/hidden, accessible names and active navigation on the icon rail, page titles, both backend indicator styles, and no horizontal page overflow.

- [ ] **Step 2: Check zoom-equivalent compact widths**

From a 1280px baseline, emulate 640px and 320px viewports as 200% and 400% layout-width proxies. Verify visible titles, controls, focus indicators, and contained horizontal scrolling for wide tables. Record that browser zoom shortcuts did not change the emulated viewport.

- [ ] **Step 3: Check interaction and safe fixture flows**

Verify mouse, touch, reduced motion, resize reset, and nested-card precedence. Check the file-picker button invokes its input, use `upload_file` for safe fixture selection, and dispatch a drop with the same synthetic files. Verify preview and capture the download blob filename/type without writing a file. Restore the browser storage snapshot after testing.

- [ ] **Step 4: Run the full frontend checks**

From `fe`, run:

```bash
node --experimental-strip-types --test test/*.test.ts
npm run build
npm run lint
```

Expected: all tests pass, the build exits successfully, and lint reports no errors.

- [ ] **Step 5: Review the final diff**

Confirm changes are frontend presentation and regression coverage only. Leave all changes uncommitted.
