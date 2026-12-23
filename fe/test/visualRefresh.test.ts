import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'

const appCss = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8')
const globalCss = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8')
const sidebar = readFileSync(new URL('../src/components/Sidebar.tsx', import.meta.url), 'utf8')
const topbar = readFileSync(new URL('../src/components/Topbar.tsx', import.meta.url), 'utf8')
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8')
const summaryCard = readFileSync(new URL('../src/components/SummaryCard.tsx', import.meta.url), 'utf8')
const buildPage = readFileSync(new URL('../src/pages/BuildFSSPage.tsx', import.meta.url), 'utf8')
const updatePage = readFileSync(new URL('../src/pages/UpdateSCHDataPage.tsx', import.meta.url), 'utf8')
const tanpaPage = readFileSync(new URL('../src/pages/TanpaRumusPage.tsx', import.meta.url), 'utf8')
const historyPage = readFileSync(new URL('../src/pages/HistoryPage.tsx', import.meta.url), 'utf8')
const settingsPage = readFileSync(new URL('../src/pages/SettingsPage.tsx', import.meta.url), 'utf8')
const aboutPage = readFileSync(new URL('../src/pages/AboutPage.tsx', import.meta.url), 'utf8')
const compactWidthStart = appCss.indexOf('@media (max-width: 800px)')
const compactWidthEnd = appCss.indexOf('@media', compactWidthStart + 1)
const compactWidthRules = appCss.slice(compactWidthStart, compactWidthEnd)

const expectSourceMatch = (source: string, pattern: RegExp, message: string) => {
  assert.ok(pattern.test(source), message)
}

test('shell tokens keep FSS orange primary and share warm surfaces', () => {
  for (const token of [
    '--color-canvas:',
    '--color-surface:',
    '--color-border:',
    '--color-primary: #f47721',
    '--color-secondary:',
    '--radius-card:',
    '--shadow-panel:',
  ]) {
    assert.ok(globalCss.includes(token), `Missing global design token: ${token}`)
  }
})

test('sidebar and top bar use inset rounded shell surfaces', () => {
  expectSourceMatch(appCss, /\.sidebar\s*\{[^}]*margin:\s*var\(--shell-inset\)/s, 'Sidebar is not inset')
  expectSourceMatch(appCss, /\.sidebar\s*\{[^}]*border-radius:\s*var\(--radius-panel\)/s, 'Sidebar radius token is missing')
  expectSourceMatch(appCss, /\.topbar\s*\{[^}]*margin:\s*var\(--shell-inset\)/s, 'Top bar is not inset')
  expectSourceMatch(appCss, /\.topbar\s*\{[^}]*border-radius:\s*var\(--radius-panel\)/s, 'Top bar radius token is missing')
})

test('compact sidebar menu keeps accessible labels and current-page state', () => {
  expectSourceMatch(sidebar, /aria-label=\{item\.label\}/, 'Icon-only menu names are missing')
  expectSourceMatch(sidebar, /aria-current=\{activePage === item\.id \? 'page' : undefined\}/, 'Active page state is missing')
})

