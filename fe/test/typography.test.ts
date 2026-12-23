import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const css = readFileSync(new URL('../src/App.css', import.meta.url), 'utf8')

test('small metadata labels use at least 11px text', () => {
  const selectors = [
    /\.sidebar-version\s*\{[^}]*font-size:\s*(\d+)px/s,
    /\.stat-tag\s*\{[^}]*font-size:\s*(\d+)px/s,
    /\.without-formula-group-title\s*>\s*span\s*\{[^}]*font-size:\s*(\d+)px/s,
  ]

  for (const selector of selectors) {
    const match = css.match(selector)
    assert.ok(match)
    assert.ok(Number(match[1]) >= 11)
  }
})
