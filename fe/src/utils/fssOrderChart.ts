export type OrderQuantityBuildPoint = {
  id: number
  builtAt: string
  weekStart: string
  firmOrderQuantity: number
  forecastOrderQuantity: number
}

export type WeeklyOrderQuantity = {
  weekStart: string
  label: string
  firm: number
  forecast: number
  total: number
  builds: number
}

const MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
]

function formatWeekLabel(weekStart: string): string {
  const [, month, day] = weekStart.split('-').map(Number)
  if (!month || !day) return weekStart
  return `${day} ${MONTHS_SHORT[month - 1] ?? ''}`.trim()
}

export function getWeeklyOrderQuantitySeries(
  history: OrderQuantityBuildPoint[],
  maxWeeks = 8,
): WeeklyOrderQuantity[] {
  const sorted = [...history].sort((left, right) => {
    const timeDiff = Date.parse(left.builtAt) - Date.parse(right.builtAt)
    if (Number.isFinite(timeDiff) && timeDiff !== 0) return timeDiff
    return left.id - right.id
  })
  const weeks = new Map<string, WeeklyOrderQuantity>()

  for (const item of sorted) {
    const previous = weeks.get(item.weekStart)
    weeks.set(item.weekStart, {
      weekStart: item.weekStart,
      label: formatWeekLabel(item.weekStart),
      firm: item.firmOrderQuantity,
      forecast: item.forecastOrderQuantity,
      total: item.firmOrderQuantity + item.forecastOrderQuantity,
      builds: (previous?.builds ?? 0) + 1,
    })
  }

  const limit = Math.max(1, Math.trunc(maxWeeks))
  return [...weeks.values()]
    .sort((left, right) => left.weekStart.localeCompare(right.weekStart))
    .slice(-limit)
}

export function formatOrderQuantity(value: number): string {
  return new Intl.NumberFormat('id-ID', {
    maximumFractionDigits: 2,
  }).format(value)
}

export function formatCompactOrderQuantity(value: number): string {
  const absolute = Math.abs(value)
  if (absolute >= 1_000_000) {
    return `${formatOrderQuantity(value / 1_000_000)} jt`
  }
  if (absolute >= 1_000) {
    return `${formatOrderQuantity(value / 1_000)} rb`
  }
  return formatOrderQuantity(value)
}