test('compact sidebar keeps the Welding logo, navigation, and backend status icon', () => {
  expectSourceMatch(app, /<div className="app-shell">\s*<Sidebar\s+activePage=\{activePage\}[\s\S]*?isCollapsed=\{!isSidebarExpanded\}\s*\/>\s*<div className="main-area">/, 'Sidebar is not mounted unconditionally')
  expectSourceMatch(sidebar, /isCollapsed: boolean/, 'Sidebar compact prop is missing')
  expectSourceMatch(sidebar, /<aside[^>]*id="primary-sidebar"/, 'Sidebar control target is missing')
  assert.ok(sidebar.includes("className={`sidebar ${isCollapsed ? 'is-collapsed' : ''}`}"), 'Collapsed state is not applied to sidebar')
  expectSourceMatch(sidebar, /title=\{item\.label\}/, 'Compact navigation tooltips are missing')
  expectSourceMatch(sidebar, /title="FSS Control Center — Welding Department"/, 'Welding logo tooltip is missing')
  expectSourceMatch(sidebar, /<img src=\{wIconWhite\} alt="FSS Control Center" \/>/, 'Welding logo icon is missing')
  expectSourceMatch(sidebar, /<Icon size=\{19\} strokeWidth=\{1\.9\} \/>/, 'Navigation menu icons are missing')
  assert.equal((sidebar.match(/^\s+id: '(?:dashboard|build|update|tanpa-rumus|history|settings|about)',?$/gm) ?? []).length, 7, 'A navigation item was removed')
  expectSourceMatch(sidebar, /<Activity size=\{17\} \/>/, 'Backend status icon is missing')
  expectSourceMatch(sidebar, /role="img"[\s\S]*?aria-label=\{isBackendOnline \? 'Backend aktif' : 'Backend terputus'\}/, 'Backend status icon name is missing')
  expectSourceMatch(sidebar, /title=\{isBackendOnline \? 'Backend aktif' : 'Backend terputus'\}/, 'Backend icon tooltip is missing')
  expectSourceMatch(appCss, /\.sidebar-status-copy span\s*\{[^}]*color:\s*var\(--color-shell-muted\)/s, 'Backend description lost the readable muted token')
  expectSourceMatch(topbar, /aria-label=\{isSidebarExpanded \? 'Perkecil sidebar' : 'Perluas sidebar'\}/, 'Sidebar toggle name is missing')
  expectSourceMatch(topbar, /aria-expanded=\{isSidebarExpanded\}/, 'Sidebar expanded state is missing')
  expectSourceMatch(topbar, /aria-controls="primary-sidebar"/, 'Sidebar toggle target is missing')
  expectSourceMatch(appCss, /\.sidebar\.is-collapsed\s*\{[^}]*flex-basis:\s*76px/s, 'Compact sidebar width is missing')
  assert.ok(compactWidthStart >= 0 && compactWidthEnd > compactWidthStart, 'Compact-width media block is missing')
  expectSourceMatch(compactWidthRules, /\.topbar \.sidebar-toggle\s*\{[^}]*display:\s*none/s, 'Redundant compact-width toggle remains visible')
})

