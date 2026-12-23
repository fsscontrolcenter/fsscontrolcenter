import assert from 'node:assert/strict'
import test from 'node:test'
import { formatTimestamp } from '../src/utils/formatTimestamp.ts'

test('formats timestamp with Indonesian date and time', () => {
  const timestamp = '2026-12-23T10:15:00.000Z'
  const expected = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))

  assert.equal(formatTimestamp(timestamp), expected)
})

test('uses a safe placeholder for an empty timestamp', () => {
  assert.equal(formatTimestamp(''), '—')
})
