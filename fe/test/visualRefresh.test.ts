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
const apiService = readFileSync(new URL('../src/services/api.ts', import.meta.url), 'utf8')
const fssOrderChart = readFileSync(new URL('../src/components/FSSOrderChart.tsx', import.meta.url), 'utf8')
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

test('workspace tokens keep FSS orange primary and share neutral surfaces', () => {
  for (const token of [
    '--color-canvas:',
    '--color-surface:',
    '--color-border:',
    '--color-primary: #f47721',
    '--color-secondary:',
    '--radius-card:',
    '--shadow-panel:',
    '--color-surface: #fffdfa;',
    '--color-text:',
    '--color-muted:',
    '--color-success:',
    '--color-warning:',
    '--color-danger:',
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

test('workspace keeps card effects and in-progress workflow state', () => {
  expectSourceMatch(app, /<CardEffects\s*\/>/, 'Card effects were removed')
  expectSourceMatch(app, /action-card card-effect" data-card-effect/, 'Workflow shortcuts lost their card effects')
  expectSourceMatch(summaryCard, /stat-card card-effect-face/, 'Summary card lost its visual face')
  expectSourceMatch(app, /<GlobalTaskList\s*\/>/, 'Global process banner was removed')
  for (const page of ['build', 'update', 'tanpa-rumus']) {
    assert.ok(app.includes(`visitedPages.has('${page}') && <div hidden={activePage !== '${page}'}`), `${page} no longer retains its state`)
  }
})

test('wide tables expose a named keyboard scroll region', () => {
  for (const source of [app, buildPage, historyPage, tanpaPage]) {
    expectSourceMatch(source, /<TableRegion\b[^>]*label="[^"]+"/, 'Table scroll region has no accessible name')
  }
})

test('process notifications stay compact and visible during page scroll', () => {
  const rules = appCss.match(/\.global-task-list\s*\{([^}]+)\}/)?.[1]
  assert.ok(rules, 'Global notification layout is missing')
  expectSourceMatch(rules, /position:\s*fixed/, 'Page scrolling hides the process notifications')
  expectSourceMatch(rules, /inset-inline-end:\s*var\(--shell-inset\)/, 'Process notifications are not aligned to the right')
  expectSourceMatch(rules, /max-block-size:[^;]+;[\s\S]*overflow:\s*auto/, 'Concurrent notifications can overflow the viewport')
})

test('sidebar animates its flex width only when motion is allowed', () => {
  expectSourceMatch(appCss, /@media \(min-width: 801px\) and \(prefers-reduced-motion: no-preference\)\s*\{\s*\.sidebar\s*\{[^}]*transition:[^;]*flex-basis/s, 'Desktop sidebar width snaps')
})

test('workflow loading states share a morph indicator', () => {
  for (const source of [buildPage, updatePage, tanpaPage]) {
    expectSourceMatch(source, /<ProcessingIndicator\b/, 'Workflow lacks the shared loading indicator')
    assert.ok(!/className="(?:update-sch-)?spin"/.test(source), 'Workflow still uses a spinning indicator')
  }
  expectSourceMatch(appCss, /@keyframes processing-morph/, 'Shared indicator does not morph')
})

test('dashboard shows weekly Firm and Forecast order quantity from build history', () => {
  expectSourceMatch(app, /<FSSOrderChart active=\{isActive\} \/>/, 'Dashboard does not render the order quantity chart')
  expectSourceMatch(app, /isActive=\{activePage === 'dashboard'\}/, 'Chart does not refresh when returning to Dashboard')
  expectSourceMatch(apiService, /\/api\/fss\/build-history\?limit=/, 'Build history API client is missing')
  expectSourceMatch(fssOrderChart, /getFSSBuildHistory\(12, controller\.signal\)/, 'Chart does not load build history')
  expectSourceMatch(fssOrderChart, /getWeeklyOrderQuantitySeries\(history, CHART_WEEKS\)/, 'Chart does not group builds by week')
  expectSourceMatch(fssOrderChart, /role="img" aria-label=\{chartLabel\}/, 'Chart has no accessible summary')
  expectSourceMatch(fssOrderChart, /qty-chart-line firm/, 'Chart is not a Firm and Forecast line chart')
  expectSourceMatch(fssOrderChart, /qty-chart-area firm[\s\S]*url\(#qtyFirmAreaGradient\)/, 'Chart has no orange area gradient')
  expectSourceMatch(fssOrderChart, /className="qty-chart-tooltip"[\s\S]*?formatOrderQuantity/, 'Chart points do not reveal their value on hover')
  expectSourceMatch(appCss, /\.qty-chart-dot:hover \.qty-chart-tooltip,[\s\S]*?visibility:\s*visible/s, 'Point tooltip does not appear on hover')
  assert.doesNotMatch(appCss, /\.qty-chart-line\s*\{[^}]*stroke-dasharray/s, 'Line chart is drawn as disconnected dashes')
  expectSourceMatch(fssOrderChart, /getDemoOrderQuantityHistory\(\)/, 'Chart has no demo data fallback')
  expectSourceMatch(fssOrderChart, /getWeeklyOrderQuantitySeries\(items, CHART_WEEKS\)\.length > 1/, 'Chart does not require two weeks of real history for a connected line')
  const pageStart = app.indexOf('className="dashboard-page"')
  const chartIndex = app.indexOf('<FSSOrderChart')
  const statusIndex = app.indexOf('dashboard-status-title')
  const statusGridIndex = app.indexOf('className="status-grid"')
  const workIndex = app.indexOf('className="work-section"')
  assert.ok(chartIndex > pageStart, 'Chart is not at the top of the Dashboard')
  assert.ok(chartIndex < statusIndex && chartIndex < statusGridIndex, 'Chart is placed below the status cards')
  assert.ok(workIndex > statusIndex, 'Status section is not above Mulai pekerjaan')
  expectSourceMatch(appCss, /\.qty-chart-scroll\s*\{[^}]*overflow-x:\s*auto/s, 'Chart can overflow compact viewports')
  expectSourceMatch(appCss, /@media \(prefers-reduced-motion: no-preference\)\s*\{\s*\.qty-chart-line/s, 'Chart motion ignores reduced-motion preference')
})

test('every workspace page inherits the glass surface without blurring its content', () => {
  expectSourceMatch(appCss, /\.page-content\s*\{[^}]*--color-surface:\s*var\(--color-glass-surface\)/s, 'Page panels do not inherit the glass surface')
  expectSourceMatch(appCss, /\.sidebar,\s*\.topbar\s*\{[^}]*backdrop-filter:\s*blur\(/s, 'The shell lacks its frosted surface')
})

test('schedule pickers retain native focusable file inputs', () => {
  assert.equal((updatePage.match(/<input\s+className="native-file-input"\s+type="file"/g) ?? []).length, 2)
  const updateCss = readFileSync(new URL('../src/pages/UpdateSCHDataPage.css', import.meta.url), 'utf8')
  assert.doesNotMatch(updateCss, /\.update-sch-file-card input\s*\{[^}]*display:\s*none/)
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
  expectSourceMatch(appCss, /\.card-effect-visual,\s*\.card-effect-overlay::before\s*\{[^}]*pointer-events:\s*none/s, 'Decorative layer can intercept interaction')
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
  expectSourceMatch(appCss, /\.card-effect-overlay\[data-card-active='true'\]::before/s, 'Overlay does not respond to active pointer')
})

test('compact Build release-date card stacks controls to prevent overflow', () => {
  expectSourceMatch(
    appCss,
    /@media\s*\(max-width:\s*700px\)[\s\S]*?\.build-summary-card:has\(#fss-release-date\)\s*\{[^}]*align-items:\s*stretch;[^}]*flex-direction:\s*column;/s,
    'Release-date controls stay horizontal on compact screens',
  )
})

test('graphite shell keeps orange navigation accents and existing states', () => {
  for (const token of [
    '--color-shell: #3d4857;',
    '--color-shell-border: #647286;',
    '--color-shell-text: #f4f7fb;',
    '--color-shell-muted: #e0e8f2;',
    '--color-shell-soft: rgba(255, 255, 255, 0.08);',
    '--color-shell-active: rgba(0, 0, 0, 0.08);',
  ]) {
    assert.ok(globalCss.includes(token), `Missing graphite shell token: ${token}`)
  }

  expectSourceMatch(appCss, /\.sidebar\s*\{[^}]*background:\s*var\(--color-shell\)/s, 'Sidebar does not share the shell token')
  expectSourceMatch(appCss, /\.topbar\s*\{[^}]*background:\s*var\(--color-shell\)/s, 'Topbar does not share the shell token')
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