test('compact top bar hides workspace prefix but keeps page title', () => {
  expectSourceMatch(topbar, /className="breadcrumb-workspace"/, 'Workspace prefix class is missing')
  expectSourceMatch(appCss, /@media\s*\(max-width:\s*480px\)\s*\{[\s\S]*?\.breadcrumb-workspace\s*\{[^}]*display:\s*none/s, 'Workspace prefix stays visible on compact screens')
})

test('Dashboard surfaces keep stationary effect targets around visual faces', () => {
  expectSourceMatch(app, /import CardEffects from '\.\/components\/CardEffects'/, 'CardEffects is not imported')
  expectSourceMatch(app, /<CardEffects\s*\/>/, 'CardEffects is not mounted')
  expectSourceMatch(app, /className="card-effect" data-card-effect/, 'Dashboard targets are missing')
  expectSourceMatch(app, /className="action-card card-effect"\s+data-card-effect/, 'Workflow buttons lack card targets')
  expectSourceMatch(app, /className="activity-panel card-effect-face"/, 'Activity surface lacks its visual face')
  expectSourceMatch(summaryCard, /className="card-effect" data-card-effect/, 'Summary target is missing')
  expectSourceMatch(summaryCard, /className="stat-card card-effect-face"/, 'Summary surface lacks its visual face')
  expectSourceMatch(app, /className="card-effect-visual" aria-hidden="true"/, 'Decorative layer is missing')
})

test('shared card effects are pointer-gated, frame-limited, and reset on exit', () => {
  const cardEffectsUrl = new URL('../src/components/CardEffects.tsx', import.meta.url)
  assert.ok(existsSync(cardEffectsUrl), 'CardEffects component is missing')
  const cardEffects = readFileSync(cardEffectsUrl, 'utf8')
  expectSourceMatch(cardEffects, /matchMedia\(\s*'\(hover: hover\) and \(pointer: fine\) and \(prefers-reduced-motion: no-preference\)'\s*,?\s*\)/, 'Motion media query is missing')
  expectSourceMatch(cardEffects, /event\.pointerType === 'touch'/, 'Touch pointers are not excluded')
  expectSourceMatch(cardEffects, /addEventListener\('pointermove'/, 'Pointer tracking is missing')
  expectSourceMatch(cardEffects, /addEventListener\('pointerout'/, 'Pointer leave reset is missing')
  expectSourceMatch(cardEffects, /addEventListener\('pointercancel'/, 'Pointer cancel reset is missing')
  expectSourceMatch(cardEffects, /requestAnimationFrame/, 'Frame-limited updates are missing')
  expectSourceMatch(cardEffects, /Math\.min\(1,\s*Math\.max\(0,/, 'Pointer coordinates are not clamped')
  expectSourceMatch(cardEffects, /--card-rotate-x/, 'X tilt is missing')
  expectSourceMatch(cardEffects, /--card-rotate-y/, 'Y tilt is missing')
})

test('decorative card face ignores pointers and action hover does not move target', () => {
  expectSourceMatch(appCss, /\.card-effect-visual\s*\{[^}]*pointer-events:\s*none/s, 'Decorative layer can intercept interaction')
  expectSourceMatch(appCss, /\.card-effect-face\s*\{[^}]*transform:\s*rotateX\(var\(--card-rotate-x/s, 'Visual face does not receive tilt')
  assert.doesNotMatch(appCss, /\.action-card:hover\s*\{[^}]*transform:/s)
})

test('workflow pages mark upload, preview, reconciliation, and history surfaces', () => {
  expectSourceMatch(buildPage, /build-upload-panel card-effect-overlay" data-card-effect/, 'Build upload panels lack card effects')
  expectSourceMatch(buildPage, /build-dropzone card-effect-overlay/, 'Build dropzone lacks card effect')
  expectSourceMatch(buildPage, /build-preview-panel card-effect-overlay" data-card-effect/, 'Build preview lacks card effect')
  expectSourceMatch(buildPage, /build-summary-card card-effect-overlay" data-card-effect/, 'Build summary cards lack card effects')
  expectSourceMatch(updatePage, /update-sch-file-card card-effect-overlay/, 'Schedule upload cards lack effects')
  expectSourceMatch(updatePage, /update-sch-result-card card-effect-overlay/, 'Schedule validation cards lack effects')
  expectSourceMatch(updatePage, /update-sch-recon-card card-effect-overlay/, 'Reconciliation cards lack effects')
  expectSourceMatch(tanpaPage, /without-formula-file-card card-effect-overlay" data-card-effect/, 'Tanpa Rumus upload cards lack effects')
  expectSourceMatch(tanpaPage, /without-formula-form card-effect-overlay" data-card-effect/, 'Receiving form lacks card effect')
  expectSourceMatch(tanpaPage, /tanpa-code-preview card-effect-overlay" data-card-effect/, 'Receiving preview lacks card effect')
  expectSourceMatch(tanpaPage, /tanpa-result-panel card-effect-overlay" data-card-effect/, 'Tanpa Rumus result lacks card effect')
  expectSourceMatch(historyPage, /history-panel card-effect-overlay" data-card-effect/, 'History panel lacks card effect')
})

test('settings and About standalone cards use pointer-transparent overlay layers', () => {
  expectSourceMatch(settingsPage, /settings-panel card-effect-overlay" data-card-effect/, 'Settings panels lack card effects')
  expectSourceMatch(settingsPage, /settings-system-card card-effect-overlay" data-card-effect/, 'Settings system cards lack effects')
  expectSourceMatch(aboutPage, /about-hero card-effect-overlay" data-card-effect/, 'About hero lacks card effect')
  expectSourceMatch(aboutPage, /about-feature-card card-effect-overlay" data-card-effect/, 'About feature cards lack effects')
  expectSourceMatch(aboutPage, /about-developer-card card-effect-overlay" data-card-effect/, 'Developer card lacks effect')
  expectSourceMatch(aboutPage, /about-footer-card card-effect-overlay" data-card-effect/, 'About footer lacks effect')
  expectSourceMatch(appCss, /\.card-effect-overlay::before\s*\{[^}]*pointer-events:\s*none/s, 'Shared overlay can intercept controls')
  expectSourceMatch(appCss, /\.card-effect-overlay\[data-card-active='true'\]::before/s, 'Overlay does not respond to active pointer')
})

test('compact Build release-date card stacks controls to prevent overflow', () => {
  expectSourceMatch(
    appCss,
    /@media\s*\(max-width:\s*700px\)[\s\S]*?\.build-summary-card:has\(#fss-release-date\)\s*\{[^}]*align-items:\s*stretch;[^}]*flex-direction:\s*column;/s,
    'Release-date controls stay horizontal on compact screens',
  )
})

test('premium shell separates espresso navigation from light cards', () => {
  for (const token of [
    '--color-canvas: #d8d5cf;',
    '--color-shell: #514d48;',
    '--color-shell-border: #716b64;',
    '--color-shell-text: #f6f1eb;',
    '--color-shell-muted: #ded8d0;',
    '--color-shell-soft: rgba(255, 255, 255, 0.08);',
    '--color-shell-active: rgba(0, 0, 0, 0.08);',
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
