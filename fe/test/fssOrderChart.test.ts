import assert from 'node:assert/strict'
import test from 'node:test'

import {
  formatOrderQuantity,
  getDemoOrderQuantityHistory,
  getWeeklyOrderQuantitySeries,
} from '../src/utils/fssOrderChart.ts'

test('weekly order quantity uses the latest build in each week', () => {
  const series = getWeeklyOrderQuantitySeries([
    {
      id: 3,
      builtAt: '2026-12-23T09:00:00+07:00',
      weekStart: '2026-12-21',
      firmOrderQuantity: 150,
      forecastOrderQuantity: 90,
    },
    {
      id: 2,
      builtAt: '2026-12-22T08:00:00+07:00',
      weekStart: '2026-12-21',
      firmOrderQuantity: 100,
      forecastOrderQuantity: 50,
    },
    {
      id: 1,
      builtAt: '2026-12-14T08:00:00+07:00',
      weekStart: '2026-12-14',
      firmOrderQuantity: 80,
      forecastOrderQuantity: 40,
    },
  ])

  assert.deepEqual(series, [
    {
      weekStart: '2026-12-14',
      label: '14 Des',
      firm: 80,
      forecast: 40,
      total: 120,
      builds: 1,
    },
    {
      weekStart: '2026-12-21',
      label: '21 Des',
      firm: 150,
      forecast: 90,
      total: 240,
      builds: 2,
    },
  ])
})

test('weekly order quantity keeps only the requested recent weeks', () => {
  const series = getWeeklyOrderQuantitySeries([
    { id: 3, builtAt: '2026-12-23T09:00:00+07:00', weekStart: '2026-12-21', firmOrderQuantity: 30, forecastOrderQuantity: 10 },
    { id: 2, builtAt: '2026-12-16T09:00:00+07:00', weekStart: '2026-12-14', firmOrderQuantity: 20, forecastOrderQuantity: 10 },
    { id: 1, builtAt: '2026-12-09T09:00:00+07:00', weekStart: '2026-12-07', firmOrderQuantity: 10, forecastOrderQuantity: 5 },
  ], 2)

  assert.deepEqual(series.map((item) => item.weekStart), ['2026-12-14', '2026-12-21'])
})

test('order quantity display keeps Indonesian thousands separators', () => {
  assert.equal(formatOrderQuantity(1250.5), '1.250,5')
  assert.equal(formatOrderQuantity(0), '0')
})

test('demo order quantity history fills eight recent weeks with a rising trend', () => {
  const demo = getDemoOrderQuantityHistory(new Date('2026-12-24T12:00:00Z'))
  const series = getWeeklyOrderQuantitySeries(demo)

  assert.deepEqual(demo.map((item) => item.weekStart), [
    '2026-11-02',
    '2026-11-09',
    '2026-11-16',
    '2026-11-23',
    '2026-11-30',
    '2026-12-07',
    '2026-12-14',
    '2026-12-21',
  ])
  assert.equal(series.length, 8)
  assert.ok(series.every((item) => item.firm > item.forecast && item.firm > 0))
  assert.ok(series[7].firm > series[0].firm)
  assert.ok(series[7].total > series[0].total)
})
